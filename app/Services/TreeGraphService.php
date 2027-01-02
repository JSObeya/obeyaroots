<?php

namespace App\Services;

use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use Illuminate\Support\Collection;

class TreeGraphService
{
    /**
     * Check whether adding parent -> child would create an ancestry cycle or self-link.
     */
    public function wouldCreateCycle(FamilyTree $tree, int $parentId, int $childId): bool
    {
        if ($parentId === $childId) {
            return true;
        }

        $edges = $tree->relationships()
            ->where('type', Relationship::TYPE_PARENT_CHILD)
            ->get(['person_id', 'related_person_id']);

        // Map child -> parents to walk ancestors of $parentId
        $parentsByChild = [];
        foreach ($edges as $edge) {
            $parentsByChild[$edge->related_person_id][] = $edge->person_id;
        }

        $visited = [];
        $queue = [$parentId];

        while (! empty($queue)) {
            $current = array_shift($queue);
            if ($current === $childId) {
                return true;
            }
            if (isset($visited[$current])) {
                continue;
            }
            $visited[$current] = true;

            foreach ($parentsByChild[$current] ?? [] as $ancestorId) {
                if (! isset($visited[$ancestorId])) {
                    $queue[] = $ancestorId;
                }
            }
        }

        return false;
    }

    /**
     * Recalculate generation numbers relative to root_person_id (root = 0, parents = -1, children = +1).
     */
    public function recalculateGenerations(FamilyTree $tree): void
    {
        if (! $tree->root_person_id) {
            return;
        }

        $people = $tree->people()->get()->keyBy('id');
        if (! $people->has($tree->root_person_id)) {
            return;
        }

        $rels = $tree->relationships()->get();
        $parentsOf = [];
        $childrenOf = [];
        $spousesOf = [];

        foreach ($rels as $rel) {
            if ($rel->type === Relationship::TYPE_PARENT_CHILD) {
                $childrenOf[$rel->person_id][] = $rel->related_person_id;
                $parentsOf[$rel->related_person_id][] = $rel->person_id;
            } elseif ($rel->type === Relationship::TYPE_SPOUSE) {
                $spousesOf[$rel->person_id][] = $rel->related_person_id;
                $spousesOf[$rel->related_person_id][] = $rel->person_id;
            }
        }

        $generations = [$tree->root_person_id => 0];
        $queue = [$tree->root_person_id];

        while (! empty($queue)) {
            $curr = array_shift($queue);
            $gen = $generations[$curr];

            foreach ($parentsOf[$curr] ?? [] as $pId) {
                if (! array_key_exists($pId, $generations)) {
                    $generations[$pId] = $gen - 1;
                    $queue[] = $pId;
                }
            }
            foreach ($childrenOf[$curr] ?? [] as $cId) {
                if (! array_key_exists($cId, $generations)) {
                    $generations[$cId] = $gen + 1;
                    $queue[] = $cId;
                }
            }
            foreach ($spousesOf[$curr] ?? [] as $sId) {
                if (! array_key_exists($sId, $generations)) {
                    $generations[$sId] = $gen;
                    $queue[] = $sId;
                }
            }
        }

        foreach ($generations as $personId => $gen) {
            $person = $people->get($personId);
            if ($person && (int) $person->generation !== $gen) {
                $person->updateQuietly(['generation' => $gen]);
            }
        }
    }

