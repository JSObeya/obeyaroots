<?php

use App\Http\Controllers\Admin\ContentController;
use App\Http\Controllers\Admin\SuperadminController;
use App\Http\Controllers\AncestorMatchController;
use App\Http\Controllers\Auth\AccountController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\BackupController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\CollaborationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GuestShareController;
use App\Http\Controllers\LifeEventController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\PersonController;
use App\Http\Controllers\RelationshipController;
use App\Http\Controllers\StoryController;
use App\Http\Controllers\TreeWorkspaceController;
use Illuminate\Support\Facades\Route;

// Public welcome, about, blog & authentication
Route::get('/', [AuthController::class, 'welcome'])->name('welcome');
Route::get('/about', [AuthController::class, 'about'])->name('about');
Route::get('/blog', [BlogController::class, 'index'])->name('blog.index');
Route::get('/blog/cover/{post}', [BlogController::class, 'serveCover'])->name('blog.cover');
Route::get('/blog/{slug}', [BlogController::class, 'show'])->name('blog.show');

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');

    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth');
    Route::get('/pending-approval', [AuthController::class, 'showPendingApproval'])->name('pending-approval');

    Route::get('/forgot-password', [AuthController::class, 'showForgotPassword'])->name('password.request');
    Route::post('/forgot-password', [AuthController::class, 'sendResetLink'])->middleware('throttle:auth')->name('password.email');

    Route::get('/reset-password/{token}', [AuthController::class, 'showResetPassword'])->name('password.reset');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:auth')->name('password.update');
});

// Guest read-only shared tree routes (completely separate from authenticated management routes)
Route::prefix('shared/{token}')->middleware('throttle:guest-share')->name('shared.')->group(function () {
    Route::get('/', [GuestShareController::class, 'tree'])->name('tree');
    Route::get('/gallery', [GuestShareController::class, 'gallery'])->name('gallery');
    Route::get('/map', [GuestShareController::class, 'map'])->name('map');
    Route::get('/timeline', [GuestShareController::class, 'timeline'])->name('timeline');
    Route::get('/directory', [GuestShareController::class, 'directory'])->name('directory');
    Route::get('/search', [GuestShareController::class, 'search'])->name('search');
    Route::get('/people/{person}', [GuestShareController::class, 'showPerson'])->name('people.show');
});

