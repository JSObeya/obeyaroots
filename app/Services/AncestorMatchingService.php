<?php

namespace App\Services;

use App\Models\AncestorMatch;
use App\Models\FamilyTree;
use App\Models\Person;

class AncestorMatchingService
{
    public const MIN_CONFIDENCE_SCORE = 60;

    /**
     * Scan explicitly deceased ancestors in this opted-in tree against other owners' opted-in trees.
     * Living people and people with unknown living status are NEVER matched or exposed.
     *
     * @return int Number of matches created or updated
     */
    public function scanMatchesForTree(FamilyTree $tree): int
    {
        if (! $tree->allow_ancestor_matching) {
            return 0;
        }

        // Only explicitly deceased people (is_living === false)
        $myDeceased = $tree->people()
            ->where('is_living', false)
            ->get();

        if ($myDeceased->isEmpty()) {
            return 0;
        }

        $otherTrees = FamilyTree::query()
            ->where('allow_ancestor_matching', true)
            ->where('id', '!=', $tree->id)
            ->where('owner_id', '!=', $tree->owner_id)
            ->pluck('id');

        if ($otherTrees->isEmpty()) {
            return 0;
        }

        $candidateDeceased = Person::query()
            ->whereIn('family_tree_id', $otherTrees)
            ->where('is_living', false)
            ->get();

        $matchedCount = 0;

        foreach ($myDeceased as $mine) {
            foreach ($candidateDeceased as $theirs) {
                $eval = $this->evaluatePair($mine, $theirs);
                if ($eval['score'] < self::MIN_CONFIDENCE_SCORE) {
                    continue;
                }

                // Canonical ordering so (A, B) and (B, A) map to the exact same unique record
                if ($mine->id < $theirs->id) {
                    $treeAId = $mine->family_tree_id;
                    $personAId = $mine->id;
                    $treeBId = $theirs->family_tree_id;
                    $personBId = $theirs->id;
                } else {
                    $treeAId = $theirs->family_tree_id;
                    $personAId = $theirs->id;
                    $treeBId = $mine->family_tree_id;
                    $personBId = $mine->id;
                }

                $existing = AncestorMatch::query()
                    ->where('person_a_id', $personAId)
                    ->where('person_b_id', $personBId)
                    ->first();

                if ($existing) {
                    $existing->update([
                        'confidence_score' => $eval['score'],
                        'match_reasons' => $eval['reasons'],
                    ]);
                } else {
                    AncestorMatch::create([
                        'tree_a_id' => $treeAId,
                        'person_a_id' => $personAId,
                        'tree_b_id' => $treeBId,
                        'person_b_id' => $personBId,
                        'confidence_score' => $eval['score'],
                        'match_reasons' => $eval['reasons'],
                        'tree_a_status' => AncestorMatch::STATUS_PENDING,
                        'tree_b_status' => AncestorMatch::STATUS_PENDING,
                        'status' => AncestorMatch::STATUS_PENDING,
                    ]);
                }

                $matchedCount++;
            }
        }

        return $matchedCount;
    }

    /**
     * Evaluate similarity between two deceased ancestors.
     *
     * @return array{score: int, reasons: array<int, string>}
     */
    public function evaluatePair(Person $a, Person $b): array
    {
        // Double-check privacy invariant
        if ($a->is_living !== false || $b->is_living !== false) {
            return ['score' => 0, 'reasons' => []];
        }

        $score = 0;
        $reasons = [];

        // 1. First name / preferred name comparison
        $aFirsts = array_filter([
            $this->normalize($a->first_name),
            $this->normalize($a->preferred_name),
        ]);
        $bFirsts = array_filter([
            $this->normalize($b->first_name),
            $this->normalize($b->preferred_name),
        ]);

        $firstExact = ! empty(array_intersect($aFirsts, $bFirsts));
        if ($firstExact) {
            $score += 30;
            $reasons[] = 'Exact first name match';
        } else {
            $firstSoundex = false;
            foreach ($aFirsts as $af) {
                foreach ($bFirsts as $bf) {
                    if (strlen($af) >= 3 && strlen($bf) >= 3 && (soundex($af) === soundex($bf) || str_starts_with($af, $bf) || str_starts_with($bf, $af))) {
                        $firstSoundex = true;
                        break 2;
                    }
                }
            }
            if ($firstSoundex) {
                $score += 18;
                $reasons[] = 'Similar first name';
            }
        }

        // 2. Surname / maiden surname comparison
        $aLasts = array_filter([
            $this->normalize($a->last_name),
            $this->normalize($a->maiden_name),
        ]);
        $bLasts = array_filter([
            $this->normalize($b->last_name),
            $this->normalize($b->maiden_name),
        ]);

        if (! empty(array_intersect($aLasts, $bLasts))) {
            $score += 35;
            $reasons[] = 'Matching surname or maiden name';
        } else {
            foreach ($aLasts as $al) {
                foreach ($bLasts as $bl) {
                    if (strlen($al) >= 3 && strlen($bl) >= 3 && soundex($al) === soundex($bl)) {
                        $score += 20;
                        $reasons[] = 'Similar surname';
                        break 2;
                    }
                }
            }
        }

        // Must have at least a name signal to proceed
        if ($score < 35) {
            return ['score' => 0, 'reasons' => []];
        }

        // 3. Birth year proximity (reject large conflicts)
        $aBirth = $a->birthYear();
        $bBirth = $b->birthYear();
        if ($aBirth !== null && $bBirth !== null) {
            $diff = abs($aBirth - $bBirth);
            if ($diff > 15) {
                return ['score' => 0, 'reasons' => []];
            }
            if ($diff === 0) {
                $score += 20;
                $reasons[] = "Same birth year ({$aBirth})";
            } elseif ($diff <= 3) {
                $score += 14;
                $reasons[] = "Birth year within {$diff} ".($diff === 1 ? 'year' : 'years');
            } elseif ($diff <= 8) {
                $score += 8;
                $reasons[] = "Birth year within {$diff} years";
            }
        }

        // 4. Death year proximity (reject large conflicts)
        $aDeath = $a->deathYear();
        $bDeath = $b->deathYear();
        if ($aDeath !== null && $bDeath !== null) {
            $diff = abs($aDeath - $bDeath);
            if ($diff > 15) {
                return ['score' => 0, 'reasons' => []];
            }
            if ($diff === 0) {
                $score += 10;
                $reasons[] = "Same year of passing ({$aDeath})";
            } elseif ($diff <= 3) {
                $score += 6;
                $reasons[] = "Year of passing within {$diff} ".($diff === 1 ? 'year' : 'years');
            }
        }

        // 5. Birthplace token overlap
        $aTokens = $this->placeTokens($a->birth_place);
        $bTokens = $this->placeTokens($b->birth_place);
        if (! empty(array_intersect($aTokens, $bTokens))) {
            $score += 15;
            $reasons[] = 'Matching birthplace location';
        }

        return [
            'score' => min(100, $score),
            'reasons' => $reasons,
        ];
    }

