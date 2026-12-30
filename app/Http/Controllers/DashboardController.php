<?php

namespace App\Http\Controllers;

use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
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
            'link_obeya_lineage' => ['boolean'],
            'obeya_connection' => ['nullable', Rule::in(['sibling_of_sunday_obeya', 'sibling_of_obeya_abah', 'child_of_sunday_obeya'])],
        ]);

        $user = $request->user();
        $linkObeya = ! empty($validated['link_obeya_lineage']);
        $connection = $validated['obeya_connection'] ?? 'sibling_of_sunday_obeya';

        $tree = DB::transaction(function () use ($validated, $user, $linkObeya, $connection) {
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

            $starterPerson = null;
            if (! empty($validated['start_with_me'])) {
                $starterPerson = Person::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'first_name' => trim((string) $validated['root_first_name']),
                    'last_name' => ! empty($validated['root_last_name']) ? trim((string) $validated['root_last_name']) : null,
                    'is_living' => true,
                    'generation' => 0,
                    'branch' => 'root',
                ]);
            }

            if ($linkObeya) {
                $oklenyi = 'Oklenyi, Okpoga District, Okpokwu LGA, Benue State, Nigeria';
                $lat = 7.0394;
                $lng = 7.8139;

                $ugada = Person::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'first_name' => 'Ugada',
                    'gender' => 'Male',
                    'birth_place' => $oklenyi,
                    'birth_lat' => $lat,
                    'birth_lng' => $lng,
                    'is_living' => false,
                    'occupation' => 'Royal Patriarch',
                    'generation' => 0,
                    'branch' => 'root',
                ]);

                $abahUgada = Person::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'first_name' => 'Abah',
                    'last_name' => 'Ugada',
                    'gender' => 'Male',
                    'birth_place' => $oklenyi,
                    'birth_lat' => $lat,
                    'birth_lng' => $lng,
                    'is_living' => false,
                    'generation' => 1,
                    'branch' => 'root',
                ]);

                Relationship::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'person_id' => $ugada->id,
                    'related_person_id' => $abahUgada->id,
                    'type' => Relationship::TYPE_PARENT_CHILD,
                ]);

                $obeyaAbah = Person::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'first_name' => 'Obeya',
                    'last_name' => 'Abah',
                    'gender' => 'Male',
                    'birth_place' => $oklenyi,
                    'birth_lat' => $lat,
                    'birth_lng' => $lng,
                    'is_living' => false,
                    'generation' => 2,
                    'branch' => 'root',
                ]);

                Relationship::create([
                    'family_tree_id' => $tree->id,
                    'created_by' => $user->id,
                    'person_id' => $abahUgada->id,
                    'related_person_id' => $obeyaAbah->id,
                    'type' => Relationship::TYPE_PARENT_CHILD,
                ]);

                if ($connection === 'sibling_of_sunday_obeya' || $connection === 'child_of_sunday_obeya') {
                    $sundayObeya = Person::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'first_name' => 'Sunday',
                        'last_name' => 'Obeya',
                        'gender' => 'Male',
                        'birth_place' => $oklenyi,
                        'birth_lat' => $lat,
                        'birth_lng' => $lng,
                        'generation' => 3,
                        'branch' => 'root',
                    ]);

                    Relationship::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'person_id' => $obeyaAbah->id,
                        'related_person_id' => $sundayObeya->id,
                        'type' => Relationship::TYPE_PARENT_CHILD,
                    ]);

                    if ($starterPerson) {
                        $parentOfStarter = $connection === 'child_of_sunday_obeya' ? $sundayObeya : $obeyaAbah;
                        Relationship::create([
                            'family_tree_id' => $tree->id,
                            'created_by' => $user->id,
                            'person_id' => $parentOfStarter->id,
                            'related_person_id' => $starterPerson->id,
                            'type' => Relationship::TYPE_PARENT_CHILD,
                        ]);
                    }
                } elseif ($starterPerson) {
                    // Sibling of Obeya Abah -> child of Abah Ugada
                    Relationship::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'person_id' => $abahUgada->id,
                        'related_person_id' => $starterPerson->id,
                        'type' => Relationship::TYPE_PARENT_CHILD,
                    ]);
                }

                $tree->update(['root_person_id' => $ugada->id]);
                app(TreeGraphService::class)->recalculateGenerations($tree);
            } elseif ($starterPerson) {
                $tree->update(['root_person_id' => $starterPerson->id]);
            }

            return $tree;
        });

        AdminAuditLog::recordSystem(
            action: 'tree.created',
            summary: "Created family tree \"{$tree->name}\"",
            actor: $user,
            targetType: 'tree',
            targetId: $tree->id,
        );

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

        AdminAuditLog::recordSystem(
            action: 'tree.deleted',
            summary: "Deleted family tree \"{$treeName}\"",
            actor: $request->user(),
            targetType: 'tree',
            targetId: $treeId,
        );

        return redirect()
            ->route('dashboard')
            ->with('success', "Deleted \"{$treeName}\" and all its records.");
    }
}