// Authenticated routes
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // Announcements read tracking
    Route::post('/announcements/read-all', [BlogController::class, 'markAllAnnouncementsRead'])->name('announcements.read-all');
    Route::post('/announcements/{announcement}/read', [BlogController::class, 'markAnnouncementRead'])->name('announcements.read');

    // Account settings
    Route::get('/account', [AccountController::class, 'show'])->name('account.show');
    Route::patch('/account', [AccountController::class, 'updateProfile'])->name('account.update');
    Route::put('/account/password', [AccountController::class, 'updatePassword'])->name('account.password');
    Route::delete('/account', [AccountController::class, 'destroy'])->name('account.destroy');

    // Superadmin backend
    Route::prefix('admin')->middleware('superadmin')->name('admin.')->group(function () {
        Route::get('/', [SuperadminController::class, 'overview'])->name('dashboard');
        Route::get('/users', [SuperadminController::class, 'users'])->name('users.index');
        Route::post('/users', [SuperadminController::class, 'storeUser'])->name('users.store');
        Route::patch('/users/{user}', [SuperadminController::class, 'updateUser'])->name('users.update');
        Route::put('/users/{user}/reset-password', [SuperadminController::class, 'resetUserPassword'])->name('users.reset-password');
        Route::patch('/users/{user}/toggle-superadmin', [SuperadminController::class, 'toggleSuperadmin'])->name('users.toggle-superadmin');
        Route::patch('/users/{user}/toggle-suspend', [SuperadminController::class, 'toggleSuspend'])->name('users.toggle-suspend');
        Route::patch('/users/{user}/approve', [SuperadminController::class, 'approveUser'])->name('users.approve');
        Route::delete('/users/{user}', [SuperadminController::class, 'destroyUser'])->name('users.destroy');
        Route::patch('/users/{user}/restore', [SuperadminController::class, 'restoreUser'])->withTrashed()->name('users.restore');
        Route::delete('/users/{user}/force', [SuperadminController::class, 'forceDestroyUser'])->withTrashed()->name('users.force-destroy');

        Route::get('/trees', [SuperadminController::class, 'trees'])->name('trees.index');
        Route::patch('/trees/{tree}/transfer', [SuperadminController::class, 'transferTreeOwnership'])->name('trees.transfer');
        Route::delete('/trees/{tree}/revoke-link', [SuperadminController::class, 'revokeTreeShareLink'])->name('trees.revoke-link');
        Route::delete('/trees/{tree}', [SuperadminController::class, 'destroyTree'])->name('trees.destroy');

        Route::get('/pages', [SuperadminController::class, 'pages'])->name('pages.index');
        Route::patch('/pages/{slug}', [SuperadminController::class, 'updatePage'])->name('pages.update');

        Route::get('/blog', [ContentController::class, 'blogIndex'])->name('blog.index');
        Route::post('/blog', [ContentController::class, 'blogStore'])->name('blog.store');
        Route::patch('/blog/{post}', [ContentController::class, 'blogUpdate'])->name('blog.update');
        Route::delete('/blog/{post}', [ContentController::class, 'blogDestroy'])->name('blog.destroy');

        Route::get('/announcements', [ContentController::class, 'announcementsIndex'])->name('announcements.index');
        Route::post('/announcements', [ContentController::class, 'announcementStore'])->name('announcements.store');
        Route::patch('/announcements/{announcement}', [ContentController::class, 'announcementUpdate'])->name('announcements.update');
        Route::delete('/announcements/{announcement}', [ContentController::class, 'announcementDestroy'])->name('announcements.destroy');

        Route::get('/audit-logs', [SuperadminController::class, 'auditLogs'])->name('audit-logs.index');
        Route::get('/audit-logs/export', [SuperadminController::class, 'exportAuditLogs'])->name('audit-logs.export');
    });

    // Dashboard & tree lifecycle
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('/trees', [DashboardController::class, 'store'])->name('trees.store');
    Route::delete('/trees/{tree}', [DashboardController::class, 'destroy'])->name('trees.destroy');

    // Import / Restore into a new private tree
    Route::post('/trees/import/preview', [BackupController::class, 'previewImport'])->name('trees.import.preview');
    Route::post('/trees/import/restore', [BackupController::class, 'restoreImport'])->name('trees.import.restore');

    // Scoped family tree workspace & resources
    Route::prefix('trees/{tree}')->name('trees.')->group(function () {
        // Redirect bare /trees/{tree} to /trees/{tree}/tree
        Route::get('/', fn (\App\Models\FamilyTree $tree) => redirect()->route('trees.tree', ['tree' => $tree->id]))->name('show');

        // Five primary views + settings + search
        Route::get('/tree', [TreeWorkspaceController::class, 'tree'])->name('tree');
        Route::get('/gallery', [TreeWorkspaceController::class, 'gallery'])->name('gallery');
        Route::get('/map', [TreeWorkspaceController::class, 'map'])->name('map');
        Route::get('/timeline', [TreeWorkspaceController::class, 'timeline'])->name('timeline');
        Route::get('/directory', [TreeWorkspaceController::class, 'directory'])->name('directory');
        Route::get('/settings', [TreeWorkspaceController::class, 'settings'])->name('settings');
        Route::patch('/settings', [TreeWorkspaceController::class, 'updateSettings'])->name('settings.update');
        Route::get('/search', [TreeWorkspaceController::class, 'search'])->name('search');

        // People & Avatars
        Route::get('/people/duplicates', [PersonController::class, 'checkDuplicates'])->name('people.duplicates');
        Route::post('/people', [PersonController::class, 'store'])->name('people.store');
        Route::get('/people/{person}', [PersonController::class, 'show'])->name('people.show');
        Route::patch('/people/{person}', [PersonController::class, 'update'])->name('people.update');
        Route::delete('/people/{person}', [PersonController::class, 'destroy'])->name('people.destroy');
        Route::post('/people/{person}/avatar', [PersonController::class, 'uploadAvatar'])->middleware('throttle:uploads')->name('people.avatar.upload');
        Route::get('/people/{person}/avatar', [PersonController::class, 'serveAvatar'])->name('people.avatar');

        // Relationships
        Route::post('/relationships', [RelationshipController::class, 'store'])->name('relationships.store');
        Route::patch('/relationships/{relationship}', [RelationshipController::class, 'update'])->name('relationships.update');
        Route::delete('/relationships/{relationship}', [RelationshipController::class, 'destroy'])->name('relationships.destroy');

        // Life Events
        Route::post('/people/{person}/events', [LifeEventController::class, 'store'])->name('events.store');
        Route::patch('/events/{event}', [LifeEventController::class, 'update'])->name('events.update');
        Route::delete('/events/{event}', [LifeEventController::class, 'destroy'])->name('events.destroy');

        // Stories
        Route::post('/people/{person}/stories', [StoryController::class, 'store'])->name('stories.store');
        Route::patch('/stories/{story}', [StoryController::class, 'update'])->name('stories.update');
        Route::delete('/stories/{story}', [StoryController::class, 'destroy'])->name('stories.destroy');

        // Media & Heirloom Vault
        Route::post('/media', [MediaController::class, 'store'])->middleware('throttle:uploads')->name('media.store');
        Route::patch('/media/{media}', [MediaController::class, 'update'])->name('media.update');
        Route::delete('/media/{media}/people/{person}', [MediaController::class, 'detachPerson'])->name('media.detach');
        Route::delete('/media/{media}', [MediaController::class, 'destroy'])->name('media.destroy');
        Route::get('/media/{media}/file', [MediaController::class, 'serveFile'])->name('media.file');
        Route::get('/media/{media}/thumbnail', [MediaController::class, 'serveThumbnail'])->name('media.thumbnail');

        // Collaborators & Guest Share Links
        Route::post('/collaborators', [CollaborationController::class, 'invite'])->name('collaborators.invite');
        Route::patch('/collaborators/{user}', [CollaborationController::class, 'updateRole'])->name('collaborators.update');
        Route::delete('/collaborators/{user}', [CollaborationController::class, 'removeMember'])->name('collaborators.remove');
        Route::post('/share-link', [CollaborationController::class, 'enableOrRotateShareLink'])->name('share.enable');
        Route::delete('/share-link', [CollaborationController::class, 'revokeShareLink'])->name('share.revoke');

        // Backups (Export)
        Route::get('/export/json', [BackupController::class, 'exportJson'])->name('export.json');
        Route::get('/export/archive', [BackupController::class, 'exportArchive'])->name('export.archive');

        // Opt-in Ancestor Matching (owner-only, deceased ancestors only)
        Route::get('/matches', [AncestorMatchController::class, 'index'])->name('matches.index');
        Route::patch('/settings/matching', [AncestorMatchController::class, 'toggleOptIn'])->name('matching.toggle');
        Route::post('/matches/scan', [AncestorMatchController::class, 'scan'])->name('matches.scan');
        Route::post('/matches/{match}/approve', [AncestorMatchController::class, 'approve'])->name('matches.approve');
        Route::post('/matches/{match}/dismiss', [AncestorMatchController::class, 'dismiss'])->name('matches.dismiss');
        Route::post('/matches/{match}/invite', [AncestorMatchController::class, 'inviteConnectedOwner'])->name('matches.invite');
    });
});
