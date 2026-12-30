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

        // 6 generations (0 through 5), 17 people seeded, Ugada is Root (Gen 0)
        $this->assertEquals(17, $tree->people()->count());
        $this->assertEquals(6, $tree->people()->distinct('generation')->count('generation'));
        $this->assertEquals('Ugada', $tree->rootPerson->first_name);
        $this->assertEquals(0, $tree->rootPerson->generation);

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
        $this->assertEquals(17, $stats['total_members']);
        $this->assertEquals(6, $stats['generations_spanned']);
        $this->assertNotEmpty($stats['common_surnames']);
        $this->assertNotEmpty($stats['common_locations']);
    }
}
