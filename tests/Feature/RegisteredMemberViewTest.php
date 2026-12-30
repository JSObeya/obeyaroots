<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\User;
use Database\Seeders\FamilyDatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegisteredMemberViewTest extends TestCase
{
    use RefreshDatabase;

    public function test_registered_users_automatically_get_read_only_access_when_enabled(): void
    {
        $this->seed(FamilyDatabaseSeeder::class);

        $owner = User::where('email', 'jsobeya@gmail.com')->firstOrFail();
        $tree = FamilyTree::where('name', 'Obeya Royal Family Tree')->firstOrFail();
        $this->assertTrue($tree->allow_registered_view);

        // Brand-new user registers with no explicit invitation
        $newVisitor = User::factory()->create(['name' => 'Cousin Visitor', 'email' => 'cousin@example.com']);

        // Automatically sees Obeya Royal Family Tree as Can view (viewer)
        $this->assertEquals(FamilyTree::ROLE_VIEWER, $tree->roleForUser($newVisitor));

        $this->actingAs($newVisitor)->get('/dashboard')->assertOk();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/tree")->assertOk();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/gallery")->assertOk();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/map")->assertOk();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/timeline")->assertOk();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/directory")->assertOk();
        $this->actingAs($newVisitor)->getJson("/trees/{$tree->id}/search?q=Ugada")->assertOk();

        // Strictly denied from editing, settings, or exporting
        $this->actingAs($newVisitor)->post("/trees/{$tree->id}/people", ['first_name' => 'Unauthorized'])->assertForbidden();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/settings")->assertForbidden();
        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/export/json")->assertForbidden();

        // Turning off allow_registered_view immediately revokes access
        $this->actingAs($owner)->patch("/trees/{$tree->id}/settings", [
            'name' => $tree->name,
            'root_person_id' => $tree->root_person_id,
            'allow_registered_view' => false,
        ])->assertRedirect();

        $this->actingAs($newVisitor)->get("/trees/{$tree->id}/tree")->assertForbidden();
    }
}
