<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class GuestShareController extends Controller
{
    public function __construct(
        private readonly TreeGraphService $graphService
    ) {}

    private function resolveTree(string $token): FamilyTree
    {
        $tree = FamilyTree::findByShareToken($token);
        abort_if(! $tree, 404, 'This share link is invalid or has been revoked.');

        return $tree;
    }

    private function withPrivacyHeaders(HttpResponse $response): HttpResponse
    {
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        $response->headers->set('Referrer-Policy', 'no-referrer');
        $response->headers->set('Cache-Control', 'no-store, private');

        return $response;
    }

    /**
     * @return array<string, mixed>
     */
    private function guestWorkspaceProps(Request $request, FamilyTree $tree, string $token): array
    {
        return [
            'tree' => [
                'id' => $tree->id,
                'name' => $tree->name,
                'description' => $tree->description,
                'slug' => $tree->slug,
                'root_person_id' => $tree->root_person_id,
                'visibility' => $tree->visibility,
                'has_share_link' => true,
                'role' => 'guest',
                'can_edit' => false,
                'is_owner' => false,
            ],
            'accessibleTrees' => [],
            'guestMode' => true,
            'shareToken' => $token,
            'initialPersonId' => $request->query('person') ? (int) $request->query('person') : null,
        ];
    }

    public function tree(Request $request, string $token): HttpResponse
    {
        $tree = $this->resolveTree($token);

        $people = $tree->people()
            ->orderBy('generation')
            ->orderBy('birth_date')
            ->orderBy('id')
            ->get()
            ->map(fn (Person $p) => $p->toGraphNode($tree->id, true))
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
                'marriage_date' => null,
                'marriage_date_approx' => null,
                'marriage_place' => null,
                'end_date' => null,
                'end_date_approx' => null,
            ])
            ->values()
            ->all();

        return $this->withPrivacyHeaders(
            Inertia::render('Tree/CanvasView', [
                ...$this->guestWorkspaceProps($request, $tree, $token),
                'people' => $people,
                'relationships' => $relationships,
            ])->toResponse($request)
        );
    }

    public function gallery(Request $request, string $token): HttpResponse
    {
        $tree = $this->resolveTree($token);

        // Private media is excluded from guest responses
        return $this->withPrivacyHeaders(
            Inertia::render('Tree/GalleryView', [
                ...$this->guestWorkspaceProps($request, $tree, $token),
                'mediaItems' => [],
                'peopleOptions' => [],
                'albums' => [],
            ])->toResponse($request)
        );
    }

    public function map(Request $request, string $token): HttpResponse
    {
        $tree = $this->resolveTree($token);

        return $this->withPrivacyHeaders(
            Inertia::render('Tree/MapView', [
                ...$this->guestWorkspaceProps($request, $tree, $token),
                'mapData' => $this->graphService->buildMapPayload($tree, true),
                'generations' => $tree->people()->distinct()->orderBy('generation')->pluck('generation')->values()->all(),
            ])->toResponse($request)
        );
    }

    public function timeline(Request $request, string $token): HttpResponse
    {
        $tree = $this->resolveTree($token);

        return $this->withPrivacyHeaders(
            Inertia::render('Tree/TimelineView', [
                ...$this->guestWorkspaceProps($request, $tree, $token),
                'timeline' => $this->graphService->buildTimelineEntries($tree, true),
                'generations' => $tree->people()->distinct()->orderBy('generation')->pluck('generation')->values()->all(),
            ])->toResponse($request)
        );
    }

    public function directory(Request $request, string $token): HttpResponse
    {
        $tree = $this->resolveTree($token);
        $peopleCollection = $tree->people()->orderBy('last_name')->orderBy('first_name')->get();

        return $this->withPrivacyHeaders(
            Inertia::render('Tree/DirectoryView', [
                ...$this->guestWorkspaceProps($request, $tree, $token),
                'people' => $peopleCollection->map(fn (Person $p) => $p->toGraphNode($tree->id, true))->values()->all(),
                'stats' => $this->graphService->buildDirectoryStats($peopleCollection, true),
            ])->toResponse($request)
        );
    }

    public function showPerson(Request $request, string $token, Person $person): HttpResponse
    {
        $tree = $this->resolveTree($token);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        return $this->withPrivacyHeaders(
            response()->json($this->graphService->getPersonProfilePayload($tree, $person, true))
        );
    }

    public function search(Request $request, string $token): HttpResponse
    {
        $tree = $this->resolveTree($token);
        $q = trim((string) $request->query('q', ''));
        if ($q === '') {
            return $this->withPrivacyHeaders(response()->json(['people' => [], 'stories' => [], 'media' => []]));
        }

        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $q).'%';

        // Exclude masked living people from guest search results
        $people = $tree->people()
            ->where(function ($query) use ($like) {
                $query->where('first_name', 'like', $like)
                    ->orWhere('middle_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('maiden_name', 'like', $like)
                    ->orWhere('preferred_name', 'like', $like);
            })
            ->limit(15)
            ->get()
            ->filter(fn (Person $p) => ! $p->isMaskedForGuest())
            ->take(10)
            ->map(fn (Person $p) => [
                'id' => $p->id,
                'full_name' => $p->fullName(),
                'maiden_name' => $p->maiden_name,
                'preferred_name' => $p->preferred_name,
                'lifespan' => $p->lifespanLabel(),
                'birth_place' => null,
            ])
            ->values()
            ->all();

        return $this->withPrivacyHeaders(
            response()->json([
                'people' => $people,
                'stories' => [],
                'media' => [],
            ])
        );
    }
}
