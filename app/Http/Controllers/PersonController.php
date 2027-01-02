<?php

namespace App\Http\Controllers;

use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\MediaStorageService;
use App\Services\TreeGraphService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PersonController extends Controller
{
    public function __construct(
        private readonly TreeGraphService $graphService,
        private readonly MediaStorageService $mediaStorage
    ) {}

    public function show(Request $request, FamilyTree $tree, Person $person): JsonResponse
    {
        $this->authorize('view', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        return response()->json(
            $this->graphService->getPersonProfilePayload($tree, $person, false)
        );
    }

    public function checkDuplicates(Request $request, FamilyTree $tree): JsonResponse
    {
        $this->authorize('edit', $tree);

        $firstName = (string) $request->query('first_name', '');
        $lastName = $request->query('last_name') ? (string) $request->query('last_name') : null;
        $birthYear = $request->query('birth_year') ? (int) $request->query('birth_year') : null;
        $excludeId = $request->query('exclude_id') ? (int) $request->query('exclude_id') : null;

        return response()->json([
            'matches' => $this->graphService->findPossibleDuplicates($tree, $firstName, $lastName, $birthYear, $excludeId),
        ]);
    }

    public function store(Request $request, FamilyTree $tree): RedirectResponse|JsonResponse
    {
        $this->authorize('edit', $tree);

        $validated = $this->validatePerson($request);

        // Optional immediate link to an anchor person (parent, spouse, or child)
        $linkData = $request->validate([
            'relation_to_person_id' => ['nullable', 'integer'],
            'relation_role' => ['nullable', Rule::in(['parent', 'child', 'spouse'])],
            'marriage_status' => ['nullable', Rule::in(Relationship::SPOUSE_STATUSES)],
            'marriage_date' => ['nullable', 'date'],
            'marriage_date_approx' => ['nullable', 'string', 'max:80'],
            'marriage_place' => ['nullable', 'string', 'max:255'],
            'marriage_end_date' => ['nullable', 'date'],
            'marriage_end_date_approx' => ['nullable', 'string', 'max:80'],
        ]);

        $anchor = null;
        if (! empty($linkData['relation_to_person_id']) && ! empty($linkData['relation_role'])) {
            $anchor = $tree->people()->where('id', $linkData['relation_to_person_id'])->first();
            if (! $anchor) {
                return back()->withErrors(['relation_to_person_id' => 'Referenced relative does not belong to this tree.']);
            }
        }

        $person = DB::transaction(function () use ($tree, $request, $validated, $anchor, $linkData) {
            $person = Person::create([
                ...$validated,
                'family_tree_id' => $tree->id,
                'created_by' => $request->user()->id,
                'branch' => $validated['branch'] ?? ($tree->root_person_id ? 'other' : 'root'),
                'generation' => 0,
            ]);

            if (! $tree->root_person_id) {
                $tree->update(['root_person_id' => $person->id]);
            }

            if ($anchor) {
                $role = $linkData['relation_role'];
                if ($role === 'parent') {
                    // New person is parent of anchor
                    Relationship::firstOrCreate([
                        'family_tree_id' => $tree->id,
                        'person_id' => $person->id,
                        'related_person_id' => $anchor->id,
                        'type' => Relationship::TYPE_PARENT_CHILD,
                    ], ['created_by' => $request->user()->id]);
                } elseif ($role === 'child') {
                    // Anchor is parent of new person
                    Relationship::firstOrCreate([
                        'family_tree_id' => $tree->id,
                        'person_id' => $anchor->id,
                        'related_person_id' => $person->id,
                        'type' => Relationship::TYPE_PARENT_CHILD,
                    ], ['created_by' => $request->user()->id]);
                } elseif ($role === 'spouse') {
                    $p1 = min($anchor->id, $person->id);
                    $p2 = max($anchor->id, $person->id);
                    Relationship::firstOrCreate([
                        'family_tree_id' => $tree->id,
                        'person_id' => $p1,
                        'related_person_id' => $p2,
                        'type' => Relationship::TYPE_SPOUSE,
                    ], [
                        'created_by' => $request->user()->id,
                        'status' => $linkData['marriage_status'] ?? Relationship::STATUS_MARRIED,
                        'marriage_date' => $linkData['marriage_date'] ?? null,
                        'marriage_date_approx' => $linkData['marriage_date_approx'] ?? null,
                        'marriage_place' => $linkData['marriage_place'] ?? null,
                        'end_date' => $linkData['marriage_end_date'] ?? null,
                        'end_date_approx' => $linkData['marriage_end_date_approx'] ?? null,
                    ]);
                }
            }

            $this->graphService->recalculateGenerations($tree);
            $tree->touch();

            return $person;
        });

        AdminAuditLog::recordSystem(
            action: 'person.created',
            summary: "Added person {$person->fullName()} to \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'person',
            targetId: $person->id,
            metadata: ['tree_id' => $tree->id],
        );

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['person' => $person->toGraphNode($tree->id)], 201);
        }

        return back()
            ->with('success', "Added {$person->fullName()}.")
            ->with('created_person_id', $person->id);
    }

    public function update(Request $request, FamilyTree $tree, Person $person): RedirectResponse|JsonResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        $validated = $this->validatePerson($request);
        $person->update($validated);
        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'person.updated',
            summary: "Updated person {$person->fullName()} in \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'person',
            targetId: $person->id,
            metadata: ['tree_id' => $tree->id],
        );

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['person' => $person->fresh()->toGraphNode($tree->id)]);
        }

        return back()->with('success', "Saved changes for {$person->fullName()}.");
    }

    public function destroy(Request $request, FamilyTree $tree, Person $person): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        $validated = $request->validate([
            'new_root_person_id' => ['nullable', 'integer'],
        ]);

        $newRootId = $validated['new_root_person_id'] ?? null;
        if ($newRootId !== null) {
            $validNewRoot = $tree->people()
                ->where('id', $newRootId)
                ->where('id', '!=', $person->id)
                ->exists();
            if (! $validNewRoot) {
                return back()->withErrors(['new_root_person_id' => 'Selected new root person must be another member of this tree.']);
            }
        }

        $name = $person->fullName();
        $portraitPath = $person->portrait_path;
        $thumbPath = $person->portrait_thumb_path;

        DB::transaction(function () use ($tree, $person, $newRootId) {
            if ((int) $tree->root_person_id === (int) $person->id) {
                $fallbackRoot = $newRootId ?? $tree->people()->where('id', '!=', $person->id)->value('id');
                $tree->update(['root_person_id' => $fallbackRoot]);
            }

            $person->delete();
            $this->graphService->recalculateGenerations($tree);
            $tree->touch();
        });

        $this->mediaStorage->deleteFileIfExists($portraitPath);
        $this->mediaStorage->deleteFileIfExists($thumbPath);

        AdminAuditLog::recordSystem(
            action: 'person.deleted',
            summary: "Deleted person {$name} from \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'person',
            targetId: $person->id,
            metadata: ['tree_id' => $tree->id],
        );

        return back()->with('success', "Deleted {$name} from the tree.");
    }

    public function uploadAvatar(Request $request, FamilyTree $tree, Person $person): RedirectResponse|JsonResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        $request->validate([
            'portrait' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $oldFull = $person->portrait_path;
        $oldThumb = $person->portrait_thumb_path;

        $stored = $this->mediaStorage->storePortraitUpload($tree->id, $request->file('portrait'));
        $person->update($stored);
        $tree->touch();

        $this->mediaStorage->deleteFileIfExists($oldFull);
        $this->mediaStorage->deleteFileIfExists($oldThumb);

        AdminAuditLog::recordSystem(
            action: 'person.avatar_updated',
            summary: "Updated portrait for {$person->fullName()} in \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'person',
            targetId: $person->id,
            metadata: ['tree_id' => $tree->id],
        );

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'portrait_url' => route('trees.people.avatar', ['tree' => $tree->id, 'person' => $person->id, 'v' => time()]),
            ]);
        }

        return back()->with('success', 'Portrait updated.');
    }

    public function serveAvatar(Request $request, FamilyTree $tree, Person $person): BinaryFileResponse
    {
        $this->authorize('view', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        $size = $request->query('size', 'thumb');
        $path = $size === 'full' ? ($person->portrait_path ?: $person->portrait_thumb_path) : ($person->portrait_thumb_path ?: $person->portrait_path);

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePerson(Request $request): array
    {
        return $request->validate([
            'first_name' => ['required', 'string', 'max:120'],
            'middle_name' => ['nullable', 'string', 'max:120'],
            'last_name' => ['nullable', 'string', 'max:120'],
            'maiden_name' => ['nullable', 'string', 'max:120'],
            'preferred_name' => ['nullable', 'string', 'max:120'],
            'gender' => ['nullable', 'string', 'max:40'],
            'birth_date' => ['nullable', 'date'],
            'birth_date_approx' => ['nullable', 'string', 'max:80'],
            'birth_place' => ['nullable', 'string', 'max:255'],
            'birth_lat' => ['nullable', 'numeric', 'between:-90,90'],
            'birth_lng' => ['nullable', 'numeric', 'between:-180,180'],
            'death_date' => ['nullable', 'date', 'after_or_equal:birth_date'],
            'death_date_approx' => ['nullable', 'string', 'max:80'],
            'death_place' => ['nullable', 'string', 'max:255'],
            'death_lat' => ['nullable', 'numeric', 'between:-90,90'],
            'death_lng' => ['nullable', 'numeric', 'between:-180,180'],
            'is_living' => ['nullable', 'boolean'],
            'occupation' => ['nullable', 'string', 'max:180'],
            'biography' => ['nullable', 'string', 'max:10000'],
            'branch' => ['nullable', Rule::in(Person::BRANCHES)],
        ]);
    }
}
