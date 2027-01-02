<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PrimaryJourneyTest extends TestCase
{
    use RefreshDatabase;

    public function test_primary_family_journey_end_to_end(): void
    {
        Storage::fake('local');

        // 1. Register new member (Elena) -> lands on Pending Admin Approval until approved
        $this->post('/register', [
            'name' => 'Elena Okafor',
            'email' => 'elena@example.com',
            'phone' => '+2348031234567',
            'password' => 'SecurePass123!',
            'password_confirmation' => 'SecurePass123!',
        ])->assertRedirect('/pending-approval');

        $this->assertGuest();

        $elena = User::where('email', 'elena@example.com')->firstOrFail();
        $this->assertFalse($elena->isApproved());

        // Approve Elena so she can proceed
        $elena->forceFill(['approved_at' => now()])->save();

        // 2. Create a tree starting with herself
        $this->actingAs($elena)->post('/trees', [
            'name' => 'Okafor Heritage',
            'description' => 'Our private family archive',
            'start_with_me' => true,
            'root_first_name' => 'Elena',
            'root_last_name' => 'Okafor',
        ])->assertRedirect();

        $tree = FamilyTree::where('name', 'Okafor Heritage')->firstOrFail();
        $this->assertEquals(FamilyTree::VISIBILITY_PRIVATE, $tree->visibility);
        $this->assertNotNull($tree->root_person_id);
        $elenaPerson = Person::findOrFail($tree->root_person_id);

        // 3. Add a parent (with maiden surname for search test)
        $this->actingAs($elena)->post("/trees/{$tree->id}/people", [
            'first_name' => 'Margaret',
            'last_name' => 'Okafor',
            'maiden_name' => 'Mercer',
            'birth_date_approx' => 'c. 1951',
            'birth_place' => 'London, UK',
            'is_living' => true,
            'relation_to_person_id' => $elenaPerson->id,
            'relation_role' => 'parent',
        ])->assertRedirect();

        $parent = $tree->people()->where('first_name', 'Margaret')->firstOrFail();
        $this->assertEquals(-1, $parent->generation);

        // 4. Add a memory/story
        $this->actingAs($elena)->post("/trees/{$tree->id}/people/{$parent->id}/stories", [
            'title' => 'First piano recital',
            'content' => 'Margaret played Chopin in Greenwich.',
        ])->assertRedirect();

        // 5. Upload a photograph tagged to both Elena and Margaret
        $photo = UploadedFile::fake()->image('family_photo.jpg', 600, 400);
        $this->actingAs($elena)->post("/trees/{$tree->id}/media", [
            'file' => $photo,
            'title' => 'London Summer 1985',
            'caption' => 'Mother and daughter in the park.',
            'media_type' => 'photo',
            'year' => 1985,
            'album' => 'Summers',
            'person_ids' => [$elenaPerson->id, $parent->id],
        ])->assertRedirect();

        $media = MediaItem::where('family_tree_id', $tree->id)->firstOrFail();
        $this->assertCount(2, $media->people);

        // 6. Invite sibling (Marcus) as editor
        $marcus = User::factory()->create(['name' => 'Marcus Okafor', 'email' => 'marcus@example.com']);
        $this->actingAs($elena)->post("/trees/{$tree->id}/collaborators", [
            'email' => 'marcus@example.com',
            'role' => 'editor',
        ])->assertRedirect();

        // 7. Sibling opens gallery, fetches private photo, views tagged person, searches by maiden surname
        $this->actingAs($marcus)->get("/trees/{$tree->id}/gallery")->assertOk();
        $this->actingAs($marcus)->get("/trees/{$tree->id}/media/{$media->id}/file")->assertOk();

        $profileRes = $this->actingAs($marcus)->getJson("/trees/{$tree->id}/people/{$parent->id}")->assertOk();
        $profileRes->assertJsonPath('person.full_name', 'Margaret Okafor');
        $this->assertCount(1, $profileRes->json('media_items'));
        $this->assertCount(1, $profileRes->json('stories'));

        $searchRes = $this->actingAs($marcus)->getJson("/trees/{$tree->id}/search?q=Mercer")->assertOk();
        $searchRes->assertJsonPath('people.0.id', $parent->id);

        // 8. Removing one tag preserves original file and other person's tag
        $this->actingAs($marcus)->delete("/trees/{$tree->id}/media/{$media->id}/people/{$elenaPerson->id}")->assertRedirect();
        $this->assertCount(1, $media->fresh()->people);
        $this->assertTrue(Storage::disk('local')->exists($media->file_path));

        // 9. Reject ancestry cycle (Elena cannot become parent of her own parent Margaret)
        $this->actingAs($elena)->post("/trees/{$tree->id}/relationships", [
            'person_id' => $elenaPerson->id,
            'related_person_id' => $parent->id,
            'type' => Relationship::TYPE_PARENT_CHILD,
        ])->assertSessionHasErrors('related_person_id');

        // 10. Removing a relationship keeps both people in the tree
        $rel = Relationship::where('family_tree_id', $tree->id)->firstOrFail();
        $this->actingAs($elena)->delete("/trees/{$tree->id}/relationships/{$rel->id}")->assertRedirect();
        $this->assertDatabaseHas('people', ['id' => $elenaPerson->id]);
        $this->assertDatabaseHas('people', ['id' => $parent->id]);
        // 7. Create a spouse relationship with divorced status and update it to separated
        $this->actingAs($elena)->post("/trees/{$tree->id}/people", [
            'first_name' => 'Former',
            'last_name' => 'Partner',
            'is_living' => true,
            'relation_to_person_id' => $elenaPerson->id,
            'relation_role' => 'spouse',
            'marriage_status' => 'divorced',
            'marriage_end_date_approx' => 'c. 2015',
        ])->assertRedirect();

        $spouseRel = Relationship::where('family_tree_id', $tree->id)
            ->where('type', Relationship::TYPE_SPOUSE)
            ->firstOrFail();
        $this->assertEquals('divorced', $spouseRel->status);
        $this->assertEquals('c. 2015', $spouseRel->end_date_approx);

        $this->actingAs($elena)->patch("/trees/{$tree->id}/relationships/{$spouseRel->id}", [
            'status' => 'separated',
            'end_date_approx' => '2014',
        ])->assertRedirect();
        $this->assertEquals('separated', $spouseRel->fresh()->status);
        $this->assertEquals('2014', $spouseRel->fresh()->end_date_approx);
    }
}
