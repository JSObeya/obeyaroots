<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\Story;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AccessControlAndGuestLinkTest extends TestCase
{
    use RefreshDatabase;

    public function test_role_transitions_cross_tree_isolation_and_guest_link_privacy(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();
        $other = User::factory()->create();

        // Owner creates Tree 1
        $this->actingAs($owner)->post('/trees', [
            'name' => 'Private Tree One',
            'start_with_me' => true,
            'root_first_name' => 'LivingRoot',
            'root_last_name' => 'Person',
        ]);
        $tree1 = FamilyTree::where('name', 'Private Tree One')->firstOrFail();
        $livingPerson = Person::findOrFail($tree1->root_person_id);

        $deceasedPerson = Person::create([
            'family_tree_id' => $tree1->id,
            'created_by' => $owner->id,
            'first_name' => 'Arthur',
            'last_name' => 'Historic',
            'birth_date' => '1910-05-01',
            'death_date' => '1988-02-02',
            'is_living' => false,
        ]);

        Story::create([
            'family_tree_id' => $tree1->id,
            'person_id' => $deceasedPerson->id,
            'author_name' => 'Owner',
            'title' => 'Private Family Story',
            'content' => 'Confidential memory.',
        ]);

        $this->actingAs($owner)->post("/trees/{$tree1->id}/media", [
            'file' => UploadedFile::fake()->image('secret.jpg', 300, 300),
            'title' => 'Private Photo',
            'media_type' => 'photo',
            'person_ids' => [$deceasedPerson->id],
        ]);
        $media1 = MediaItem::where('family_tree_id', $tree1->id)->firstOrFail();

        // Other user creates Tree 2
        $this->actingAs($other)->post('/trees', [
            'name' => 'Other Tree Two',
            'start_with_me' => true,
            'root_first_name' => 'Foreign',
            'root_last_name' => 'User',
        ]);
        $tree2 = FamilyTree::where('name', 'Other Tree Two')->firstOrFail();
        $foreignPerson = Person::findOrFail($tree2->root_person_id);

        // 1. Other user is denied direct access to Tree 1 routes and protected files
        $this->actingAs($other)->get("/trees/{$tree1->id}/tree")->assertForbidden();
        $this->actingAs($other)->getJson("/trees/{$tree1->id}/search?q=Arthur")->assertForbidden();
        $this->actingAs($other)->get("/trees/{$tree1->id}/media/{$media1->id}/file")->assertForbidden();
        $this->actingAs($other)->get("/trees/{$tree1->id}/export/json")->assertForbidden();

        // 2. Cross-tree foreign IDs are rejected even by Owner
        $this->actingAs($owner)->post("/trees/{$tree1->id}/relationships", [
            'person_id' => $livingPerson->id,
            'related_person_id' => $foreignPerson->id,
            'type' => Relationship::TYPE_SPOUSE,
        ])->assertSessionHasErrors('person_id');

        $this->actingAs($owner)->patch("/trees/{$tree1->id}/settings", [
            'name' => 'Private Tree One',
            'root_person_id' => $foreignPerson->id,
        ])->assertSessionHasErrors('root_person_id');

        // 3. Invite other user as Editor -> gains write access
        $this->actingAs($owner)->post("/trees/{$tree1->id}/collaborators", [
            'email' => $other->email,
            'role' => 'editor',
        ])->assertRedirect();

        $this->actingAs($other)->post("/trees/{$tree1->id}/people", [
            'first_name' => 'AddedByEditor',
            'last_name' => 'Test',
        ])->assertRedirect();
        $this->assertDatabaseHas('people', ['family_tree_id' => $tree1->id, 'first_name' => 'AddedByEditor']);

        // 4. Downgrade to Viewer -> keeps read access, loses write access
        $this->actingAs($owner)->patch("/trees/{$tree1->id}/collaborators/{$other->id}", [
            'role' => 'viewer',
        ])->assertRedirect();

        $this->actingAs($other)->get("/trees/{$tree1->id}/tree")->assertOk();
        $this->actingAs($other)->post("/trees/{$tree1->id}/people", [
            'first_name' => 'ShouldFail',
        ])->assertForbidden();

        // 5. Remove collaborator -> loses all access
        $this->actingAs($owner)->delete("/trees/{$tree1->id}/collaborators/{$other->id}")->assertRedirect();
        $this->actingAs($other)->get("/trees/{$tree1->id}/tree")->assertForbidden();

        // 6. Enable guest share link -> verify masking, privacy headers, and revocation
        $shareRes = $this->actingAs($owner)->post("/trees/{$tree1->id}/share-link")->assertRedirect();
        $shareUrl = session('generated_share_url');
        $this->assertNotEmpty($shareUrl);
        $token = basename((string) parse_url($shareUrl, PHP_URL_PATH));

        // Guest request without auth
        auth()->logout();
        $guestPage = $this->get("/shared/{$token}");
        $guestPage->assertOk();
        $guestPage->assertHeader('X-Robots-Tag', 'noindex, nofollow');
        $guestPage->assertHeader('Referrer-Policy', 'no-referrer');

        // Living person is masked; deceased person is visible without private stories/media
        $livingJson = $this->getJson("/shared/{$token}/people/{$livingPerson->id}")->assertOk();
        $livingJson->assertJsonPath('person.full_name', 'Living Relative');
        $livingJson->assertJsonPath('person.is_masked', true);

        $deceasedJson = $this->getJson("/shared/{$token}/people/{$deceasedPerson->id}")->assertOk();
        $deceasedJson->assertJsonPath('person.full_name', 'Arthur Historic');
        $this->assertEmpty($deceasedJson->json('stories'));
        $this->assertEmpty($deceasedJson->json('media_items'));

        // Guest search does not leak living person
        $guestSearch = $this->getJson("/shared/{$token}/search?q=LivingRoot")->assertOk();
        $this->assertEmpty($guestSearch->json('people'));

        // Revoke guest link -> immediately returns 404
        $this->actingAs($owner)->delete("/trees/{$tree1->id}/share-link")->assertRedirect();
        auth()->logout();
        $this->get("/shared/{$token}")->assertNotFound();

        // 7. Account deletion blocked while owning trees
        $this->actingAs($owner)->delete('/account', [
            'password' => 'password',
        ])->assertSessionHasErrors('delete_account');
    }
}
