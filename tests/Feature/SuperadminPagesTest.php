<?php

namespace Tests\Feature;

use App\Models\AdminAuditLog;
use App\Models\SitePage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SuperadminPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_superadmin_can_edit_homepage_and_about_page_and_non_admin_is_blocked(): void
    {
        $admin = User::factory()->create(['is_superadmin' => true]);
        $member = User::factory()->create(['is_superadmin' => false]);

        // Public / and /about load cleanly
        $this->get('/')->assertOk();
        $this->get('/about')->assertOk();

        // Non-superadmin blocked from /admin/pages
        $this->actingAs($member)->get('/admin/pages')->assertForbidden();
        $this->actingAs($member)->patch('/admin/pages/home', SitePage::defaultHomeContent())->assertForbidden();

        // Superadmin can open /admin/pages
        $this->actingAs($admin)->get('/admin/pages')->assertOk();

        // Superadmin updates Homepage
        $updatedHome = SitePage::defaultHomeContent();
        $updatedHome['hero_title'] = 'Welcome to the Royal House of Obeya';
        $this->actingAs($admin)->patch('/admin/pages/home', $updatedHome)->assertRedirect();

        $this->assertEquals('Welcome to the Royal House of Obeya', SitePage::getContentForSlug('home')['hero_title']);

        // Superadmin updates About Page
        $updatedAbout = SitePage::defaultAboutContent();
        $updatedAbout['headline'] = 'History of the Obeya Dynasty';
        $this->actingAs($admin)->patch('/admin/pages/about', $updatedAbout)->assertRedirect();

        $this->assertEquals('History of the Obeya Dynasty', SitePage::getContentForSlug('about')['headline']);
        $this->assertEquals(2, AdminAuditLog::where('action', 'page.updated')->count());

        // Public pages reflect updates
        auth()->logout();
        $this->get('/')->assertOk()->assertSee('Welcome to the Royal House of Obeya');
        $this->get('/about')->assertOk()->assertSee('History of the Obeya Dynasty');
    }
}
