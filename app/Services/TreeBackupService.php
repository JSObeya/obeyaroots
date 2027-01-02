<?php

namespace App\Services;

use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\Story;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use ZipArchive;

class TreeBackupService
{
    public const SCHEMA_VERSION = '1.0';

    public function __construct(
        private readonly TreeGraphService $graphService
    ) {}

    /**
     * Build a sanitized, versioned JSON export payload (no credentials, tokens, or permissions).
     *
     * @return array<string, mixed>
     */
    public function buildExportPayload(FamilyTree $tree): array
    {
        $people = $tree->people()->orderBy('id')->get();
        $relationships = $tree->relationships()->orderBy('id')->get();
        $events = $tree->lifeEvents()->orderBy('id')->get();
        $stories = $tree->stories()->orderBy('id')->get();
        $mediaItems = $tree->mediaItems()->with('people:id')->orderBy('id')->get();

        return [
            'schema_version' => self::SCHEMA_VERSION,
            'application' => 'Lineage',
            'exported_at' => now()->toIso8601String(),
            'tree' => [
                'name' => $tree->name,
                'description' => $tree->description,
                'root_person_ref' => $tree->root_person_id,
            ],
            'people' => $people->map(fn (Person $p) => [
                'ref_id' => $p->id,
                'first_name' => $p->first_name,
                'middle_name' => $p->middle_name,
                'last_name' => $p->last_name,
                'maiden_name' => $p->maiden_name,
                'preferred_name' => $p->preferred_name,
                'gender' => $p->gender,
                'birth_date' => $p->birth_date?->format('Y-m-d'),
                'birth_date_approx' => $p->birth_date_approx,
                'birth_place' => $p->birth_place,
                'birth_lat' => $p->birth_lat,
                'birth_lng' => $p->birth_lng,
                'death_date' => $p->death_date?->format('Y-m-d'),
                'death_date_approx' => $p->death_date_approx,
                'death_place' => $p->death_place,
                'death_lat' => $p->death_lat,
                'death_lng' => $p->death_lng,
                'is_living' => $p->is_living,
                'occupation' => $p->occupation,
                'biography' => $p->biography,
                'generation' => $p->generation,
                'branch' => $p->branch,
                'portrait_archive_path' => $p->portrait_path ? "portraits/{$p->id}_portrait.jpg" : null,
            ])->values()->all(),
            'relationships' => $relationships->map(fn (Relationship $r) => [
                'person_ref' => $r->person_id,
                'related_person_ref' => $r->related_person_id,
                'type' => $r->type,
                'status' => $r->status,
                'marriage_date' => $r->marriage_date?->format('Y-m-d'),
                'marriage_date_approx' => $r->marriage_date_approx,
                'marriage_place' => $r->marriage_place,
                'end_date' => $r->end_date?->format('Y-m-d'),
                'end_date_approx' => $r->end_date_approx,
                'notes' => $r->notes,
            ])->values()->all(),
            'life_events' => $events->map(fn (LifeEvent $e) => [
                'person_ref' => $e->person_id,
                'title' => $e->title,
                'event_type' => $e->event_type,
                'event_date' => $e->event_date?->format('Y-m-d'),
                'event_year' => $e->event_year,
                'date_approx' => $e->date_approx,
                'location' => $e->location,
                'latitude' => $e->latitude,
                'longitude' => $e->longitude,
                'description' => $e->description,
            ])->values()->all(),
            'stories' => $stories->map(fn (Story $s) => [
                'person_ref' => $s->person_id,
                'author_name' => $s->author_name,
                'title' => $s->title,
                'content' => $s->content,
            ])->values()->all(),
            'media_items' => $mediaItems->map(fn (MediaItem $m) => [
                'ref_id' => $m->id,
                'title' => $m->title,
                'caption' => $m->caption,
                'mime_type' => $m->mime_type,
                'file_size' => $m->file_size,
                'original_filename' => $m->original_filename,
                'media_type' => $m->media_type,
                'year' => $m->year,
                'location' => $m->location,
                'album' => $m->album,
                'archive_path' => "media/{$m->id}_".preg_replace('/[^A-Za-z0-9._-]/', '_', $m->original_filename),
                'tagged_person_refs' => $m->people->pluck('id')->values()->all(),
            ])->values()->all(),
        ];
    }

    /**
     * Create a temporary ZIP archive containing manifest.json, lineage.json, and all media/portrait binaries.
     */
    public function createFullArchive(FamilyTree $tree): string
    {
        $payload = $this->buildExportPayload($tree);
        $tempDir = storage_path('app/private/lineage/tmp');
        if (! is_dir($tempDir)) {
            mkdir($tempDir, 0755, true);
        }

        $zipPath = $tempDir.'/backup_'.Str::uuid().'.zip';
        $zip = new ZipArchive();
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException('Could not create backup archive.');
        }

