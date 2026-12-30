<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\BlogPost;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class BlogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $category = trim((string) $request->query('category', 'all'));

        $posts = BlogPost::query()
            ->published()
            ->with('author:id,name')
            ->when($category !== '' && $category !== 'all', fn ($q) => $q->where('category', $category))
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
                $q->where(fn ($sub) => $sub->where('title', 'like', $like)
                    ->orWhere('excerpt', 'like', $like)
                    ->orWhere('body', 'like', $like));
            })
            ->orderByDesc('published_at')
            ->latest()
            ->paginate(12)
            ->withQueryString()
            ->through(fn (BlogPost $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'slug' => $p->slug,
                'category' => $p->category,
                'excerpt' => $p->excerpt ?: str($p->body)->stripTags()->limit(180)->toString(),
                'author_name' => $p->author?->name ?? 'Obeya Family Roots',
                'cover_url' => $p->cover_image_path ? route('blog.cover', ['post' => $p->id, 'v' => $p->updated_at?->timestamp]) : null,
                'published_at' => ($p->published_at ?? $p->created_at)?->toIso8601String(),
            ]);

        return Inertia::render('Blog/Index', [
            'posts' => $posts,
            'categories' => BlogPost::CATEGORIES,
            'filters' => [
                'q' => $search,
                'category' => $category,
            ],
        ]);
    }

    public function show(string $slug): Response
    {
        $post = BlogPost::query()
            ->published()
            ->with('author:id,name')
            ->where('slug', $slug)
            ->firstOrFail();

        return Inertia::render('Blog/Show', [
            'post' => [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'category' => $post->category,
                'excerpt' => $post->excerpt,
                'body' => $post->body,
                'author_name' => $post->author?->name ?? 'Obeya Family Roots',
                'cover_url' => $post->cover_image_path ? route('blog.cover', ['post' => $post->id, 'v' => $post->updated_at?->timestamp]) : null,
                'published_at' => ($post->published_at ?? $post->created_at)?->toIso8601String(),
            ],
        ]);
    }

    public function serveCover(BlogPost $post): BinaryFileResponse
    {
        abort_unless($post->is_published || request()->user()?->isSuperadmin(), 404);
        abort_unless($post->cover_image_path && Storage::disk('local')->exists($post->cover_image_path), 404);

        return response()->file(Storage::disk('local')->path($post->cover_image_path), [
            'Cache-Control' => 'public, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function markAnnouncementRead(Request $request, Announcement $announcement): RedirectResponse
    {
        $user = $request->user();

        DB::table('announcement_reads')->upsert(
            [
                'announcement_id' => $announcement->id,
                'user_id' => $user->id,
                'read_at' => now(),
            ],
            ['announcement_id', 'user_id'],
            ['read_at']
        );

        return back();
    }

    public function markAllAnnouncementsRead(Request $request): RedirectResponse
    {
        $user = $request->user();
        $ids = Announcement::query()->activeNow()->pluck('id');
        $now = now();

        $rows = $ids->map(fn ($id) => [
            'announcement_id' => $id,
            'user_id' => $user->id,
            'read_at' => $now,
        ])->all();

        if (! empty($rows)) {
            DB::table('announcement_reads')->upsert($rows, ['announcement_id', 'user_id'], ['read_at']);
        }

        return back()->with('success', 'All announcements marked as read.');
    }
}
