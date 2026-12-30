<?php

namespace App\Http\Controllers;

use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\MediaItem;
use App\Models\Person;
use App\Services\MediaStorageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MediaController extends Controller
{
    public function __construct(
        private readonly MediaStorageService $mediaStorage
    ) {}

    public function store(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('edit', $tree);

        $validated = $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:10240'],
            'title' => ['required', 'string', 'max:200'],
            'caption' => ['nullable', 'string', 'max:4000'],
            'media_type' => ['required', Rule::in(MediaItem::TYPES)],
            'year' => ['nullable', 'integer', 'between:1000,2100'],
            'location' => ['nullable', 'string', 'max:255'],
            'album' => ['nullable', 'string', 'max:100'],
            'person_ids' => ['nullable', 'array'],
            'person_ids.*' => ['integer'],
        ]);

        // Enforce same-tree person tags
        $personIds = array_values(array_unique(array_map('intval', $validated['person_ids'] ?? [])));
        if (! empty($personIds)) {
            $validCount = $tree->people()->whereIn('id', $personIds)->count();
            if ($validCount !== count($personIds)) {
                return back()->withErrors(['person_ids' => 'One or more tagged people do not belong to this tree.']);
            }
        }

        $stored = $this->mediaStorage->storeMediaUpload($tree->id, $request->file('file'));

        $media = MediaItem::create([
            'family_tree_id' => $tree->id,
            'created_by' => $request->user()->id,
            'title' => trim($validated['title']),
            'caption' => ! empty($validated['caption']) ? trim($validated['caption']) : null,
            'media_type' => $validated['media_type'],
            'year' => $validated['year'] ?? null,
            'location' => ! empty($validated['location']) ? trim($validated['location']) : null,
            'album' => trim((string) (($validated['album'] ?? '') ?: 'General')),
            ...$stored,
        ]);

        if (! empty($personIds)) {
            $media->people()->sync($personIds);
        }

        $tree->touch();

        AdminAuditLog::recordSystem(
            action: 'media.uploaded',
            summary: "Uploaded media \"{$media->title}\" to \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'media',
            targetId: $media->id,
            metadata: ['tree_id' => $tree->id, 'media_type' => $media->media_type],
        );

        return back()->with('success', "Uploaded \"{$media->title}\".");
    }

    public function update(Request $request, FamilyTree $tree, MediaItem $media): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $media->family_tree_id === (int) $tree->id, 404);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'caption' => ['nullable', 'string', 'max:4000'],
            'media_type' => ['required', Rule::in(MediaItem::TYPES)],
            'year' => ['nullable', 'integer', 'between:1000,2100'],
            'location' => ['nullable', 'string', 'max:255'],
            'album' => ['nullable', 'string', 'max:100'],
            'person_ids' => ['nullable', 'array'],
            'person_ids.*' => ['integer'],
        ]);

        $personIds = array_values(array_unique(array_map('intval', $validated['person_ids'] ?? [])));
        if (! empty($personIds)) {
            $validCount = $tree->people()->whereIn('id', $personIds)->count();
            if ($validCount !== count($personIds)) {
                return back()->withErrors(['person_ids' => 'One or more tagged people do not belong to this tree.']);
            }
        }

        $media->update([
            'title' => trim($validated['title']),
            'caption' => ! empty($validated['caption']) ? trim($validated['caption']) : null,
            'media_type' => $validated['media_type'],
            'year' => $validated['year'] ?? null,
            'location' => ! empty($validated['location']) ? trim($validated['location']) : null,
            'album' => trim((string) (($validated['album'] ?? '') ?: 'General')),
        ]);

        $media->people()->sync($personIds);
        $tree->touch();

        return back()->with('success', 'Media details updated.');
    }

    public function detachPerson(Request $request, FamilyTree $tree, MediaItem $media, Person $person): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $media->family_tree_id === (int) $tree->id, 404);
        abort_unless((int) $person->family_tree_id === (int) $tree->id, 404);

        // Removes only this person's tag while preserving the original file and other tags
        $media->people()->detach($person->id);
        $tree->touch();

        return back()->with('success', "Removed {$person->fullName()} from \"{$media->title}\".");
    }

    public function destroy(Request $request, FamilyTree $tree, MediaItem $media): RedirectResponse
    {
        $this->authorize('edit', $tree);
        abort_unless((int) $media->family_tree_id === (int) $tree->id, 404);

        $filePath = $media->file_path;
        $thumbPath = $media->thumbnail_path;
        $title = $media->title;
        $mediaId = $media->id;

        $media->delete();
        $tree->touch();

        $this->mediaStorage->deleteFileIfExists($filePath);
        $this->mediaStorage->deleteFileIfExists($thumbPath);

        AdminAuditLog::recordSystem(
            action: 'media.deleted',
            summary: "Deleted media \"{$title}\" from \"{$tree->name}\"",
            actor: $request->user(),
            targetType: 'media',
            targetId: $mediaId,
            metadata: ['tree_id' => $tree->id],
        );

        return back()->with('success', "Deleted \"{$title}\".");
    }

    public function serveFile(Request $request, FamilyTree $tree, MediaItem $media): BinaryFileResponse
    {
        $this->authorize('view', $tree);
        abort_unless((int) $media->family_tree_id === (int) $tree->id, 404);
        abort_unless(Storage::disk('local')->exists($media->file_path), 404);

        $headers = [
            'Content-Type' => $media->mime_type,
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($request->boolean('download')) {
            return response()->download(Storage::disk('local')->path($media->file_path), $media->original_filename, $headers);
        }

        return response()->file(Storage::disk('local')->path($media->file_path), $headers);
    }

    public function serveThumbnail(Request $request, FamilyTree $tree, MediaItem $media): BinaryFileResponse
    {
        $this->authorize('view', $tree);
        abort_unless((int) $media->family_tree_id === (int) $tree->id, 404);

        $path = $media->thumbnail_path ?: $media->file_path;
        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
