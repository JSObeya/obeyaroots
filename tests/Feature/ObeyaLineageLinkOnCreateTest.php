<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ObeyaLineageLinkOnCreateTest extends TestCase
{
    use RefreshDatabase;

    public function test_creating_tree_as_sibling_of_sunday_obeya_includes_and_links_ugada_and_abah_ugada(): void
    {
        $siblingUser = User::factory()->create(['name' => 'Peter Obeya', 'email' => 'peter@example.com']);

        $this->actingAs($siblingUser)->post('/trees', [
            'name' => 'Peter Obeya Branch',
            'start_with_me' => true,
            'root_first_name' => 'Peter',
            'root_last_name' => 'Obeya',
            'link_obeya_lineage' => true,
            'obeya_connection' => 'sibling_of_sunday_obeya',
        ])->assertRedirect();

        $tree = FamilyTree::where('name', 'Peter Obeya Branch')->firstOrFail();

        // Ugada is Root (Gen 0), Abah Ugada (Gen 1), Obeya Abah (Gen 2), Sunday Obeya & Peter Obeya (Gen 3)
        $ugada = $tree->people()->where('first_name', 'Ugada')->firstOrFail();
        $abah = $tree->people()->where('first_name', 'Abah')->where('last_name', 'Ugada')->firstOrFail();
        $obeyaAbah = $tree->people()->where('first_name', 'Obeya')->where('last_name', 'Abah')->firstOrFail();
        $sunday = $tree->people()->where('first_name', 'Sunday')->where('last_name', 'Obeya')->firstOrFail();
        $peter = $tree->people()->where('first_name', 'Peter')->where('last_name', 'Obeya')->firstOrFail();

        $this->assertEquals($ugada->id, $tree->root_person_id);
        $this->assertEquals(0, $ugada->generation);
        $this->assertEquals(1, $abah->generation);
        $this->assertEquals(2, $obeyaAbah->generation);
        $this->assertEquals(3, $sunday->generation);
        $this->assertEquals(3, $peter->generation);

        // Peter's profile shows Obeya Abah as parent and Sunday Obeya as sibling
        $profile = $this->actingAs($siblingUser)->getJson("/trees/{$tree->id}/people/{$peter->id}")->assertOk();
        $profile->assertJsonPath('parents.0.person.id', $obeyaAbah->id);
        $profile->assertJsonPath('siblings.0.id', $sunday->id);
    }
}