    /**
     * Suggest possible duplicates in the same tree before saving.
     *
     * @return array<int, array<string, mixed>>
     */
    public function findPossibleDuplicates(
        FamilyTree $tree,
        string $firstName,
        ?string $lastName = null,
        ?int $birthYear = null,
        ?int $excludePersonId = null
    ): array {
        $firstLower = mb_strtolower(trim($firstName));
        $lastLower = mb_strtolower(trim((string) $lastName));

        if ($firstLower === '') {
            return [];
        }

        $candidates = $tree->people()
            ->when($excludePersonId, fn ($q) => $q->where('id', '!=', $excludePersonId))
            ->get();

        $matches = [];
        foreach ($candidates as $person) {
            $pFirst = mb_strtolower($person->first_name);
            $pPref = mb_strtolower((string) $person->preferred_name);
            $pLast = mb_strtolower((string) $person->last_name);
            $pMaiden = mb_strtolower((string) $person->maiden_name);

            $firstMatch = $pFirst === $firstLower
                || ($pPref !== '' && $pPref === $firstLower)
                || str_starts_with($pFirst, $firstLower)
                || str_starts_with($firstLower, $pFirst);

            if (! $firstMatch) {
                continue;
            }

            $score = 1;
            if ($lastLower !== '' && ($pLast === $lastLower || $pMaiden === $lastLower)) {
                $score += 2;
            }
            if ($birthYear !== null && $person->birthYear() !== null && abs($person->birthYear() - $birthYear) <= 3) {
                $score += 2;
            }

            if ($score >= 2 || ($lastLower === '' && $pFirst === $firstLower)) {
                $matches[] = [
                    'id' => $person->id,
                    'full_name' => $person->fullName(),
                    'lifespan' => $person->lifespanLabel(),
                    'birth_place' => $person->birth_place,
                    'score' => $score,
                ];
            }
        }

        usort($matches, fn ($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($matches, 0, 5);
    }

    /**
     * Build full profile payload for the shared person drawer/modal.
     *
     * @return array<string, mixed>
     */
    public function getPersonProfilePayload(FamilyTree $tree, Person $person, bool $guestMode = false): array
    {
        $masked = $guestMode && $person->isMaskedForGuest();

        $rels = $tree->relationships()->get();
        $peopleById = $tree->people()->get()->keyBy('id');

        $parentIds = [];
        $childIds = [];
        $spouses = [];

        foreach ($rels as $rel) {
            if ($rel->type === Relationship::TYPE_PARENT_CHILD) {
                if ((int) $rel->related_person_id === (int) $person->id) {
                    $parentIds[] = ['person_id' => $rel->person_id, 'relationship_id' => $rel->id];
                } elseif ((int) $rel->person_id === (int) $person->id) {
                    $childIds[] = ['person_id' => $rel->related_person_id, 'relationship_id' => $rel->id];
                }
            } elseif ($rel->type === Relationship::TYPE_SPOUSE) {
                if ((int) $rel->person_id === (int) $person->id || (int) $rel->related_person_id === (int) $person->id) {
                    $otherId = (int) $rel->person_id === (int) $person->id ? $rel->related_person_id : $rel->person_id;
                    $other = $peopleById->get($otherId);
                    if ($other) {
                        $spouses[] = [
                            'relationship_id' => $rel->id,
                            'person' => $other->toGraphNode($tree->id, $guestMode),
                            'status' => $rel->status ?: Relationship::STATUS_MARRIED,
                            'marriage_date' => ($guestMode && ($masked || $other->isMaskedForGuest())) ? null : $rel->marriage_date?->format('Y-m-d'),
                            'marriage_date_approx' => ($guestMode && ($masked || $other->isMaskedForGuest())) ? null : $rel->marriage_date_approx,
                            'marriage_place' => ($guestMode && ($masked || $other->isMaskedForGuest())) ? null : $rel->marriage_place,
                            'end_date' => ($guestMode && ($masked || $other->isMaskedForGuest())) ? null : $rel->end_date?->format('Y-m-d'),
                            'end_date_approx' => ($guestMode && ($masked || $other->isMaskedForGuest())) ? null : $rel->end_date_approx,
                            'notes' => $guestMode ? null : $rel->notes,
                        ];
                    }
                }
            }
        }

        // Derive siblings (people sharing at least one parent)
        $myParentIdSet = array_column($parentIds, 'person_id');
        $siblingIdSet = [];
        if (! empty($myParentIdSet)) {
            foreach ($rels as $rel) {
                if ($rel->type === Relationship::TYPE_PARENT_CHILD
                    && in_array($rel->person_id, $myParentIdSet, true)
                    && (int) $rel->related_person_id !== (int) $person->id) {
                    $siblingIdSet[$rel->related_person_id] = true;
                }
            }
        }

        $parents = [];
        foreach ($parentIds as $item) {
            if ($p = $peopleById->get($item['person_id'])) {
                $parents[] = [
                    'relationship_id' => $item['relationship_id'],
                    'person' => $p->toGraphNode($tree->id, $guestMode),
                ];
            }
        }

        $children = [];
        foreach ($childIds as $item) {
            if ($c = $peopleById->get($item['person_id'])) {
                $children[] = [
                    'relationship_id' => $item['relationship_id'],
                    'person' => $c->toGraphNode($tree->id, $guestMode),
                ];
            }
        }

        $siblings = [];
        foreach (array_keys($siblingIdSet) as $sibId) {
            if ($s = $peopleById->get($sibId)) {
                $siblings[] = $s->toGraphNode($tree->id, $guestMode);
            }
        }

        // Events, stories, and media: exclude private stories/media and living person details in guest mode
        $events = ($guestMode && $masked)
            ? []
            : $person->lifeEvents()->get()->map(fn (LifeEvent $e) => [
                'id' => $e->id,
                'title' => $e->title,
                'event_type' => $e->event_type,
                'event_date' => $e->event_date?->format('Y-m-d'),
                'event_year' => $e->event_year,
                'date_approx' => $e->date_approx,
                'display_date' => $e->displayDate(),
                'location' => $guestMode ? null : $e->location,
                'latitude' => $guestMode ? null : $e->latitude,
                'longitude' => $guestMode ? null : $e->longitude,
                'description' => $guestMode ? null : $e->description,
            ])->values()->all();

        $stories = $guestMode
            ? []
            : $person->stories()->get()->map(fn ($s) => [
                'id' => $s->id,
                'title' => $s->title,
                'author_name' => $s->author_name,
                'content' => $s->content,
                'created_at' => $s->created_at?->toIso8601String(),
            ])->values()->all();

        $media = $guestMode
            ? []
            : $person->mediaItems()->with('people')->latest()->get()->map(fn (MediaItem $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'caption' => $m->caption,
                'media_type' => $m->media_type,
                'mime_type' => $m->mime_type,
                'year' => $m->year,
                'location' => $m->location,
                'album' => $m->album,
                'file_url' => route('trees.media.file', ['tree' => $tree->id, 'media' => $m->id]),
                'thumbnail_url' => $m->thumbnail_path
                    ? route('trees.media.thumbnail', ['tree' => $tree->id, 'media' => $m->id])
                    : null,
                'tagged_people' => $m->people->map(fn (Person $p) => [
                    'id' => $p->id,
                    'full_name' => $p->fullName(),
                ])->values()->all(),
            ])->values()->all();

        $base = $person->toGraphNode($tree->id, $guestMode);

        return [
            'person' => array_merge($base, [
                'death_lat' => $guestMode ? null : $person->death_lat,
                'death_lng' => $guestMode ? null : $person->death_lng,
                'biography' => $guestMode ? null : $person->biography,
                'age' => $masked ? null : $person->calculatedAge(),
                'is_root' => (int) $tree->root_person_id === (int) $person->id,
                'full_portrait_url' => (! $guestMode && $person->portrait_path)
                    ? route('trees.people.avatar', ['tree' => $tree->id, 'person' => $person->id, 'size' => 'full', 'v' => $person->updated_at?->timestamp])
                    : null,
            ]),
            'parents' => $parents,
            'spouses' => $spouses,
            'siblings' => $siblings,
            'children' => $children,
            'life_events' => $events,
            'stories' => $stories,
            'media_items' => $media,
            'deletion_impact' => $guestMode ? null : [
                'relationships_count' => count($parents) + count($spouses) + count($children),
                'events_count' => count($events),
                'stories_count' => count($stories),
                'media_tags_count' => count($media),
                'is_root' => (int) $tree->root_person_id === (int) $person->id,
            ],
        ];
    }

    /**
     * Build chronological timeline entries combining canonical births, deaths, marriages, and life events.
     *
     * @return array{dated: array<int, array<string, mixed>>, undated: array<int, array<string, mixed>>}
     */
    public function buildTimelineEntries(FamilyTree $tree, bool $guestMode = false): array
    {
        $people = $tree->people()->get()->keyBy('id');
        $rels = $tree->relationships()->where('type', Relationship::TYPE_SPOUSE)->get();
        $events = $tree->lifeEvents()->get();

        $entries = [];

        // 1. Canonical Births and Deaths from People
        foreach ($people as $person) {
            if ($guestMode && $person->isMaskedForGuest()) {
                continue;
            }

            $node = $person->toGraphNode($tree->id, $guestMode);

            if ($person->birth_date || $person->birth_date_approx || $person->birth_place) {
                $sortDate = $person->birth_date?->format('Y-m-d')
                    ?? ($person->birthYear() ? sprintf('%04d-01-01', $person->birthYear()) : null);
                $entries[] = [
                    'id' => "birth-{$person->id}",
                    'source' => 'canonical_birth',
                    'event_type' => 'birth',
                    'title' => "Birth of {$node['full_name']}",
                    'display_date' => $person->birth_date_approx ?: ($person->birth_date?->format('j M Y') ?? 'Undated'),
                    'year' => $person->birthYear(),
                    'sort_date' => $sortDate,
                    'location' => $guestMode ? null : $person->birth_place,
                    'description' => $guestMode ? null : ($person->birth_place ? "Born in {$person->birth_place}." : null),
                    'generation' => $person->generation,
                    'people' => [['id' => $person->id, 'full_name' => $node['full_name']]],
                ];
            }

            if ($person->death_date || $person->death_date_approx || $person->death_place) {
                $sortDate = $person->death_date?->format('Y-m-d')
                    ?? ($person->deathYear() ? sprintf('%04d-01-01', $person->deathYear()) : null);
                $entries[] = [
                    'id' => "death-{$person->id}",
                    'source' => 'canonical_death',
                    'event_type' => 'death',
                    'title' => "Passing of {$node['full_name']}",
                    'display_date' => $person->death_date_approx ?: ($person->death_date?->format('j M Y') ?? 'Undated'),
                    'year' => $person->deathYear(),
                    'sort_date' => $sortDate,
                    'location' => $guestMode ? null : $person->death_place,
                    'description' => $guestMode ? null : ($person->death_place ? "Passed away in {$person->death_place}." : null),
                    'generation' => $person->generation,
                    'people' => [['id' => $person->id, 'full_name' => $node['full_name']]],
                ];
            }
        }

        // 2. Canonical Marriages from Spouse Relationships
        foreach ($rels as $rel) {
            $p1 = $people->get($rel->person_id);
            $p2 = $people->get($rel->related_person_id);
            if (! $p1 || ! $p2) {
                continue;
            }
            if ($guestMode && ($p1->isMaskedForGuest() || $p2->isMaskedForGuest())) {
                continue;
            }

            if ($rel->marriage_date || $rel->marriage_date_approx || $rel->marriage_place) {
                $year = $rel->marriage_date?->year;
                if (! $year && $rel->marriage_date_approx && preg_match('/\b(1\d{3}|20\d{2})\b/', $rel->marriage_date_approx, $m)) {
                    $year = (int) $m[1];
                }
                $sortDate = $rel->marriage_date?->format('Y-m-d')
                    ?? ($year ? sprintf('%04d-01-01', $year) : null);

                $entries[] = [
                    'id' => "marriage-{$rel->id}",
                    'source' => 'canonical_marriage',
                    'event_type' => 'marriage',
                    'title' => "Marriage of {$p1->fullName()} & {$p2->fullName()}",
                    'display_date' => $rel->marriage_date_approx ?: ($rel->marriage_date?->format('j M Y') ?? 'Undated'),
                    'year' => $year,
                    'sort_date' => $sortDate,
                    'location' => $guestMode ? null : $rel->marriage_place,
                    'description' => $guestMode ? null : $rel->notes,
                    'generation' => $p1->generation,
                    'people' => [
                        ['id' => $p1->id, 'full_name' => $p1->fullName()],
                        ['id' => $p2->id, 'full_name' => $p2->fullName()],
                    ],
                ];
            }
        }

        // 3. Life Events (skip duplicate birth/death/marriage if canonical already exists for that person)
        foreach ($events as $event) {
            $person = $people->get($event->person_id);
            if (! $person) {
                continue;
            }
            if ($guestMode && $person->isMaskedForGuest()) {
                continue;
            }

            if ($event->event_type === 'birth' && ($person->birth_date || $person->birth_date_approx)) {
                continue;
            }
            if ($event->event_type === 'death' && ($person->death_date || $person->death_date_approx)) {
                continue;
            }

            $year = $event->resolvedYear();
            $sortDate = $event->event_date?->format('Y-m-d')
                ?? ($year ? sprintf('%04d-01-01', $year) : null);

            $entries[] = [
                'id' => "event-{$event->id}",
                'source' => 'life_event',
                'event_type' => $event->event_type,
                'title' => $event->title,
                'display_date' => $event->displayDate(),
                'year' => $year,
                'sort_date' => $sortDate,
                'location' => $guestMode ? null : $event->location,
                'description' => $guestMode ? null : $event->description,
                'generation' => $person->generation,
                'people' => [['id' => $person->id, 'full_name' => $person->fullName()]],
            ];
        }

        $dated = array_values(array_filter($entries, fn ($e) => $e['sort_date'] !== null));
        $undated = array_values(array_filter($entries, fn ($e) => $e['sort_date'] === null));

        usort($dated, fn ($a, $b) => strcmp($a['sort_date'], $b['sort_date']));

        return [
            'dated' => $dated,
            'undated' => $undated,
        ];
    }

    /**
     * Build map markers, chronological migration paths, parent-child birthplace comparisons, and full location list.
     *
     * @return array<string, mixed>
     */
    public function buildMapPayload(FamilyTree $tree, bool $guestMode = false): array
    {
        $people = $tree->people()->get()->keyBy('id');
        $events = $tree->lifeEvents()->get();
        $parentChildRels = $tree->relationships()->where('type', Relationship::TYPE_PARENT_CHILD)->get();

        $markers = [];
        $allLocations = [];
        $migrationPaths = [];
        $birthplaceComparisons = [];

        if ($guestMode) {
            // Guest links exclude precise locations and private coordinates
            return [
                'markers' => [],
                'migration_paths' => [],
                'birthplace_comparisons' => [],
                'locations_list' => [],
                'guest_restricted' => true,
            ];
        }

        foreach ($people as $person) {
            $hasCoords = $person->birth_lat !== null && $person->birth_lng !== null;
            if ($person->birth_place || $hasCoords) {
                $item = [
                    'id' => "birth-{$person->id}",
                    'person_id' => $person->id,
                    'person_name' => $person->fullName(),
                    'event_type' => 'birth',
                    'title' => "Birth of {$person->fullName()}",
                    'location' => $person->birth_place ?: 'Coordinates recorded',
                    'latitude' => $person->birth_lat,
                    'longitude' => $person->birth_lng,
                    'year' => $person->birthYear(),
                    'display_date' => $person->birthDisplay() ?? 'Undated',
                    'generation' => $person->generation,
                    'branch' => $person->branch,
                    'has_coordinates' => $hasCoords,
                ];
                $allLocations[] = $item;
                if ($hasCoords) {
                    $markers[] = $item;
                }
            }
        }

        $datedMigrationByPerson = [];

        foreach ($events as $event) {
            $person = $people->get($event->person_id);
            if (! $person) {
                continue;
            }
            $hasCoords = $event->latitude !== null && $event->longitude !== null;
            if ($event->location || $hasCoords) {
                $year = $event->resolvedYear();
                $sortDate = $event->event_date?->format('Y-m-d')
                    ?? ($year ? sprintf('%04d-01-01', $year) : null);

                $item = [
                    'id' => "event-{$event->id}",
                    'person_id' => $person->id,
                    'person_name' => $person->fullName(),
                    'event_type' => $event->event_type,
                    'title' => $event->title,
                    'location' => $event->location ?: 'Coordinates recorded',
                    'latitude' => $event->latitude,
                    'longitude' => $event->longitude,
                    'year' => $year,
                    'display_date' => $event->displayDate(),
                    'sort_date' => $sortDate,
                    'generation' => $person->generation,
                    'branch' => $person->branch,
                    'has_coordinates' => $hasCoords,
                ];
                $allLocations[] = $item;
                if ($hasCoords) {
                    $markers[] = $item;
                }

                // Collect dated, geocoded migration events for directional journey paths
                if ($event->event_type === 'migration' && $hasCoords && $sortDate !== null) {
                    $datedMigrationByPerson[$person->id][] = $item;
                }
            }
        }

        // Build directional chronological migration paths per person
        foreach ($datedMigrationByPerson as $personId => $migEvents) {
            $person = $people->get($personId);
            if (! $person) {
                continue;
            }

            $points = [];
            // Include birth as starting origin if dated and geocoded
            if ($person->birth_lat !== null && $person->birth_lng !== null && $person->birthYear() !== null) {
                $points[] = [
                    'lat' => $person->birth_lat,
                    'lng' => $person->birth_lng,
                    'label' => $person->birth_place ?: 'Birthplace',
                    'year' => $person->birthYear(),
                    'sort_date' => $person->birth_date?->format('Y-m-d') ?? sprintf('%04d-01-01', $person->birthYear()),
                ];
            }

            foreach ($migEvents as $ev) {
                $points[] = [
                    'lat' => $ev['latitude'],
                    'lng' => $ev['longitude'],
                    'label' => $ev['location'],
                    'year' => $ev['year'],
                    'sort_date' => $ev['sort_date'],
                ];
            }

            usort($points, fn ($a, $b) => strcmp($a['sort_date'], $b['sort_date']));

            if (count($points) >= 2) {
                $migrationPaths[] = [
                    'id' => "migration-{$personId}",
                    'person_id' => $personId,
                    'person_name' => $person->fullName(),
                    'generation' => $person->generation,
                    'branch' => $person->branch,
                    'points' => $points,
                ];
            }
        }

        // Parent-to-child birthplace comparisons (distinct dashed style, explicitly labeled as comparisons)
        foreach ($parentChildRels as $rel) {
            $parent = $people->get($rel->person_id);
            $child = $people->get($rel->related_person_id);
            if (! $parent || ! $child) {
                continue;
            }
            if ($parent->birth_lat === null || $parent->birth_lng === null || $child->birth_lat === null || $child->birth_lng === null) {
                continue;
            }
            if (abs($parent->birth_lat - $child->birth_lat) < 0.01 && abs($parent->birth_lng - $child->birth_lng) < 0.01) {
                continue;
            }

            $birthplaceComparisons[] = [
                'id' => "compare-{$rel->id}",
                'parent_id' => $parent->id,
                'parent_name' => $parent->fullName(),
                'child_id' => $child->id,
                'child_name' => $child->fullName(),
                'from' => ['lat' => $parent->birth_lat, 'lng' => $parent->birth_lng, 'label' => $parent->birth_place],
                'to' => ['lat' => $child->birth_lat, 'lng' => $child->birth_lng, 'label' => $child->birth_place],
                'generation' => $child->generation,
                'branch' => $child->branch,
            ];
        }

        return [
            'markers' => $markers,
            'migration_paths' => $migrationPaths,
            'birthplace_comparisons' => $birthplaceComparisons,
            'locations_list' => $allLocations,
            'guest_restricted' => false,
        ];
    }

    /**
     * Compute heritage statistics for the Directory view.
     *
     * @param  Collection<int, Person>  $people
     * @return array<string, mixed>
     */
    public function buildDirectoryStats(Collection $people, bool $guestMode = false): array
    {
        $generations = $people->pluck('generation')->unique();
        $livingCount = $people->filter(fn (Person $p) => $p->is_living === true)->count();

        $birthYears = $people
            ->filter(fn (Person $p) => ! ($guestMode && $p->isMaskedForGuest()))
            ->map(fn (Person $p) => $p->birthYear())
            ->filter()
            ->values();

        $earliestBirthYear = $birthYears->isNotEmpty() ? $birthYears->min() : null;

        $surnameCounts = [];
        $locationCounts = [];

        foreach ($people as $person) {
            if ($guestMode && $person->isMaskedForGuest()) {
                continue;
            }

            foreach ([$person->last_name, $person->maiden_name] as $surname) {
                $clean = trim((string) $surname);
                if ($clean !== '' && mb_strtolower($clean) !== 'unknown') {
                    $surnameCounts[$clean] = ($surnameCounts[$clean] ?? 0) + 1;
                }
            }

            if (! $guestMode) {
                $place = trim((string) $person->birth_place);
                if ($place !== '' && mb_strtolower($place) !== 'unknown') {
                    $locationCounts[$place] = ($locationCounts[$place] ?? 0) + 1;
                }
            }
        }

        arsort($surnameCounts);
        arsort($locationCounts);

        return [
            'total_members' => $people->count(),
            'generations_spanned' => $generations->count(),
            'living_members' => $livingCount,
            'earliest_birth_year' => $earliestBirthYear,
            'common_surnames' => collect($surnameCounts)->take(6)->map(fn ($count, $name) => ['name' => $name, 'count' => $count])->values()->all(),
            'common_locations' => collect($locationCounts)->take(6)->map(fn ($count, $name) => ['name' => $name, 'count' => $count])->values()->all(),
        ];
    }
}
