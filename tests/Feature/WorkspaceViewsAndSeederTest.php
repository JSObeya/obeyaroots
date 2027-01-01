<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\User;
use App\Services\TreeGraphService;
use Database\Seeders\FamilyDatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkspaceViewsAndSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_and_all_five_workspace_views_agree_with_stored_facts(): void
    {
        $this->seed(FamilyDatabaseSeeder::class);

        $owner = User::where('email', 'jsobeya@gmail.com')->firstOrFail();
        $tree = FamilyTree::where('name', 'Obeya Royal Family Tree')->firstOrFail();

        // 6 generations (0 through 5), 71 people seeded
        $this->assertEquals(71, $tree->people()->count());
        $this->assertEquals(6, $tree->people()->distinct('generation')->count('generation'));
        $this->assertEquals('Ugada', $tree->rootPerson->first_name);
        $this->assertEquals(0, $tree->rootPerson->generation);
        $this->assertTrue($tree->people()->where('first_name', 'Jacob')->where('middle_name', 'Obande')->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Emmanuel')->where('last_name', 'Obeya')->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Anthony')->where('middle_name', 'Oche Obande')->where('is_living', true)->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Ogwuche')->where('middle_name', 'Lawrence')->where('is_living', false)->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Francesca')->where('middle_name', 'Sunday')->where('is_living', false)->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Maria')->where('last_name', 'Odumu')->where('is_living', true)->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Andrew')->where('preferred_name', 'Odiba')->where('is_living', true)->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Sunday')->where('middle_name', 'Johnson')->where('generation', 5)->exists());
        $this->assertTrue($tree->people()->where('first_name', 'Benjamin')->where('middle_name', 'Ondugbe')->where('generation', 5)->exists());

        // All 5 views + settings render cleanly for owner
        $this->actingAs($owner)->get('/dashboard')->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/tree")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/gallery")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/map")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/timeline")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/directory")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/settings")->assertOk();

        // Verify map, timeline, and directory stats agree with stored facts
        $graph = app(TreeGraphService::class);
        $map = $graph->buildMapPayload($tree, false);
        $this->assertNotEmpty($map['markers']);

        $timeline = $graph->buildTimelineEntries($tree, false);
        $this->assertNotEmpty($timeline['undated']);

        $stats = $graph->buildDirectoryStats($tree->people()->get(), false);
        $this->assertEquals(71, $stats['total_members']);
        $this->assertEquals(6, $stats['generations_spanned']);
        $this->assertNotEmpty($stats['common_surnames']);
        $this->assertNotEmpty($stats['common_locations']);
    }
}
