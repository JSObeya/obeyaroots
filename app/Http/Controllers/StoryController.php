<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Story;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class StoryController extends Controller
{
    public function store(Request $request, FamilyTree $tree, Person $person): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'author_name' => ['nullable', 'string', 'max:160'],
            'content' => ['required', 'string', 'max:20000'],
        ]);

        Story::create([
            'family_tree_id' => $tree->id,
            'person_id' => $person->id,
            'created_by' => $request->user()->id,
            'author_name' => trim((string) (($validated['author_name'] ?? '') ?: $request->user()->name)),
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
        ]);

        $tree->touch();

        return back()->with('success', 'Memory saved.');
    }

    public function update(Request $request, FamilyTree $tree, Story $story): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $story->family_tree_id === (int) $tree->id, 404);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'author_name' => ['required', 'string', 'max:160'],
            'content' => ['required', 'string', 'max:20000'],
        ]);

        $story->update($validated);
        $tree->touch();

        return back()->with('success', 'Memory updated.');
    }

    public function destroy(Request $request, FamilyTree $tree, Story $story): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $story->family_tree_id === (int) $tree->id, 404);

        $story->delete();
        $tree->touch();

        return back()->with('success', 'Memory deleted.');
    }
}
