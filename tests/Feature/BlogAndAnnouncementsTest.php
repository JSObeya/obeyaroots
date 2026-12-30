<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\BlogPost;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BlogAndAnnouncementsTest extends TestCase
{
    use RefreshDatabase;

    public function test_superadmin_blog_and_announcement_notifications_lifecycle(): void
    {
        $admin = User::factory()->create(['is_superadmin' => true]);
        $member = User::factory()->create(['is_superadmin' => false]);

        // Non-superadmin blocked from admin blog and announcements
        $this->actingAs($member)->get('/admin/blog')->assertForbidden();
        $this->actingAs($member)->get('/admin/announcements')->assertForbidden();

        // Superadmin creates a published blog post and a draft post
        $this->actingAs($admin)->post('/admin/blog', [
            'title' => 'Oklenyi Annual Homecoming 2026',
            'category' => 'Reunion & Events',
            'excerpt' => 'Relatives gather in Okpoga District.',
            'body' => 'Full story of the Obeya Royal Family gathering in Oklenyi.',
            'is_published' => true,
        ])->assertRedirect();

        $this->actingAs($admin)->post('/admin/blog', [
            'title' => 'Draft Internal Notes',
            'category' => 'Community',
            'body' => 'Not published yet.',
            'is_published' => false,
        ])->assertRedirect();

        $published = BlogPost::where('title', 'Oklenyi Annual Homecoming 2026')->firstOrFail();
        $draft = BlogPost::where('title', 'Draft Internal Notes')->firstOrFail();

        // Public blog shows published post and hides draft
        auth()->logout();
        session()->flush();
        $this->get('/blog')->assertOk()->assertSee('Oklenyi Annual Homecoming 2026')->assertDontSee('Draft Internal Notes');
        $this->get("/blog/{$published->slug}")->assertOk()->assertSee('Full story of the Obeya Royal Family');
        $this->get("/blog/{$draft->slug}")->assertNotFound();

        // Superadmin publishes an active announcement
        $this->actingAs($admin)->post('/admin/announcements', [
            'title' => 'Royal Family Meeting',
            'message' => 'All branches meet this Saturday at 4 PM WAT.',
            'priority' => 'celebration',
            'is_active' => true,
        ])->assertRedirect();

        $announcement = Announcement::where('title', 'Royal Family Meeting')->firstOrFail();

        // Signed-in member sees active announcement and can mark it read
        $this->actingAs($member)->get('/dashboard')->assertOk();
        $this->actingAs($member)->post("/announcements/{$announcement->id}/read")->assertRedirect();
        $this->assertDatabaseHas('announcement_reads', [
            'announcement_id' => $announcement->id,
            'user_id' => $member->id,
        ]);

        // Mark all read works cleanly
        $this->actingAs($member)->post('/announcements/read-all')->assertRedirect();
    }
}
