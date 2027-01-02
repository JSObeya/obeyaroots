<?php

namespace App\Http\Controllers;

use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RelationshipController extends Controller
{
    public function __construct(
        private readonly TreeGraphService $graphService
    ) {}

    public function store(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('edit', $tree);

        $validated = $request->validate([
            'person_id' => ['required', 'integer'],
            'related_person_id' => ['required', 'integer', 'different:person_id'],
            'type' => ['required', Rule::in([Relationship::TYPE_PARENT_CHILD, Relationship::TYPE_SPOUSE])],
            'status' => ['nullable', Rule::in(Relationship::SPOUSE_STATUSES)],
            'marriage_date' => ['nullable', 'date'],
            'marriage_date_approx' => ['nullable', 'string', 'max:80'],
            'marriage_place' => ['nullable', 'string', 'max:255'],
            'end_date' => ['nullable', 'date'],
            'end_date_approx' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        // Enforce same-tree IDs
        $count = $tree->people()
            ->whereIn('id', [$validated['person_id'], $validated['related_person_id']])
            ->count();

        if ($count !== 2) {
            return back()->withErrors(['person_id' => 'Both people must belong to this family tree.']);
        }

        $p1 = (int) $validated['person_id'];
        $p2 = (int) $validated['related_person_id'];
        $type = $validated['type'];

        if ($type === Relationship::TYPE_PARENT_CHILD) {
            if ($this->graphService->wouldCreateCycle($tree, $p1, $p2)) {
                return back()->withErrors(['related_person_id' => 'This parent-child link would create an ancestry cycle.']);
            }
        } else {
            // Consistently order spouse pair
            if ($p1 > $p2) {
                [$p1, $p2] = [$p2, $p1];
            }
        }

        $exists = $tree->relationships()
            ->where('person_id', $p1)
            ->where('related_person_id', $p2)
            ->where('type', $type)
            ->exists();

        if ($exists) {
            return back()->withErrors(['related_person_id' => 'This relationship already exists.']);
        }

        $relationship = Relationship::create([
            'family_tree_id' => $tree->id,
            'created_by' => $request->user()->id,
            'person_id' => $p1,
            'related_person_id' => $p2,
            'type' => $type,
            'status' => $type === Relationship::TYPE_SPOUSE ? ($validated['status'] ?? Relationship::STATUS_MARRIED) : null,
            'marriage_date' => $type === Relationship::TYPE_SPOUSE ? ($validated['marriage_date'] ?? null) : null,
            'marriage_date_approx' => $type === Relationship::TYPE_SPOUSE ? ($validated['marriage_date_approx'] ?? null) : null,
            'marriage_place' => $type === Relationship::TYPE_SPOUSE ? ($validated['marriage_place'] ?? null) : null,
            'end_date' => $type === Relationship::TYPE_SPOUSE ? ($validated['end_date'] ?? null) : null,
            'end_date_approx' => $type === Relationship::TYPE_SPOUSE ? ($validated['end_date_approx'] ?? null) : null,
            'notes' => $validated['notes'] ?? null,
        ]);

        $this->graphService->recalculateGenerations($tree);
        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'relationship.created',
            summary: "Added {$type} relationship in \"{$tree->name}\" (#{$p1} ↔ #{$p2})",
            actor: $request->user(),
            targetType: 'relationship',
            targetId: $relationship->id,
            metadata: ['tree_id' => $tree->id, 'type' => $type],
        );

        return back()->with('success', 'Relationship added.');
    }

    public function update(Request $request, FamilyTree $tree, Relationship $relationship): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $relationship->family_tree_id === (int) $tree->id, 404);

        $validated = $request->validate([
            'status' => ['nullable', Rule::in(Relationship::SPOUSE_STATUSES)],
            'marriage_date' => ['nullable', 'date'],
            'marriage_date_approx' => ['nullable', 'string', 'max:80'],
            'marriage_place' => ['nullable', 'string', 'max:255'],
            'end_date' => ['nullable', 'date'],
            'end_date_approx' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $relationship->update($validated);
        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'relationship.updated',
            summary: "Updated relationship #{$relationship->id} in \"{$tree->name}\"".(! empty($validated['status']) ? " ({$validated['status']})" : ''),
            actor: $request->user(),
            targetType: 'relationship',
            targetId: $relationship->id,
            metadata: ['tree_id' => $tree->id, 'status' => $relationship->status],
        );

        return back()->with('success', 'Relationship details updated.');
    }

    public function destroy(Request $request, FamilyTree $tree, Relationship $relationship): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $relationship->family_tree_id === (int) $tree->id, 404);

        $relId = $relationship->id;
        $relType = $relationship->type;
        $relationship->delete();
        $this->graphService->recalculateGenerations($tree);
        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'relationship.deleted',
            summary: "Removed {$relType} relationship #{$relId} from \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'relationship',
            targetId: $relId,
            metadata: ['tree_id' => $tree->id],
        );

        return back()->with('success', 'Relationship removed. Both people remain in the tree.');
    }
}
