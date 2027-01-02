<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\Story;
use App\Services\TreeGraphService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TreeWorkspaceController extends Controller
{
    public function __construct(
        private readonly TreeGraphService $graphService
    ) {}

    /**
     * Shared workspace shell props for all 5 views + settings.
     *
     * @return array<string, mixed>
     */
    private function workspaceProps(Request $request, FamilyTree $tree): array
    {
        $user = $request->user();
        $role = $tree->roleForUser($user);

        $treesQuery = $user->isSuperadmin()
            ? FamilyTree::query()
            : FamilyTree::query()->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                    ->orWhere('allow_registered_view', true)
                    ->orWhereHas('members', fn ($mq) => $mq->where('users.id', $user->id));
            });

        $accessibleTrees = $treesQuery
            ->select('family_trees.id', 'family_trees.name', 'family_trees.owner_id')
            ->orderBy('family_trees.id')
            ->get()
            ->map(fn (FamilyTree $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'role' => $t->roleForUser($user),
            ])
            ->values()
            ->all();

        return [
            'tree' => [
                'id' => $tree->id,
                'name' => $tree->name,
                'description' => $tree->description,
                'slug' => $tree->slug,
                'root_person_id' => $tree->root_person_id,
                'visibility' => $tree->visibility,
                'has_share_link' => $tree->visibility === FamilyTree::VISIBILITY_LINK_ONLY && $tree->share_token_hash !== null,
                'allow_ancestor_matching' => (bool) $tree->allow_ancestor_matching,
                'allow_registered_view' => (bool) $tree->allow_registered_view,
                'role' => $role,
                'can_edit' => in_array($role, [FamilyTree::ROLE_OWNER, FamilyTree::ROLE_EDITOR], true),
                'is_owner' => $role === FamilyTree::ROLE_OWNER,
            ],
            'accessibleTrees' => $accessibleTrees,
            'guestMode' => false,
            'shareToken' => null,
            'initialPersonId' => $request->query('person') ? (int) $request->query('person') : null,
        ];
    }

    public function tree(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('view', $tree);

        $people = $tree->people()
            ->orderBy('generation')
            ->orderBy('birth_date')
            ->orderBy('id')
            ->get()
            ->map(fn (Person $p) => $p->toGraphNode($tree->id))
            ->values()
            ->all();

        $relationships = $tree->relationships()
            ->get()
            ->map(fn (Relationship $r) => [
                'id' => $r->id,
                'person_id' => $r->person_id,
                'related_person_id' => $r->related_person_id,
                'type' => $r->type,
                'status' => $r->type === Relationship::TYPE_SPOUSE ? ($r->status ?: Relationship::STATUS_MARRIED) : null,
                'marriage_date' => $r->marriage_date?->format('Y-m-d'),
                'marriage_date_approx' => $r->marriage_date_approx,
                'marriage_place' => $r->marriage_place,
                'end_date' => $r->end_date?->format('Y-m-d'),
                'end_date_approx' => $r->end_date_approx,
            ])
            ->values()
            ->all();

        return Inertia::render('Tree/CanvasView', [
            ...$this->workspaceProps($request, $tree),
            'people' => $people,
            'relationships' => $relationships,
        ]);
    }

    public function gallery(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('view', $tree);

        $media = $tree->mediaItems()
            ->with('people:id,first_name,middle_name,last_name,preferred_name')
            ->latest()
            ->get()
            ->map(fn (MediaItem $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'caption' => $m->caption,
                'media_type' => $m->media_type,
                'mime_type' => $m->mime_type,
                'file_size' => $m->file_size,
                'original_filename' => $m->original_filename,
                'year' => $m->year,
                'location' => $m->location,
                'album' => $m->album,
                'file_url' => route('trees.media.file', ['tree' => $tree->id, 'media' => $m->id]),
                'thumbnail_url' => $m->thumbnail_path
                    ? route('trees.media.thumbnail', ['tree' => $tree->id, 'media' => $m->id])
                    : null,
                'tagged_people' => $m->people->map(fn (Person $p) => [
                    'id' => $p->id,
                    'full_name' => $p->fullName(),
                ])->values()->all(),
                'created_at' => $m->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        $peopleOptions = $tree->people()
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->get(['id', 'first_name', 'middle_name', 'last_name'])
            ->map(fn (Person $p) => [
                'id' => $p->id,
                'full_name' => $p->fullName(),
            ])
            ->values()
            ->all();

        $albums = $tree->mediaItems()
            ->distinct()
            ->orderBy('album')
            ->pluck('album')
            ->values()
            ->all();

        return Inertia::render('Tree/GalleryView', [
            ...$this->workspaceProps($request, $tree),
            'mediaItems' => $media,
            'peopleOptions' => $peopleOptions,
            'albums' => $albums,
        ]);
    }

    public function map(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('view', $tree);

        $mapPayload = $this->graphService->buildMapPayload($tree, false);
        $generations = $tree->people()->distinct()->orderBy('generation')->pluck('generation')->values()->all();

        return Inertia::render('Tree/MapView', [
            ...$this->workspaceProps($request, $tree),
            'mapData' => $mapPayload,
            'generations' => $generations,
        ]);
    }

    public function timeline(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('view', $tree);

        $timeline = $this->graphService->buildTimelineEntries($tree, false);
        $generations = $tree->people()->distinct()->orderBy('generation')->pluck('generation')->values()->all();

        return Inertia::render('Tree/TimelineView', [
            ...$this->workspaceProps($request, $tree),
            'timeline' => $timeline,
            'generations' => $generations,
        ]);
    }

    public function directory(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('view', $tree);

        $peopleCollection = $tree->people()
            ->orderBy('last_name')
            ->orderBy('first_name')
            ->get();

        $people = $peopleCollection
            ->map(fn (Person $p) => $p->toGraphNode($tree->id))
            ->values()
            ->all();

        $stats = $this->graphService->buildDirectoryStats($peopleCollection, false);

        return Inertia::render('Tree/DirectoryView', [
            ...$this->workspaceProps($request, $tree),
            'people' => $people,
            'stats' => $stats,
        ]);
    }

    public function settings(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('manageSettings', $tree);

        $collaborators = $tree->members()
            ->orderByRaw("CASE WHEN family_tree_user.role = 'owner' THEN 0 ELSE 1 END")
            ->orderBy('users.name')
            ->get()
            ->map(fn ($u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $tree->roleForUser($u),
                'is_owner' => (int) $u->id === (int) $tree->owner_id,
            ])
            ->values()
            ->all();

        $peopleOptions = $tree->people()
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->get(['id', 'first_name', 'middle_name', 'last_name'])
            ->map(fn (Person $p) => [
                'id' => $p->id,
                'full_name' => $p->fullName(),
            ])
            ->values()
            ->all();

        return Inertia::render('Tree/SettingsView', [
            ...$this->workspaceProps($request, $tree),
            'collaborators' => $collaborators,
            'peopleOptions' => $peopleOptions,
            'guestPreviewStats' => [
                'total_people' => $tree->people()->count(),
                'masked_people' => $tree->people()->get()->filter(fn (Person $p) => $p->isMaskedForGuest())->count(),
                'excluded_stories' => $tree->stories()->count(),
                'excluded_media' => $tree->mediaItems()->count(),
            ],
        ]);
    }

    public function updateSettings(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('manageSettings', $tree);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1000'],
            'root_person_id' => ['nullable', 'integer'],
            'allow_registered_view' => ['sometimes', 'boolean'],
        ]);

        if (! empty($validated['root_person_id'])) {
            $existsInTree = $tree->people()->where('id', $validated['root_person_id'])->exists();
            if (! $existsInTree) {
                return back()->withErrors(['root_person_id' => 'Selected root person does not belong to this tree.']);
            }
        }

        $tree->update([
            'name' => trim($validated['name']),
            'description' => ! empty($validated['description']) ? trim($validated['description']) : null,
            'root_person_id' => $validated['root_person_id'] ?? null,
            'allow_registered_view' => array_key_exists('allow_registered_view', $validated)
                ? (bool) $validated['allow_registered_view']
                : $tree->allow_registered_view,
        ]);

        $this->graphService->recalculateGenerations($tree);

        return back()->with('success', 'Tree settings saved.');
    }

    public function search(Request $request, FamilyTree $tree): JsonResponse
    {
        $this->authorize('view', $tree);

        $q = trim((string) $request->query('q', ''));
        if ($q === '') {
            return response()->json(['people' => [], 'stories' => [], 'media' => []]);
        }

        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $q).'%';

        $people = $tree->people()
            ->where(function ($query) use ($like) {
                $query->where('first_name', 'like', $like)
                    ->orWhere('middle_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('maiden_name', 'like', $like)
                    ->orWhere('preferred_name', 'like', $like)
                    ->orWhere('birth_place', 'like', $like)
                    ->orWhere('occupation', 'like', $like);
            })
            ->limit(10)
            ->get()
            ->map(fn (Person $p) => [
                'id' => $p->id,
                'full_name' => $p->fullName(),
                'maiden_name' => $p->maiden_name,
                'preferred_name' => $p->preferred_name,
                'lifespan' => $p->lifespanLabel(),
                'birth_place' => $p->birth_place,
            ])
            ->values()
            ->all();

        $stories = $tree->stories()
            ->with('person:id,first_name,middle_name,last_name')
            ->where(function ($query) use ($like) {
                $query->where('title', 'like', $like)
                    ->orWhere('content', 'like', $like)
                    ->orWhere('author_name', 'like', $like);
            })
            ->limit(6)
            ->get()
            ->map(fn (Story $s) => [
                'id' => $s->id,
                'person_id' => $s->person_id,
                'person_name' => $s->person?->fullName(),
                'title' => $s->title,
                'author_name' => $s->author_name,
            ])
            ->values()
            ->all();

        $media = $tree->mediaItems()
            ->where(function ($query) use ($like) {
                $query->where('title', 'like', $like)
                    ->orWhere('caption', 'like', $like)
                    ->orWhere('album', 'like', $like)
                    ->orWhere('location', 'like', $like);
            })
            ->limit(6)
            ->get()
            ->map(fn (MediaItem $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'media_type' => $m->media_type,
                'year' => $m->year,
                'album' => $m->album,
            ])
            ->values()
            ->all();

        return response()->json([
            'people' => $people,
            'stories' => $stories,
            'media' => $media,
        ]);
    }
}