        $includedFiles = [];
        $missingFiles = [];

        // Add portraits
        foreach ($tree->people()->whereNotNull('portrait_path')->get() as $person) {
            $archivePath = "portraits/{$person->id}_portrait.jpg";
            if (Storage::disk('local')->exists($person->portrait_path)) {
                $zip->addFile(Storage::disk('local')->path($person->portrait_path), $archivePath);
                $includedFiles[] = $archivePath;
            } else {
                $missingFiles[] = $archivePath;
            }
        }

        // Add media binaries
        foreach ($tree->mediaItems()->get() as $media) {
            $archivePath = "media/{$media->id}_".preg_replace('/[^A-Za-z0-9._-]/', '_', $media->original_filename);
            if (Storage::disk('local')->exists($media->file_path)) {
                $zip->addFile(Storage::disk('local')->path($media->file_path), $archivePath);
                $includedFiles[] = $archivePath;
            } else {
                $missingFiles[] = $archivePath;
            }
        }

        $manifest = [
            'schema_version' => self::SCHEMA_VERSION,
            'format' => 'lineage-full-archive',
            'exported_at' => $payload['exported_at'],
            'tree_name' => $tree->name,
            'counts' => [
                'people' => count($payload['people']),
                'relationships' => count($payload['relationships']),
                'life_events' => count($payload['life_events']),
                'stories' => count($payload['stories']),
                'media_items' => count($payload['media_items']),
            ],
            'files' => $includedFiles,
            'missing_files' => $missingFiles,
        ];

        $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        $zip->addFromString('lineage.json', json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        $zip->close();

        return $zipPath;
    }

    /**
     * Validate an uploaded JSON or ZIP backup file and return preview counts and errors.
     *
     * @return array<string, mixed>
     */
    public function previewImport(UploadedFile $file): array
    {
        $parsed = $this->parseUpload($file);

        return [
            'valid' => empty($parsed['errors']),
            'format' => $parsed['format'],
            'tree_name' => $parsed['payload']['tree']['name'] ?? null,
            'counts' => $parsed['counts'],
            'missing_files' => $parsed['missing_files'],
            'errors' => $parsed['errors'],
        ];
    }

