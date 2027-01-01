<?php

namespace Tests\Feature;

use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SuperadminTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_superadmin_is_forbidden_from_all_admin_routes(): void
    {
        $regularUser = User::factory()->create(['is_superadmin' => false]);

        $this->actingAs($regularUser)->get('/admin')->assertForbidden();
        $this->actingAs($regularUser)->get('/admin/users')->assertForbidden();
        $this->actingAs($regularUser)->get('/admin/trees')->assertForbidden();
        $this->actingAs($regularUser)->get('/admin/audit-logs')->assertForbidden();
    }

    public function test_superadmin_user_governance_tree_transfer_link_revocation_and_audit_logs(): void
    {
        $admin = User::factory()->create(['is_superadmin' => true]);
        $owner = User::factory()->create(['email' => 'owner@example.com']);
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);

        // Owner creates a tree with an active guest link
        $this->actingAs($owner)->post('/trees', [
            'name' => 'Governed Family Tree',
            'start_with_me' => true,
            'root_first_name' => 'Root',
            'root_last_name' => 'Person',
        ]);
        $tree = FamilyTree::where('name', 'Governed Family Tree')->firstOrFail();
        $this->actingAs($owner)->post("/trees/{$tree->id}/share-link");
        $this->assertEquals(FamilyTree::VISIBILITY_LINK_ONLY, $tree->fresh()->visibility);

        // Superadmin can access all admin views
        $this->actingAs($admin)->get('/admin')->assertOk();
        $this->actingAs($admin)->get('/admin/users')->assertOk();
        $this->actingAs($admin)->get('/admin/trees')->assertOk();
        $this->actingAs($admin)->get('/admin/audit-logs')->assertOk();

        // Prevent self-demotion and self-suspension
        $this->actingAs($admin)->patch("/admin/users/{$admin->id}/toggle-superadmin")->assertSessionHasErrors('user');
        $this->actingAs($admin)->patch("/admin/users/{$admin->id}/toggle-suspend")->assertSessionHasErrors('user');

        // Promote & demote another user
        $this->actingAs($admin)->patch("/admin/users/{$recipient->id}/toggle-superadmin")->assertRedirect();
        $this->assertTrue($recipient->fresh()->isSuperadmin());
        $this->actingAs($admin)->patch("/admin/users/{$recipient->id}/toggle-superadmin")->assertRedirect();
        $this->assertFalse($recipient->fresh()->isSuperadmin());

        // Suspend user and verify login is blocked
        $this->actingAs($admin)->patch("/admin/users/{$recipient->id}/toggle-suspend")->assertRedirect();
        $this->assertTrue($recipient->fresh()->isSuspended());

        auth()->logout();
        $this->post('/login', ['email' => 'recipient@example.com', 'password' => 'password'])
            ->assertSessionHasErrors('email');

        // Restore suspended user
        $this->actingAs($admin)->patch("/admin/users/{$recipient->id}/toggle-suspend")->assertRedirect();
        $this->assertFalse($recipient->fresh()->isSuspended());

        // Revoke guest share link on tree
        $this->actingAs($admin)->delete("/admin/trees/{$tree->id}/revoke-link")->assertRedirect();
        $this->assertEquals(FamilyTree::VISIBILITY_PRIVATE, $tree->fresh()->visibility);
        $this->assertNull($tree->fresh()->share_token_hash);

        // Transfer tree ownership from owner to recipient
        $this->actingAs($admin)->patch("/admin/trees/{$tree->id}/transfer", [
            'new_owner_email' => 'recipient@example.com',
        ])->assertRedirect();
        $this->assertEquals($recipient->id, $tree->fresh()->owner_id);
        $this->assertEquals(FamilyTree::ROLE_OWNER, $tree->fresh()->roleForUser($recipient));
        $this->assertEquals(FamilyTree::ROLE_EDITOR, $tree->fresh()->roleForUser($owner));

        // Verify audit logs recorded every action
        $this->assertGreaterThanOrEqual(6, AdminAuditLog::count());

        // Verify CLI command works
        $this->artisan('lineage:make-superadmin', ['email' => 'owner@example.com'])->assertSuccessful();
        $this->assertTrue($owner->fresh()->isSuperadmin());
        $this->artisan('lineage:make-superadmin', ['email' => 'owner@example.com', '--revoke' => true])->assertSuccessful();
        $this->assertFalse($owner->fresh()->isSuperadmin());

        // Verify Superadmin can edit a user's details and reset their password
        $this->actingAs($admin)->patch("/admin/users/{$recipient->id}", [
            'name' => 'Ada Obeya Updated',
            'email' => 'ada.updated@example.com',
        ])->assertRedirect();

        $this->assertEquals('Ada Obeya Updated', $recipient->fresh()->name);
        $this->assertEquals('ada.updated@example.com', $recipient->fresh()->email);

        $this->actingAs($admin)->put("/admin/users/{$recipient->id}/reset-password", [
            'password' => 'NewRoyalPass123!',
            'password_confirmation' => 'NewRoyalPass123!',
        ])->assertRedirect();

        // User can log in with the new reset password
        auth()->logout();
        $this->post('/login', [
            'email' => 'ada.updated@example.com',
            'password' => 'NewRoyalPass123!',
        ])->assertRedirect('/dashboard');

        // Verify Superadmin can create a new user directly
        $this->actingAs($admin)->post('/admin/users', [
            'name' => 'Ochanya Obeya',
            'email' => 'ochanya@example.com',
            'password' => 'StrongPass99!',
            'password_confirmation' => 'StrongPass99!',
            'is_superadmin' => false,
        ])->assertRedirect();

        $created = User::where('email', 'ochanya@example.com')->firstOrFail();
        $this->assertEquals('Ochanya Obeya', $created->name);
        $this->assertFalse($created->isSuperadmin());

        // Created user can log in immediately
        auth()->logout();
        $this->post('/login', [
            'email' => 'ochanya@example.com',
            'password' => 'StrongPass99!',
        ])->assertRedirect('/dashboard');

        // Soft-delete the created user and verify login is blocked
        $this->actingAs($admin)->delete("/admin/users/{$created->id}")->assertRedirect();
        $this->assertSoftDeleted('users', ['id' => $created->id]);

        auth()->logout();
        $this->post('/login', [
            'email' => 'ochanya@example.com',
            'password' => 'StrongPass99!',
        ])->assertSessionHasErrors('email');

        // Deleted filter lists trashed users
        $this->actingAs($admin)->get('/admin/users?filter=deleted')->assertOk();

        // Restore the soft-deleted user and verify login works again
        $this->actingAs($admin)->patch("/admin/users/{$created->id}/restore")->assertRedirect();
        $this->assertNotSoftDeleted('users', ['id' => $created->id]);

        auth()->logout();
        $this->post('/login', [
            'email' => 'ochanya@example.com',
            'password' => 'StrongPass99!',
        ])->assertRedirect('/dashboard');

        // Soft-delete again, then permanently delete
        $this->actingAs($admin)->delete("/admin/users/{$created->id}")->assertRedirect();
        $this->actingAs($admin)->delete("/admin/users/{$created->id}/force")->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $created->id]);
    }

    public function test_system_audit_trail_records_auth_genealogy_filters_and_exports_csv(): void
    {
        $admin = User::factory()->create(['is_superadmin' => true]);
        $member = User::factory()->create(['email' => 'member.audit@example.com']);

        // Failed login attempt is audited
        $this->post('/login', [
            'email' => 'member.audit@example.com',
            'password' => 'wrong-password',
        ])->assertSessionHasErrors('email');

        $this->assertDatabaseHas('admin_audit_logs', [
            'action' => 'auth.login_failed',
            'category' => AdminAuditLog::CATEGORY_AUTH,
            'actor_email' => 'member.audit@example.com',
        ]);

        // Successful login + tree + person creation are audited
        $this->post('/login', [
            'email' => 'member.audit@example.com',
            'password' => 'password',
        ])->assertRedirect('/dashboard');

        $this->assertDatabaseHas('admin_audit_logs', [
            'action' => 'auth.login',
            'category' => AdminAuditLog::CATEGORY_AUTH,
            'admin_id' => $member->id,
        ]);

        $this->actingAs($member)->post('/trees', [
            'name' => 'Audit Trail Tree',
            'start_with_me' => false,
        ])->assertRedirect();

        $tree = FamilyTree::where('name', 'Audit Trail Tree')->firstOrFail();

        $this->actingAs($member)->post("/trees/{$tree->id}/people", [
            'first_name' => 'Aba',
            'last_name' => 'Obeya',
            'is_living' => false,
        ])->assertRedirect();

        $this->assertDatabaseHas('admin_audit_logs', [
            'action' => 'tree.created',
            'category' => AdminAuditLog::CATEGORY_TREE,
            'target_id' => $tree->id,
        ]);

        $this->assertDatabaseHas('admin_audit_logs', [
            'action' => 'person.created',
            'category' => AdminAuditLog::CATEGORY_GENEALOGY,
        ]);

        // Filtered audit log page & CSV export work for superadmin
        $this->actingAs($admin)->get('/admin/audit-logs?category=auth&q=member.audit')->assertOk();

        $csvResponse = $this->actingAs($admin)->get('/admin/audit-logs/export?category=auth');
        $csvResponse->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csvResponse->headers->get('content-type'));
        $csvContent = $csvResponse->streamedContent();
        $this->assertStringContainsString('auth.login_failed', $csvContent);
        $this->assertStringContainsString('member.audit@example.com', $csvContent);
    }

    public function test_admin_approval_gate_blocks_unapproved_signups_and_notifies_on_approval(): void
    {
        \Illuminate\Support\Facades\Http::fake();
        config([
            'services.twilio.sid' => 'AC_TEST_SID',
            'services.twilio.token' => 'TEST_TOKEN',
            'services.twilio.sms_from' => '+15550001111',
            'services.twilio.whatsapp_from' => 'whatsapp:+14155238886',
            'services.admin_alerts.phone' => '+2348011112222',
            'services.admin_alerts.whatsapp' => '+2348011112222',
        ]);

        $admin = User::factory()->create(['is_superadmin' => true]);

        // New family member registers -> redirected to Pending Approval and NOT logged in
        $this->post('/register', [
            'name' => 'Chinedu Obeya',
            'email' => 'chinedu@example.com',
            'phone' => '08035556666',
            'password' => 'RoyalFamily2027!',
            'password_confirmation' => 'RoyalFamily2027!',
        ])->assertRedirect('/pending-approval');

        $this->assertGuest();

        $pending = User::where('email', 'chinedu@example.com')->firstOrFail();
        $this->assertEquals('+2348035556666', $pending->phone);
        $this->assertFalse($pending->isApproved());

        // Pending Approval page renders cleanly
        $this->get('/pending-approval')->assertOk();

        // Login is blocked while pending approval
        $this->post('/login', [
            'email' => 'chinedu@example.com',
            'password' => 'RoyalFamily2027!',
        ])->assertSessionHasErrors('email');

        // Superadmin sees pending filter and approves the member
        $this->actingAs($admin)->get('/admin/users?filter=pending')->assertOk();
        $this->actingAs($admin)->patch("/admin/users/{$pending->id}/approve")->assertRedirect();

        $this->assertTrue($pending->fresh()->isApproved());
        $this->assertDatabaseHas('admin_audit_logs', [
            'action' => 'user.approved',
            'target_id' => $pending->id,
        ]);

        // Twilio SMS & WhatsApp API requests were dispatched (admin + member on signup & approval)
        \Illuminate\Support\Facades\Http::assertSentCount(6);

        // Approved member can now sign in normally
        auth()->logout();
        $this->post('/login', [
            'email' => 'chinedu@example.com',
            'password' => 'RoyalFamily2027!',
        ])->assertRedirect('/dashboard');
    }
}
