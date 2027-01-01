<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Database\Seeder;

class SyncJonnieObeyaChildrenSeeder extends Seeder
{
    /**
     * Children of Jonnie Sunday Obeya in order of seniority.
     *
     * @return array<int, array{
     *   first_name: string,
     *   middle_name: ?string,
     *   last_name: string,
     *   gender: string,
     *   is_living: bool,
     *   note: string
     * }>
     */
    public static function childrenList(): array
    {
        return [
            [
                'first_name' => 'Sunday',
                'middle_name' => 'Johnson',
                'last_name' => 'Obeya',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '1st child of Jonnie Sunday Obeya (in order of seniority).',
            ],
            [
                'first_name' => 'Daniel',
                'middle_name' => 'Ameh',
                'last_name' => 'Obeya',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '2nd child of Jonnie Sunday Obeya (in order of seniority).',
            ],
            [
                'first_name' => 'Isaac',
                'middle_name' => null,
                'last_name' => 'Obeya',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '3rd child of Jonnie Sunday Obeya (in order of seniority).',
            ],
            [
                'first_name' => 'William',
                'middle_name' => null,
                'last_name' => 'Obeya',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '4th child of Jonnie Sunday Obeya (in order of seniority).',
            ],
            [
                'first_name' => 'Benjamin',
                'middle_name' => 'Ondugbe',
                'last_name' => 'Obeya',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '5th child of Jonnie Sunday Obeya (in order of seniority).',
            ],
        ];
    }

    public function run(): void
    {
        $tree = FamilyTree::where('name', 'Obeya Royal Family Tree')->first();
        if (! $tree) {
            $this->command?->warn('Obeya Royal Family Tree not found.');

            return;
        }

        $jonnie = $tree->people()
            ->where('first_name', 'Jonnie')
            ->where('last_name', 'Obeya')
            ->first();

        if (! $jonnie) {
            $this->command?->warn('Jonnie Sunday Obeya not found in Obeya Royal Family Tree.');

            return;
        }

        // Remove untouched placeholder children ("Child 1", "Child 2") under Jonnie Sunday Obeya
        $jonnieChildIds = $tree->relationships()
            ->where('type', Relationship::TYPE_PARENT_CHILD)
            ->where('person_id', $jonnie->id)
            ->pluck('related_person_id');

        $tree->people()
            ->whereIn('id', $jonnieChildIds)
            ->whereIn('first_name', ['Child 1', 'Child 2'])
            ->where('last_name', 'Obeya')
            ->delete();

        $added = 0;

        foreach (self::childrenList() as $child) {
            $existing = $tree->people()
                ->where('first_name', $child['first_name'])
                ->where(function ($q) use ($child) {
                    if ($child['middle_name'] === null) {
                        $q->whereNull('middle_name')->orWhere('middle_name', '');
                    } else {
                        $q->where('middle_name', $child['middle_name']);
                    }
                })
                ->where('last_name', $child['last_name'])
                ->where('generation', 5)
                ->first();

            $person = $existing ?: Person::create([
                'family_tree_id' => $tree->id,
                'created_by' => $tree->owner_id,
                'first_name' => $child['first_name'],
                'middle_name' => $child['middle_name'],
                'last_name' => $child['last_name'],
                'gender' => $child['gender'],
                'is_living' => $child['is_living'],
                'biography' => $child['note'].' Click Edit to add dates, full history, and upload a portrait.',
                'generation' => 5,
                'branch' => 'root',
            ]);

            if (! $existing) {
                $added++;
            }

            Relationship::firstOrCreate([
                'family_tree_id' => $tree->id,
                'person_id' => $jonnie->id,
                'related_person_id' => $person->id,
                'type' => Relationship::TYPE_PARENT_CHILD,
            ], ['created_by' => $tree->owner_id]);
        }

        app(TreeGraphService::class)->recalculateGenerations($tree);
        $tree->touch();

        $this->command?->info("Synced Jonnie Sunday Obeya's children ({$added} added, 5 total in seniority order).");
    }
}