    /**
     * Restore a validated JSON or ZIP backup into a brand-new private tree with remapped IDs.
     *
     * @return array{tree: FamilyTree, counts: array<string, int>, missing_files: array<int, string>}
     */
    public function restoreIntoNewTree(User $user, UploadedFile $file, ?string $customName = null): array
    {
        $parsed = $this->parseUpload($file);
        if (! empty($parsed['errors'])) {
            throw new \InvalidArgumentException(implode(' ', $parsed['errors']));
        }

        $payload = $parsed['payload'];
        $zip = null;
        if ($parsed['format'] === 'zip') {
            $zip = new ZipArchive();
            if ($zip->open($file->getRealPath()) !== true) {
                throw new \InvalidArgumentException('Could not open ZIP archive.');
            }
        }

        $createdFiles = [];
        $missingFiles = $parsed['missing_files'];

        try {
            $tree = DB::transaction(function () use ($user, $payload, $customName, $zip, &$createdFiles, &$missingFiles) {
                $name = trim((string) ($customName ?: ($payload['tree']['name'] ?? 'Restored Family Tree')));
                if ($name === '') {
                    $name = 'Restored Family Tree';
                }

                $tree = FamilyTree::create([
                    'owner_id' => $user->id,
                    'name' => $name,
                    'description' => $payload['tree']['description'] ?? null,
                    'slug' => FamilyTree::generateUniqueSlug($name),
                    'visibility' => FamilyTree::VISIBILITY_PRIVATE,
                    'share_token_hash' => null,
                ]);

                $tree->members()->attach($user->id, [
                    'role' => FamilyTree::ROLE_OWNER,
                    'invited_by' => $user->id,
                ]);

                $personIdMap = [];

                foreach ($payload['people'] as $pData) {
                    $portraitPath = null;
                    $portraitThumbPath = null;

                    if ($zip && ! empty($pData['portrait_archive_path'])) {
                        $arcPath = $pData['portrait_archive_path'];
                        $content = $this->safeZipGet($zip, $arcPath);
                        if ($content !== null) {
                            $dir = "lineage/trees/{$tree->id}/portraits";
                            Storage::disk('local')->makeDirectory($dir);
                            $uuid = (string) Str::uuid();
                            $portraitPath = "{$dir}/{$uuid}.jpg";
                            $portraitThumbPath = "{$dir}/{$uuid}_thumb.jpg";
                            Storage::disk('local')->put($portraitPath, $content);
                            Storage::disk('local')->put($portraitThumbPath, $content);
                            $createdFiles[] = $portraitPath;
                            $createdFiles[] = $portraitThumbPath;
                        } else {
                            $missingFiles[] = $arcPath;
                        }
                    }

                    $person = Person::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'first_name' => $pData['first_name'],
                        'middle_name' => $pData['middle_name'] ?? null,
                        'last_name' => $pData['last_name'] ?? null,
                        'maiden_name' => $pData['maiden_name'] ?? null,
                        'preferred_name' => $pData['preferred_name'] ?? null,
                        'gender' => $pData['gender'] ?? null,
                        'birth_date' => $pData['birth_date'] ?? null,
                        'birth_date_approx' => $pData['birth_date_approx'] ?? null,
                        'birth_place' => $pData['birth_place'] ?? null,
                        'birth_lat' => $pData['birth_lat'] ?? null,
                        'birth_lng' => $pData['birth_lng'] ?? null,
                        'death_date' => $pData['death_date'] ?? null,
                        'death_date_approx' => $pData['death_date_approx'] ?? null,
                        'death_place' => $pData['death_place'] ?? null,
                        'death_lat' => $pData['death_lat'] ?? null,
                        'death_lng' => $pData['death_lng'] ?? null,
                        'is_living' => $pData['is_living'] ?? null,
                        'occupation' => $pData['occupation'] ?? null,
                        'biography' => $pData['biography'] ?? null,
                        'portrait_path' => $portraitPath,
                        'portrait_thumb_path' => $portraitThumbPath,
                        'generation' => (int) ($pData['generation'] ?? 0),
                        'branch' => in_array($pData['branch'] ?? 'other', Person::BRANCHES, true) ? $pData['branch'] : 'other',
                    ]);

                    $personIdMap[$pData['ref_id']] = $person->id;
                }

                // Assign root person if present
                $rootRef = $payload['tree']['root_person_ref'] ?? null;
                if ($rootRef !== null && isset($personIdMap[$rootRef])) {
                    $tree->update(['root_person_id' => $personIdMap[$rootRef]]);
                }

                // Relationships
                foreach ($payload['relationships'] as $rData) {
                    $p1 = $personIdMap[$rData['person_ref']] ?? null;
                    $p2 = $personIdMap[$rData['related_person_ref']] ?? null;
                    if (! $p1 || ! $p2 || $p1 === $p2) {
                        continue;
                    }

                    $type = $rData['type'];
                    if ($type === Relationship::TYPE_SPOUSE && $p1 > $p2) {
                        [$p1, $p2] = [$p2, $p1];
                    }

                    Relationship::firstOrCreate([
                        'family_tree_id' => $tree->id,
                        'person_id' => $p1,
                        'related_person_id' => $p2,
                        'type' => $type,
                    ], [
                        'created_by' => $user->id,
                        'status' => $rData['status'] ?? ($type === Relationship::TYPE_SPOUSE ? Relationship::STATUS_MARRIED : null),
                        'marriage_date' => $rData['marriage_date'] ?? null,
                        'marriage_date_approx' => $rData['marriage_date_approx'] ?? null,
                        'marriage_place' => $rData['marriage_place'] ?? null,
                        'end_date' => $rData['end_date'] ?? null,
                        'end_date_approx' => $rData['end_date_approx'] ?? null,
                        'notes' => $rData['notes'] ?? null,
                    ]);
                }

                // Life Events
                foreach ($payload['life_events'] as $eData) {
                    $personId = $personIdMap[$eData['person_ref']] ?? null;
                    if (! $personId) {
                        continue;
                    }
                    LifeEvent::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'person_id' => $personId,
                        'title' => $eData['title'],
                        'event_type' => in_array($eData['event_type'], LifeEvent::TYPES, true) ? $eData['event_type'] : 'milestone',
                        'event_date' => $eData['event_date'] ?? null,
                        'event_year' => $eData['event_year'] ?? null,
                        'date_approx' => $eData['date_approx'] ?? null,
                        'location' => $eData['location'] ?? null,
                        'latitude' => $eData['latitude'] ?? null,
                        'longitude' => $eData['longitude'] ?? null,
                        'description' => $eData['description'] ?? null,
                    ]);
                }

