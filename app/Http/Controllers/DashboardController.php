<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Models\Person;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $owned = $user->ownedTrees()
            ->withCount(['people', 'mediaItems'])
            ->latest('updated_at')
            ->get()
            ->map(fn (FamilyTree $tree) => [
                'id' => $tree->id,
                'name' => $tree->name,
                'description' => $tree->description,
                'slug' => $tree->slug,
                'role' => FamilyTree::ROLE_OWNER,
                'visibility' => $tree->visibility,
                'people_count' => $tree->people_count,
                'media_count' => $tree->media_items_count,
                'updated_at' => $tree->updated_at?->toIso8601String(),
            ]);

        $sharedQuery = $user->isSuperadmin()
            ? FamilyTree::query()->where('owner_id', '!=', $user->id)
            : FamilyTree::query()
                ->where('owner_id', '!=', $user->id)
                ->where(function ($q) use ($user) {
                    $q->where('allow_registered_view', true)
                        ->orWhereHas('members', fn ($mq) => $mq->where('users.id', $user->id));
                });

        $shared = $sharedQuery
            ->with('owner:id,name')
            ->withCount(['people', 'mediaItems'])
            ->latest('family_trees.updated_at')
            ->get()
            ->map(fn (FamilyTree $tree) => [
                'id' => $tree->id,
                'name' => $tree->name,
                'description' => $tree->description,
                'slug' => $tree->slug,
                'role' => $tree->roleForUser($user),
                'owner_name' => $tree->owner?->name,
                'visibility' => $tree->visibility,
                'people_count' => $tree->people_count,
                'media_count' => $tree->media_items_count,
                'updated_at' => $tree->updated_at?->toIso8601String(),
            ]);

        return Inertia::render('Dashboard', [
            'ownedTrees' => $owned,
            'sharedTrees' => $shared,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1000'],
            'start_with_me' => ['boolean'],
            'root_first_name' => ['required_if:start_with_me,true', 'nullable', 'string', 'max:120'],
            'root_last_name' => ['nullable', 'string', 'max:120'],
        ]);

        $user = $request->user();

        $tree = DB::transaction(function () use ($validated, $user) {
            $tree = FamilyTree::create([
                'owner_id' => $user->id,
                'name' => trim($validated['name']),
                'description' => ! empty($validated['description']) ? trim($validated['description']) : null,
                'slug' => FamilyTree::generateUniqueSlug($validated['name']),
                'visibility' => FamilyTree::VISIBILITY_PRIVATE,
            ]);

            $tree->members()->attach($user->id, [
                'role' => FamilyTree::ROLE_OWNER,
                'invited_by' => $user->id,
            ]);

            if (! empty($validated['start_with_me'])) {
                $rootPerson = Person::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'first_name' => trim((string) $validated['root_first_name']),
                    'last_name' => ! empty($validated['root_last_name']) ? trim((string) $validated['root_last_name']) : null,
                    'is_living' => true,
                    'generation' => 0,
                    'branch' => 'root',
                ]);

                $tree->update(['root_person_id' => $rootPerson->id]);
            }

            return $tree;
        });

        return redirect()
            ->route('trees.tree', ['tree' => $tree->id])
            ->with('success', "Created \"{$tree->name}\".");
    }

    public function destroy(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('delete', $tree);

        $validated = $request->validate([
            'confirm_name' => ['required', 'string'],
        ]);

        if (trim($validated['confirm_name']) !== $tree->name) {
            return back()->withErrors([
                'confirm_name' => 'Please type the exact tree name to confirm deletion.',
            ]);
        }

        $treeId = $tree->id;
        $treeName = $tree->name;

        DB::transaction(function () use ($tree) {
            $tree->update(['root_person_id' => null]);
            $tree->delete();
        });

        // Clean up private storage directory for this tree
        Storage::disk('local')->deleteDirectory("lineage/trees/{$treeId}");

        return redirect()
            ->route('dashboard')
            ->with('success', "Deleted \"{$treeName}\" and all its records.");
    }
}