    public function approveMatch(AncestorMatch $match, FamilyTree $actingTree): AncestorMatch
    {
        if ((int) $match->tree_a_id === (int) $actingTree->id) {
            $match->tree_a_status = AncestorMatch::STATUS_APPROVED;
        } elseif ((int) $match->tree_b_id === (int) $actingTree->id) {
            $match->tree_b_status = AncestorMatch::STATUS_APPROVED;
        }

        if ($match->tree_a_status === AncestorMatch::STATUS_APPROVED && $match->tree_b_status === AncestorMatch::STATUS_APPROVED) {
            $match->status = AncestorMatch::STATUS_CONNECTED;
            $match->connected_at = now();
        } else {
            $match->status = AncestorMatch::STATUS_PENDING;
        }

        $match->save();

        return $match;
    }

    public function dismissMatch(AncestorMatch $match, FamilyTree $actingTree): AncestorMatch
    {
        if ((int) $match->tree_a_id === (int) $actingTree->id) {
            $match->tree_a_status = AncestorMatch::STATUS_DISMISSED;
        } elseif ((int) $match->tree_b_id === (int) $actingTree->id) {
            $match->tree_b_status = AncestorMatch::STATUS_DISMISSED;
        }

        $match->status = AncestorMatch::STATUS_DISMISSED;
        $match->save();

        return $match;
    }

    /**
     * Format a match from the perspective of $viewerTree, hiding contact email until mutually connected.
     *
     * @return array<string, mixed>
     */
    public function formatForTree(AncestorMatch $match, FamilyTree $viewerTree): array
    {
        $isSideA = (int) $match->tree_a_id === (int) $viewerTree->id;
        $myPerson = $isSideA ? $match->personA : $match->personB;
        $otherPerson = $isSideA ? $match->personB : $match->personA;
        $otherTree = $isSideA ? $match->treeB : $match->treeA;
        $myStatus = $isSideA ? $match->tree_a_status : $match->tree_b_status;
        $otherStatus = $isSideA ? $match->tree_b_status : $match->tree_a_status;

        $isConnected = $match->status === AncestorMatch::STATUS_CONNECTED;

        $alreadyCollaborator = $otherTree?->owner_id
            ? $viewerTree->members()->where('users.id', $otherTree->owner_id)->exists()
            : false;

        return [
            'id' => $match->id,
            'confidence_score' => $match->confidence_score,
            'match_reasons' => $match->match_reasons ?? [],
            'status' => $match->status,
            'my_status' => $myStatus,
            'other_status' => $otherStatus,
            'connected_at' => $match->connected_at?->toIso8601String(),
            'my_person' => [
                'id' => $myPerson->id,
                'full_name' => $myPerson->fullName(),
                'lifespan' => $myPerson->lifespanLabel(),
                'birth_place' => $myPerson->birth_place,
            ],
            'other_person' => [
                'full_name' => $otherPerson->fullName(),
                'lifespan' => $otherPerson->lifespanLabel(),
                'birth_place' => $otherPerson->birth_place,
            ],
            'other_tree' => [
                'name' => $otherTree->name,
                'owner_name' => $otherTree->owner?->name,
                'owner_email' => $isConnected ? $otherTree->owner?->email : null,
                'already_invited' => $alreadyCollaborator,
            ],
        ];
    }

    private function normalize(?string $value): string
    {
        $clean = mb_strtolower(trim((string) $value));

        return preg_replace('/[^a-z0-9]/', '', $clean) ?: '';
    }

    /**
     * @return array<int, string>
     */
    private function placeTokens(?string $place): array
    {
        if (! $place) {
            return [];
        }

        $parts = preg_split('/[\s,.-]+/', mb_strtolower($place)) ?: [];

        return array_values(array_filter(
            $parts,
            fn ($tok) => strlen($tok) >= 3 && ! in_array($tok, ['the', 'and', 'city', 'state', 'county', 'republic', 'united'], true)
        ));
    }
}
