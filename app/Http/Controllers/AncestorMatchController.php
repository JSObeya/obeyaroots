<?php

namespace App\Http\Controllers;

use App\Models\AncestorMatch;
use App\Models\FamilyTree;
use App\Services\AncestorMatchingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AncestorMatchController extends Controller
{
    public function __construct(
        private readonly AncestorMatchingService $matchingService
    ) {}

    public function index(Request $request, FamilyTree $tree): Response
    {
        $this->authorize('manageSettings', $tree);

        $user = $request->user();
        $role = $tree->roleForUser($user);

        $treesQuery = $user->isSuperadmin()
            ? FamilyTree::query()
            : $user->trees();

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

        $matches = collect();
        if ($tree->allow_ancestor_matching) {
            $matches = AncestorMatch::query()
                ->with(['personA', 'personB', 'treeA.owner:id,name,email', 'treeB.owner:id,name,email'])
                ->where(function ($q) use ($tree) {
                    $q->where('tree_a_id', $tree->id)
                        ->orWhere('tree_b_id', $tree->id);
                })
                ->whereHas('treeA', fn ($q) => $q->where('allow_ancestor_matching', true))
                ->whereHas('treeB', fn ($q) => $q->where('allow_ancestor_matching', true))
                ->orderByDesc('confidence_score')
                ->latest('updated_at')
                ->get()
                ->map(fn (AncestorMatch $m) => $this->matchingService->formatForTree($m, $tree));
        }

        $eligibleDeceasedCount = $tree->people()->where('is_living', false)->count();

        return Inertia::render('Tree/MatchesView', [
            'tree' => [
                'id' => $tree->id,
                'name' => $tree->name,
                'description' => $tree->description,
                'slug' => $tree->slug,
                'root_person_id' => $tree->root_person_id,
                'visibility' => $tree->visibility,
                'has_share_link' => $tree->visibility === FamilyTree::VISIBILITY_LINK_ONLY && $tree->share_token_hash !== null,
                'allow_ancestor_matching' => (bool) $tree->allow_ancestor_matching,
                'role' => $role,
                'can_edit' => in_array($role, [FamilyTree::ROLE_OWNER, FamilyTree::ROLE_EDITOR], true),
                'is_owner' => $role === FamilyTree::ROLE_OWNER,
            ],
            'accessibleTrees' => $accessibleTrees,
            'guestMode' => false,
            'shareToken' => null,
            'initialPersonId' => null,
            'matches' => $matches->values()->all(),
            'eligibleDeceasedCount' => $eligibleDeceasedCount,
        ]);
    }

    public function toggleOptIn(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('manageSettings', $tree);

        $validated = $request->validate([
            'allow_ancestor_matching' => ['required', 'boolean'],
        ]);

        $enabled = (bool) $validated['allow_ancestor_matching'];
        $tree->update(['allow_ancestor_matching' => $enabled]);

        if ($enabled) {
            $count = $this->matchingService->scanMatchesForTree($tree);

            return back()->with('success', "Opt-in ancestor discovery enabled. Found {$count} potential ".($count === 1 ? 'match' : 'matches').' among deceased ancestors.');
        }

        return back()->with('success', 'Ancestor discovery disabled. Your tree is completely excluded from cross-tree matching.');
    }

    public function scan(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('manageSettings', $tree);

        if (! $tree->allow_ancestor_matching) {
            return back()->withErrors(['matching' => 'Enable opt-in ancestor discovery before scanning for matches.']);
        }

        $count = $this->matchingService->scanMatchesForTree($tree);

        return back()->with('success', "Scan complete. {$count} potential ancestor ".($count === 1 ? 'match' : 'matches').' evaluated.');
    }

    public function approve(Request $request, FamilyTree $tree, AncestorMatch $match): RedirectResponse
    {
        $this->authorize('manageSettings', $tree);
        abort_unless($match->involvesTree($tree->id), 404);
        abort_unless($tree->allow_ancestor_matching, 403);

        $updated = $this->matchingService->approveMatch($match, $tree);

        if ($updated->status === AncestorMatch::STATUS_CONNECTED) {
            return back()->with('success', 'Match mutually approved! You can now view contact details or invite the other tree owner.');
        }

        return back()->with('success', 'Match approved on your side. Waiting for the other tree owner to approve before sharing contact details.');
    }

    public function dismiss(Request $request, FamilyTree $tree, AncestorMatch $match): RedirectResponse
    {
        $this->authorize('manageSettings', $tree);
        abort_unless($match->involvesTree($tree->id), 404);

        $this->matchingService->dismissMatch($match, $tree);

        return back()->with('success', 'Match dismissed.');
    }

    public function inviteConnectedOwner(Request $request, FamilyTree $tree, AncestorMatch $match): RedirectResponse
    {
        $this->authorize('manageCollaborators', $tree);
        abort_unless($match->involvesTree($tree->id), 404);

        if ($match->status !== AncestorMatch::STATUS_CONNECTED) {
            return back()->withErrors(['match' => 'Both tree owners must approve this match before inviting each other.']);
        }

        $validated = $request->validate([
            'role' => ['required', Rule::in([FamilyTree::ROLE_VIEWER, FamilyTree::ROLE_EDITOR])],
        ]);

        $otherTree = (int) $match->tree_a_id === (int) $tree->id ? $match->treeB : $match->treeA;
        $otherOwner = $otherTree?->owner;
        abort_unless($otherOwner, 404);

        $tree->members()->syncWithoutDetaching([
            $otherOwner->id => [
                'role' => $validated['role'],
                'invited_by' => $request->user()->id,
            ],
        ]);
        $tree->members()->updateExistingPivot($otherOwner->id, [
            'role' => $validated['role'],
            'invited_by' => $request->user()->id,
        ]);

        $label = $validated['role'] === FamilyTree::ROLE_EDITOR ? 'Can edit' : 'Can view';

        return back()->with('success', "Invited {$otherOwner->name} ({$label}) to {$tree->name}.");
    }
}