                // Stories
                foreach ($payload['stories'] as $sData) {
                    $personId = $personIdMap[$sData['person_ref']] ?? null;
                    if (! $personId) {
                        continue;
                    }
                    Story::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'person_id' => $personId,
                        'author_name' => $sData['author_name'] ?? $user->name,
                        'title' => $sData['title'],
                        'content' => $sData['content'],
                    ]);
                }

                // Media Items (restored with binaries when ZIP archive has them)
                foreach ($payload['media_items'] as $mData) {
                    $filePath = null;
                    $thumbPath = null;
                    $fileSize = (int) ($mData['file_size'] ?? 0);

                    if ($zip && ! empty($mData['archive_path'])) {
                        $content = $this->safeZipGet($zip, $mData['archive_path']);
                        if ($content !== null) {
                            $dir = "lineage/trees/{$tree->id}/media";
                            Storage::disk('local')->makeDirectory($dir);
                            $uuid = (string) Str::uuid();
                            $ext = pathinfo($mData['original_filename'] ?? 'file.bin', PATHINFO_EXTENSION) ?: 'bin';
                            $filePath = "{$dir}/{$uuid}.".strtolower($ext);
                            Storage::disk('local')->put($filePath, $content);
                            $createdFiles[] = $filePath;
                            $fileSize = strlen($content);

                            if (str_starts_with((string) ($mData['mime_type'] ?? ''), 'image/')) {
                                $thumbPath = "{$dir}/{$uuid}_thumb.".strtolower($ext);
                                Storage::disk('local')->put($thumbPath, $content);
                                $createdFiles[] = $thumbPath;
                            }
                        } else {
                            $missingFiles[] = $mData['archive_path'];
                        }
                    }

                    // If JSON-only export or missing file, still preserve media metadata with placeholder path
                    if ($filePath === null) {
                        $filePath = "lineage/trees/{$tree->id}/media/missing_".Str::uuid();
                    }

                    $media = MediaItem::create([
                        'family_tree_id' => $tree->id,
                        'created_by' => $user->id,
                        'title' => $mData['title'],
                        'caption' => $mData['caption'] ?? null,
                        'file_path' => $filePath,
                        'thumbnail_path' => $thumbPath,
                        'mime_type' => $mData['mime_type'] ?? 'application/octet-stream',
                        'file_size' => $fileSize,
                        'original_filename' => $mData['original_filename'] ?? 'restored-file',
                        'media_type' => in_array($mData['media_type'] ?? 'photo', MediaItem::TYPES, true) ? $mData['media_type'] : 'photo',
                        'year' => $mData['year'] ?? null,
                        'location' => $mData['location'] ?? null,
                        'album' => $mData['album'] ?? 'General',
                    ]);

                    $tagIds = [];
                    foreach ($mData['tagged_person_refs'] ?? [] as $ref) {
                        if (isset($personIdMap[$ref])) {
                            $tagIds[] = $personIdMap[$ref];
                        }
                    }
                    if (! empty($tagIds)) {
                        $media->people()->sync(array_unique($tagIds));
                    }
                }

                $this->graphService->recalculateGenerations($tree);

                return $tree;
            });

            return [
                'tree' => $tree,
                'counts' => $parsed['counts'],
                'missing_files' => array_values(array_unique($missingFiles)),
            ];
        } catch (\Throwable $e) {
            // Roll back any written files on failure
            foreach ($createdFiles as $path) {
                if (Storage::disk('local')->exists($path)) {
                    Storage::disk('local')->delete($path);
                }
            }
            throw $e;
        } finally {
            if ($zip) {
                $zip->close();
            }
        }
    }

    /**
     * @return array{format: string, payload: array<string, mixed>, counts: array<string, int>, missing_files: array<int, string>, errors: array<int, string>}
     */
    private function parseUpload(UploadedFile $file): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        $mime = $file->getMimeType() ?: '';
        $isZip = $ext === 'zip' || $mime === 'application/zip' || $mime === 'application/x-zip-compressed';

        $errors = [];
        $missingFiles = [];
        $payload = [];
        $zip = null;

        if ($isZip) {
            $zip = new ZipArchive();
            if ($zip->open($file->getRealPath()) !== true) {
                return [
                    'format' => 'zip',
                    'payload' => [],
                    'counts' => ['people' => 0, 'relationships' => 0, 'life_events' => 0, 'stories' => 0, 'media_items' => 0],
                    'missing_files' => [],
                    'errors' => ['The uploaded ZIP archive is corrupted or unreadable.'],
                ];
            }

            // Validate archive entry paths (reject path traversal)
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $entryName = $zip->getNameIndex($i);
                if ($entryName === false || str_contains($entryName, '..') || str_starts_with($entryName, '/') || str_starts_with($entryName, '\\')) {
                    $errors[] = "Unsafe archive path detected: {$entryName}";
                }
            }

            $jsonContent = $zip->getFromName('lineage.json');
            if ($jsonContent === false) {
                $errors[] = 'Archive is missing required lineage.json data file.';
            } else {
                $decoded = json_decode($jsonContent, true);
                if (! is_array($decoded)) {
                    $errors[] = 'lineage.json inside archive is not valid JSON.';
                } else {
                    $payload = $decoded;
                }
            }
        } else {
            $raw = file_get_contents($file->getRealPath());
            $decoded = json_decode((string) $raw, true);
            if (! is_array($decoded)) {
                $errors[] = 'The uploaded file is not valid JSON.';
            } else {
                $payload = $decoded;
            }
        }

        if (empty($errors)) {
            if (($payload['schema_version'] ?? null) !== self::SCHEMA_VERSION) {
                $errors[] = 'Unsupported or missing backup schema_version (expected '.self::SCHEMA_VERSION.').';
            }

            foreach (['tree', 'people', 'relationships', 'life_events', 'stories', 'media_items'] as $key) {
                if (! isset($payload[$key]) || ! is_array($payload[$key])) {
                    $errors[] = "Missing or invalid required section: {$key}.";
                }
            }
        }

        $counts = [
            'people' => is_array($payload['people'] ?? null) ? count($payload['people']) : 0,
            'relationships' => is_array($payload['relationships'] ?? null) ? count($payload['relationships']) : 0,
            'life_events' => is_array($payload['life_events'] ?? null) ? count($payload['life_events']) : 0,
            'stories' => is_array($payload['stories'] ?? null) ? count($payload['stories']) : 0,
            'media_items' => is_array($payload['media_items'] ?? null) ? count($payload['media_items']) : 0,
        ];

        if (empty($errors)) {
            $validPersonRefs = [];
            foreach ($payload['people'] as $idx => $p) {
                if (! isset($p['ref_id']) || empty($p['first_name'])) {
                    $errors[] = "Person entry #{$idx} is missing ref_id or first_name.";
                    continue;
                }
                $validPersonRefs[$p['ref_id']] = true;

                if ($zip && ! empty($p['portrait_archive_path'])) {
                    if ($zip->locateName($p['portrait_archive_path']) === false) {
                        $missingFiles[] = $p['portrait_archive_path'];
                    }
                }
            }

            foreach ($payload['relationships'] as $idx => $r) {
                if (! isset($validPersonRefs[$r['person_ref'] ?? null]) || ! isset($validPersonRefs[$r['related_person_ref'] ?? null])) {
                    $errors[] = "Relationship entry #{$idx} references an unknown person.";
                }
                if (! in_array($r['type'] ?? null, [Relationship::TYPE_PARENT_CHILD, Relationship::TYPE_SPOUSE], true)) {
                    $errors[] = "Relationship entry #{$idx} has an invalid type.";
                }
            }

            foreach ($payload['life_events'] as $idx => $e) {
                if (! isset($validPersonRefs[$e['person_ref'] ?? null])) {
                    $errors[] = "Life event entry #{$idx} references an unknown person.";
                }
            }

            foreach ($payload['stories'] as $idx => $s) {
                if (! isset($validPersonRefs[$s['person_ref'] ?? null])) {
                    $errors[] = "Story entry #{$idx} references an unknown person.";
                }
            }

            foreach ($payload['media_items'] as $idx => $m) {
                if ($zip && ! empty($m['archive_path']) && $zip->locateName($m['archive_path']) === false) {
                    $missingFiles[] = $m['archive_path'];
                }
                foreach ($m['tagged_person_refs'] ?? [] as $ref) {
                    if (! isset($validPersonRefs[$ref])) {
                        $errors[] = "Media entry #{$idx} tags an unknown person reference.";
                    }
                }
            }
        }

        if ($zip) {
            $zip->close();
        }

        return [
            'format' => $isZip ? 'zip' : 'json',
            'payload' => $payload,
            'counts' => $counts,
            'missing_files' => array_values(array_unique($missingFiles)),
            'errors' => $errors,
        ];
    }

    private function safeZipGet(ZipArchive $zip, string $entryPath): ?string
    {
        if (str_contains($entryPath, '..') || str_starts_with($entryPath, '/') || str_starts_with($entryPath, '\\')) {
            return null;
        }

        $content = $zip->getFromName($entryPath);

        return $content === false ? null : $content;
    }
}
