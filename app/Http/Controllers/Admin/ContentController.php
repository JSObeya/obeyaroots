<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\Announcement;
use App\Models\BlogPost;
use App\Services\MediaStorageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ContentController extends Controller
{
    public function __construct(
        private readonly MediaStorageService $mediaStorage
    ) {}

    public function blogIndex(): Response
    {
        $posts = BlogPost::query()
            ->with('author:id,name')
            ->latest()
            ->paginate(20)
            ->through(fn (BlogPost $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'slug' => $p->slug,
                'category' => $p->category,
                'excerpt' => $p->excerpt,
                'body' => $p->body,
                'is_published' => $p->is_published,
                'published_at' => $p->published_at?->toIso8601String(),
                'author_name' => $p->author?->name ?? 'Superadmin',
                'cover_url' => $p->cover_image_path ? route('blog.cover', ['post' => $p->id, 'v' => $p->updated_at?->timestamp]) : null,
                'created_at' => $p->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Blog', [
            'posts' => $posts,
            'categories' => BlogPost::CATEGORIES,
        ]);
    }

    public function blogStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:220'],
            'category' => ['required', 'string', 'max:60'],
            'excerpt' => ['nullable', 'string', 'max:600'],
            'body' => ['required', 'string', 'max:50000'],
            'is_published' => ['boolean'],
            'cover_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $coverPath = null;
        if ($request->hasFile('cover_image')) {
            $dir = 'lineage/blog';
            Storage::disk('local')->makeDirectory($dir);
            $ext = strtolower($request->file('cover_image')->getClientOriginalExtension() ?: 'jpg');
            $coverPath = "{$dir}/".Str::uuid().".{$ext}";
            Storage::disk('local')->put($coverPath, file_get_contents($request->file('cover_image')->getRealPath()));
        }

        $isPublished = (bool) ($validated['is_published'] ?? true);

        $post = BlogPost::create([
            'author_id' => $request->user()->id,
            'title' => trim($validated['title']),
            'slug' => BlogPost::generateUniqueSlug($validated['title']),
            'category' => trim($validated['category']),
            'excerpt' => ! empty($validated['excerpt']) ? trim($validated['excerpt']) : null,
            'body' => trim($validated['body']),
            'cover_image_path' => $coverPath,
            'is_published' => $isPublished,
            'published_at' => $isPublished ? now() : null,
        ]);

        AdminAuditLog::record($request->user(), 'blog.created', "Created blog post \"{$post->title}\"", 'blog_post', $post->id, $request->ip());

        return back()->with('success', "Blog post \"{$post->title}\" saved.");
    }

    public function blogUpdate(Request $request, BlogPost $post): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:220'],
            'category' => ['required', 'string', 'max:60'],
            'excerpt' => ['nullable', 'string', 'max:600'],
            'body' => ['required', 'string', 'max:50000'],
            'is_published' => ['boolean'],
            'cover_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $coverPath = $post->cover_image_path;
        if ($request->hasFile('cover_image')) {
            $old = $coverPath;
            $dir = 'lineage/blog';
            Storage::disk('local')->makeDirectory($dir);
            $ext = strtolower($request->file('cover_image')->getClientOriginalExtension() ?: 'jpg');
            $coverPath = "{$dir}/".Str::uuid().".{$ext}";
            Storage::disk('local')->put($coverPath, file_get_contents($request->file('cover_image')->getRealPath()));
            $this->mediaStorage->deleteFileIfExists($old);
        }

        $isPublished = (bool) ($validated['is_published'] ?? $post->is_published);

        $post->update([
            'title' => trim($validated['title']),
            'category' => trim($validated['category']),
            'excerpt' => ! empty($validated['excerpt']) ? trim($validated['excerpt']) : null,
            'body' => trim($validated['body']),
            'cover_image_path' => $coverPath,
            'is_published' => $isPublished,
            'published_at' => $isPublished ? ($post->published_at ?? now()) : null,
        ]);

        AdminAuditLog::record($request->user(), 'blog.updated', "Updated blog post \"{$post->title}\"", 'blog_post', $post->id, $request->ip());

        return back()->with('success', "Updated \"{$post->title}\".");
    }

    public function blogDestroy(Request $request, BlogPost $post): RedirectResponse
    {
        $title = $post->title;
        $cover = $post->cover_image_path;
        $id = $post->id;

        $post->delete();
        $this->mediaStorage->deleteFileIfExists($cover);

        AdminAuditLog::record($request->user(), 'blog.deleted', "Deleted blog post \"{$title}\"", 'blog_post', $id, $request->ip());

        return back()->with('success', "Deleted blog post \"{$title}\".");
    }

    public function announcementsIndex(): Response
    {
        $announcements = Announcement::query()
            ->with('creator:id,name')
            ->latest()
            ->paginate(20)
            ->through(fn (Announcement $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'message' => $a->message,
                'priority' => $a->priority,
                'is_active' => $a->is_active,
                'starts_at' => $a->starts_at?->format('Y-m-d\TH:i'),
                'expires_at' => $a->expires_at?->format('Y-m-d\TH:i'),
                'creator_name' => $a->creator?->name ?? 'Superadmin',
                'created_at' => $a->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Announcements', [
            'announcementItems' => $announcements,
        ]);
    }

    public function announcementStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'message' => ['required', 'string', 'max:2000'],
            'priority' => ['required', Rule::in(Announcement::PRIORITIES)],
            'is_active' => ['boolean'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);

        $announcement = Announcement::create([
            'created_by' => $request->user()->id,
            'title' => trim($validated['title']),
            'message' => trim($validated['message']),
            'priority' => $validated['priority'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
        ]);

        AdminAuditLog::record($request->user(), 'announcement.created', "Published announcement \"{$announcement->title}\"", 'announcement', $announcement->id, $request->ip());

        return back()->with('success', "Announcement \"{$announcement->title}\" saved.");
    }

    public function announcementUpdate(Request $request, Announcement $announcement): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'message' => ['required', 'string', 'max:2000'],
            'priority' => ['required', Rule::in(Announcement::PRIORITIES)],
            'is_active' => ['boolean'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);

        $announcement->update([
            'title' => trim($validated['title']),
            'message' => trim($validated['message']),
            'priority' => $validated['priority'],
            'is_active' => (bool) ($validated['is_active'] ?? false),
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
        ]);

        AdminAuditLog::record($request->user(), 'announcement.updated', "Updated announcement \"{$announcement->title}\"", 'announcement', $announcement->id, $request->ip());

        return back()->with('success', "Announcement \"{$announcement->title}\" updated.");
    }

    public function announcementDestroy(Request $request, Announcement $announcement): RedirectResponse
    {
        $title = $announcement->title;
        $id = $announcement->id;
        $announcement->delete();

        AdminAuditLog::record($request->user(), 'announcement.deleted', "Deleted announcement \"{$title}\"", 'announcement', $id, $request->ip());

        return back()->with('success', "Deleted announcement \"{$title}\".");
    }
}
