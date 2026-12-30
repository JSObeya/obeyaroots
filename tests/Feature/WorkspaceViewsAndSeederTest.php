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

        $owner = User::where('email', 'elena@lineage.test')->firstOrFail();
        $sibling = User::where('email', 'marcus@lineage.test')->firstOrFail();
        $tree = FamilyTree::where('name', 'The Mercer–Okafor Heritage')->firstOrFail();
        $isolatedTree = FamilyTree::where('name', 'The Chen Family Chronicle')->firstOrFail();

        // 4 generations, 18 people seeded
        $this->assertEquals(18, $tree->people()->count());
        $this->assertEquals(4, $tree->people()->distinct('generation')->count('generation'));

        // Sibling has access to Tree 1, denied access to Tree 2
        $this->actingAs($sibling)->get("/trees/{$tree->id}/tree")->assertOk();
        $this->actingAs($sibling)->get("/trees/{$isolatedTree->id}/tree")->assertForbidden();

        // All 5 views + settings render cleanly for owner
        $this->actingAs($owner)->get('/dashboard')->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/tree")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/gallery")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/map")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/timeline")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/directory")->assertOk();
        $this->actingAs($owner)->get("/trees/{$tree->id}/settings")->assertOk();

        // Verify map paths, comparisons, timeline, and directory stats agree with stored facts
        $graph = app(TreeGraphService::class);
        $map = $graph->buildMapPayload($tree, false);
        $this->assertNotEmpty($map['markers']);
        $this->assertNotEmpty($map['migration_paths']);
        $this->assertNotEmpty($map['birthplace_comparisons']);
        // Undated/un-geocoded Grace milestone is preserved in locations_list with has_coordinates = false
        $unmapped = array_filter($map['locations_list'], fn ($l) => ! $l['has_coordinates']);
        $this->assertNotEmpty($unmapped);

        $timeline = $graph->buildTimelineEntries($tree, false);
        $this->assertNotEmpty($timeline['dated']);
        $this->assertNotEmpty($timeline['undated']);

        $stats = $graph->buildDirectoryStats($tree->people()->get(), false);
        $this->assertEquals(18, $stats['total_members']);
        $this->assertEquals(4, $stats['generations_spanned']);
        $this->assertEquals(1912, $stats['earliest_birth_year']);
        $this->assertNotEmpty($stats['common_surnames']);
        $this->assertNotEmpty($stats['common_locations']);
    }
}
