<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Services\TreeBackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BackupController extends Controller
{
    public function __construct(
        private readonly TreeBackupService $backupService
    ) {}

    public function exportJson(Request $request, FamilyTree $tree): StreamedResponse
    {
        $this->authorize('export', $tree);

        $payload = $this->backupService->buildExportPayload($tree);
        $filename = Str::slug($tree->name).'-lineage-backup-'.now()->format('Y-m-d').'.json';

        return response()->streamDownload(function () use ($payload) {
            echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        }, $filename, [
            'Content-Type' => 'application/json',
            'Cache-Control' => 'no-store',
        ]);
    }

    public function exportArchive(Request $request, FamilyTree $tree): BinaryFileResponse
    {
        $this->authorize('export', $tree);

        $zipPath = $this->backupService->createFullArchive($tree);
        $filename = Str::slug($tree->name).'-lineage-full-archive-'.now()->format('Y-m-d').'.zip';

        return response()
            ->download($zipPath, $filename, [
                'Content-Type' => 'application/zip',
                'Cache-Control' => 'no-store',
            ])
            ->deleteFileAfterSend(true);
    }

    public function previewImport(Request $request): JsonResponse
    {
        $request->validate([
            'backup_file' => ['required', 'file', 'max:51200'],
        ]);

        $preview = $this->backupService->previewImport($request->file('backup_file'));

        return response()->json($preview, $preview['valid'] ? 200 : 422);
    }

    public function restoreImport(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'backup_file' => ['required', 'file', 'max:51200'],
            'tree_name' => ['nullable', 'string', 'max:160'],
        ]);

        try {
            $result = $this->backupService->restoreIntoNewTree(
                $request->user(),
                $request->file('backup_file'),
                $validated['tree_name'] ?? null
            );
        } catch (\InvalidArgumentException $e) {
            return back()->withErrors(['backup_file' => $e->getMessage()]);
        }

        $missingNote = ! empty($result['missing_files'])
            ? ' ('.count($result['missing_files']).' missing media files reported.)'
            : '';

        return redirect()
            ->route('trees.tree', ['tree' => $result['tree']->id])
            ->with('success', "Restored \"{$result['tree']->name}\" with {$result['counts']['people']} people.{$missingNote}");
    }
}
