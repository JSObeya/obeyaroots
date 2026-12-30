<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\Person;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LifeEventController extends Controller
{
    public function store(Request $request, FamilyTree $tree, Person $person): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        $validated = $this->validateEvent($request);

        LifeEvent::create([
            ...$validated,
            'family_tree_id' => $tree->id,
            'person_id' => $person->id,
            'created_by' => $request->user()->id,
        ]);

        $tree->touch();

        return back()->with('success', 'Life event added.');
    }

    public function update(Request $request, FamilyTree $tree, LifeEvent $event): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $event->family_tree_id === (int) $tree->id, 404);

        $validated = $this->validateEvent($request);
        $event->update($validated);
        $tree->touch();

        return back()->with('success', 'Life event updated.');
    }

    public function destroy(Request $request, FamilyTree $tree, LifeEvent $event): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $event->family_tree_id === (int) $tree->id, 404);

        $event->delete();
        $tree->touch();

        return back()->with('success', 'Life event deleted.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateEvent(Request $request): array
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'event_type' => ['required', Rule::in(LifeEvent::TYPES)],
            'event_date' => ['nullable', 'date'],
            'event_year' => ['nullable', 'integer', 'between:1000,2100'],
            'date_approx' => ['nullable', 'string', 'max:80'],
            'location' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'description' => ['nullable', 'string', 'max:4000'],
        ]);

        // Ensure date consistency if both event_date and event_year are provided
        if (! empty($validated['event_date']) && empty($validated['event_year'])) {
            $validated['event_year'] = (int) date('Y', strtotime($validated['event_date']));
        }

        return $validated;
    }
}
