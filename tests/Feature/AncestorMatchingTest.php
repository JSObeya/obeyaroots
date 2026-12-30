<?php

namespace Tests\Feature;

use App\Models\AncestorMatch;
use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\User;
use App\Services\AncestorMatchingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AncestorMatchingTest extends TestCase
{
    use RefreshDatabase;

    public function test_opt_in_deceased_only_blind_matching_and_mutual_approval_flow(): void
    {
        $ownerA = User::factory()->create(['name' => 'Jonnie Obeya', 'email' => 'jonnie@example.com']);
        $ownerB = User::factory()->create(['name' => 'Ada Obeya', 'email' => 'ada@example.com']);
        $editorA = User::factory()->create(['name' => 'Editor User', 'email' => 'editor@example.com']);

        // Create Tree A and Tree B (both private & opt-out by default)
        $this->actingAs($ownerA)->post('/trees', [
            'name' => 'Tree A — Obeya',
            'start_with_me' => false,
        ]);
        $treeA = FamilyTree::where('name', 'Tree A — Obeya')->firstOrFail();
        $treeA->members()->attach($editorA->id, ['role' => FamilyTree::ROLE_EDITOR, 'invited_by' => $ownerA->id]);

        $this->actingAs($ownerB)->post('/trees', [
            'name' => 'Tree B — Abah Branch',
            'start_with_me' => false,
        ]);
        $treeB = FamilyTree::where('name', 'Tree B — Abah Branch')->firstOrFail();

        $this->assertFalse($treeA->allow_ancestor_matching);
        $this->assertFalse($treeB->allow_ancestor_matching);

        // Add matching DECEASED ancestor in both trees
        $deceasedA = Person::create([
            'family_tree_id' => $treeA->id,
            'created_by' => $ownerA->id,
            'first_name' => 'Obeya',
            'last_name' => 'Abah',
            'birth_date_approx' => 'c. 1910',
            'birth_place' => 'Otukpo, Benue, Nigeria',
            'death_date' => '1985-04-12',
            'is_living' => false,
        ]);

        $deceasedB = Person::create([
            'family_tree_id' => $treeB->id,
            'created_by' => $ownerB->id,
            'first_name' => 'Obeya',
            'last_name' => 'Abah',
            'birth_date_approx' => 'c. 1912',
            'birth_place' => 'Otukpo, Nigeria',
            'death_date' => '1986-01-01',
            'is_living' => false,
        ]);

        // Add identical LIVING person and UNKNOWN-status person in both trees — must NEVER match
        Person::create([
            'family_tree_id' => $treeA->id,
            'created_by' => $ownerA->id,
            'first_name' => 'LivingTwin',
            'last_name' => 'Obeya',
            'birth_date' => '1990-01-01',
            'birth_place' => 'Lagos, Nigeria',
            'is_living' => true,
        ]);
        Person::create([
            'family_tree_id' => $treeB->id,
            'created_by' => $ownerB->id,
            'first_name' => 'LivingTwin',
            'last_name' => 'Obeya',
            'birth_date' => '1990-01-01',
            'birth_place' => 'Lagos, Nigeria',
            'is_living' => true,
        ]);

        Person::create([
            'family_tree_id' => $treeA->id,
            'created_by' => $ownerA->id,
            'first_name' => 'UnknownStatus',
            'last_name' => 'Obeya',
            'birth_date' => '1940-01-01',
            'is_living' => null,
        ]);
        Person::create([
            'family_tree_id' => $treeB->id,
            'created_by' => $ownerB->id,
            'first_name' => 'UnknownStatus',
            'last_name' => 'Obeya',
            'birth_date' => '1940-01-01',
            'is_living' => null,
        ]);

        // 1. Non-owner (editor) cannot access matching settings or matches page
        $this->actingAs($editorA)->get("/trees/{$treeA->id}/matches")->assertForbidden();
        $this->actingAs($editorA)->patch("/trees/{$treeA->id}/settings/matching", ['allow_ancestor_matching' => true])->assertForbidden();

        // 2. When only Tree A opts in, no match is created because Tree B has NOT opted in
        $this->actingAs($ownerA)->patch("/trees/{$treeA->id}/settings/matching", ['allow_ancestor_matching' => true])->assertRedirect();
        $this->assertEquals(0, AncestorMatch::count());

        // 3. When Tree B also opts in, ONLY the deceased ancestor pair matches (living & unknown are excluded)
        $this->actingAs($ownerB)->patch("/trees/{$treeB->id}/settings/matching", ['allow_ancestor_matching' => true])->assertRedirect();
        $this->assertEquals(1, AncestorMatch::count());

        $match = AncestorMatch::firstOrFail();
        $this->assertEquals(AncestorMatch::STATUS_PENDING, $match->status);
        $this->assertGreaterThanOrEqual(60, $match->confidence_score);
        $this->assertEqualsCanonicalizing([$deceasedA->id, $deceasedB->id], [$match->person_a_id, $match->person_b_id]);

        // 4. Before mutual approval, contact email is NOT exposed and invite is rejected
        $formattedBefore = app(AncestorMatchingService::class)->formatForTree($match->load(['personA', 'personB', 'treeA.owner', 'treeB.owner']), $treeA);
        $this->assertNull($formattedBefore['other_tree']['owner_email']);

        $this->actingAs($ownerA)->post("/trees/{$treeA->id}/matches/{$match->id}/invite", ['role' => 'viewer'])
            ->assertSessionHasErrors('match');

        // 5. Owner A approves -> still pending until Owner B also approves
        $this->actingAs($ownerA)->post("/trees/{$treeA->id}/matches/{$match->id}/approve")->assertRedirect();
        $this->assertEquals(AncestorMatch::STATUS_PENDING, $match->fresh()->status);

        // 6. Owner B approves -> mutually connected! Email now visible and Owner A can invite Owner B
        $this->actingAs($ownerB)->post("/trees/{$treeB->id}/matches/{$match->id}/approve")->assertRedirect();
        $this->assertEquals(AncestorMatch::STATUS_CONNECTED, $match->fresh()->status);

        $formattedAfter = app(AncestorMatchingService::class)->formatForTree($match->fresh()->load(['personA', 'personB', 'treeA.owner', 'treeB.owner']), $treeA);
        $this->assertEquals('ada@example.com', $formattedAfter['other_tree']['owner_email']);

        // 7. One-click invite adds Owner B as Editor on Tree A
        $this->actingAs($ownerA)->post("/trees/{$treeA->id}/matches/{$match->id}/invite", ['role' => 'editor'])->assertRedirect();
        $this->assertEquals(FamilyTree::ROLE_EDITOR, $treeA->fresh()->roleForUser($ownerB));

        // 8. Matches page renders cleanly for owner
        $this->actingAs($ownerA)->get("/trees/{$treeA->id}/matches")->assertOk();
    }
}
