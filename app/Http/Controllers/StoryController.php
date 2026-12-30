<?php

namespace App\Http\Controllers;

use App\Models\AdminAuditLog;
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

        $story = Story::create([
            'family_tree_id' => $tree->id,
            'person_id' => $person->id,
            'created_by' => $request->user()->id,
            'author_name' => trim((string) (($validated['author_name'] ?? '') ?: $request->user()->name)),
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
        ]);

        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'story.created',
            summary: "Added memory \"{$story->title}\" for {$person->fullName()} in \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'story',
            targetId: $story->id,
            metadata: ['tree_id' => $tree->id, 'person_id' => $person->id],
        );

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

        AdminAuditLog::recordSystem(
            action: 'story.updated',
            summary: "Updated memory \"{$story->title}\" in \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'story',
            targetId: $story->id,
            metadata: ['tree_id' => $tree->id],
        );

        return back()->with('success', 'Memory updated.');
    }

    public function destroy(Request $request, FamilyTree $tree, Story $story): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $story->family_tree_id === (int) $tree->id, 404);

        $storyId = $story->id;
        $storyTitle = $story->title;
        $story->delete();
        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'story.deleted',
            summary: "Deleted memory \"{$storyTitle}\" from \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'story',
            targetId: $storyId,
            metadata: ['tree_id' => $tree->id],
        );

        return back()->with('success', 'Memory deleted.');
    }
}
