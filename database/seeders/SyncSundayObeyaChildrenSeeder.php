<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Database\Seeder;

class SyncSundayObeyaChildrenSeeder extends Seeder
{
    /**
     * Siblings of Jonnie Sunday Obeya (children of Sunday Obeya) in order of seniority.
     *
     * @return array<int, array{
     *   first_name: string,
     *   middle_name: ?string,
     *   last_name: string,
     *   maiden_name: ?string,
     *   preferred_name: ?string,
     *   gender: string,
     *   is_living: bool,
     *   note: string
     * }>
     */
    public static function siblingsList(): array
    {
        return [
            [
                'first_name' => 'Francesca',
                'middle_name' => 'Sunday',
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => null,
                'gender' => 'Female',
                'is_living' => false,
                'note' => '1st listed sibling of Jonnie Sunday Obeya (child of Sunday Obeya, deceased).',
            ],
            [
                'first_name' => 'Maria',
                'middle_name' => 'Onyatta',
                'last_name' => 'Odumu',
                'maiden_name' => 'Obeya',
                'preferred_name' => null,
                'gender' => 'Female',
                'is_living' => true,
                'note' => '2nd listed sibling of Jonnie Sunday Obeya (daughter of Sunday Obeya).',
            ],
            [
                'first_name' => 'Emmanuel',
                'middle_name' => 'Sunday',
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => null,
                'gender' => 'Male',
                'is_living' => false,
                'note' => '3rd listed sibling of Jonnie Sunday Obeya (son of Sunday Obeya, deceased).',
            ],
            [
                'first_name' => 'Joseph',
                'middle_name' => 'Sunday',
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => 'Obande',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '4th listed sibling of Jonnie Sunday Obeya (son of Sunday Obeya).',
            ],
            [
                'first_name' => 'Robert',
                'middle_name' => 'Sunday',
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => null,
                'gender' => 'Male',
                'is_living' => true,
                'note' => '5th listed sibling of Jonnie Sunday Obeya (son of Sunday Obeya).',
            ],
            [
                'first_name' => 'Stephen',
                'middle_name' => 'Sunday',
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => null,
                'gender' => 'Male',
                'is_living' => true,
                'note' => '6th listed sibling of Jonnie Sunday Obeya (son of Sunday Obeya).',
            ],
            [
                'first_name' => 'Aba',
                'middle_name' => 'Sunday',
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => null,
                'gender' => 'Male',
                'is_living' => true,
                'note' => '7th listed sibling of Jonnie Sunday Obeya (son of Sunday Obeya).',
            ],
            [
                'first_name' => 'Andrew',
                'middle_name' => null,
                'last_name' => 'Obeya',
                'maiden_name' => null,
                'preferred_name' => 'Odiba',
                'gender' => 'Male',
                'is_living' => true,
                'note' => '8th listed sibling of Jonnie Sunday Obeya (son of Sunday Obeya).',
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

        $sundayObeya = $tree->people()
            ->where('first_name', 'Sunday')
            ->where('last_name', 'Obeya')
            ->where('generation', 3)
            ->first()
            ?? $tree->people()->where('first_name', 'Sunday')->where('last_name', 'Obeya')->first();

        if (! $sundayObeya) {
            $this->command?->warn('Sunday Obeya not found in Obeya Royal Family Tree.');

            return;
        }

        // Clean up untouched placeholder siblings ("Sibling 1", "Sibling 2") under Sunday Obeya and their placeholder children
        $sundayChildIds = $tree->relationships()
            ->where('type', Relationship::TYPE_PARENT_CHILD)
            ->where('person_id', $sundayObeya->id)
            ->pluck('related_person_id');

        $placeholderSiblings = $tree->people()
            ->whereIn('id', $sundayChildIds)
            ->whereIn('first_name', ['Sibling 1', 'Sibling 2'])
            ->where('last_name', 'Obeya')
            ->get();

        foreach ($placeholderSiblings as $placeholder) {
            $placeholderGrandchildIds = $tree->relationships()
                ->where('type', Relationship::TYPE_PARENT_CHILD)
                ->where('person_id', $placeholder->id)
                ->pluck('related_person_id');

            $tree->people()
                ->whereIn('id', $placeholderGrandchildIds)
                ->whereIn('first_name', ['Child 1', 'Child 2'])
                ->where('last_name', 'Obeya')
                ->delete();

            $placeholder->delete();
        }

        $okpokwu = 'Okpokwu LGA, Benue State, Nigeria';
        $lat = 7.0394;
        $lng = 7.8139;
        $added = 0;

        foreach (self::siblingsList() as $sib) {
            $existing = $tree->people()
                ->where('first_name', $sib['first_name'])
                ->where(function ($q) use ($sib) {
                    if ($sib['middle_name'] === null) {
                        $q->whereNull('middle_name')->orWhere('middle_name', '');
                    } else {
                        $q->where('middle_name', $sib['middle_name']);
                    }
                })
                ->where('last_name', $sib['last_name'])
                ->first();

            $person = $existing ?: Person::create([
                'family_tree_id' => $tree->id,
                'created_by' => $tree->owner_id,
                'first_name' => $sib['first_name'],
                'middle_name' => $sib['middle_name'],
                'last_name' => $sib['last_name'],
                'maiden_name' => $sib['maiden_name'],
                'preferred_name' => $sib['preferred_name'],
                'gender' => $sib['gender'],
                'is_living' => $sib['is_living'],
                'birth_place' => $okpokwu,
                'birth_lat' => $lat,
                'birth_lng' => $lng,
                'biography' => $sib['note'].' Click Edit to add dates, full history, and upload a portrait.',
                'generation' => 4,
                'branch' => 'root',
            ]);

            if (! $existing) {
                $added++;
            }

            Relationship::firstOrCreate([
                'family_tree_id' => $tree->id,
                'person_id' => $sundayObeya->id,
                'related_person_id' => $person->id,
                'type' => Relationship::TYPE_PARENT_CHILD,
            ], ['created_by' => $tree->owner_id]);
        }

        app(TreeGraphService::class)->recalculateGenerations($tree);
        $tree->touch();

        $this->command?->info("Synced Sunday Obeya's children ({$added} siblings of Jonnie Sunday Obeya added).");
    }
}
