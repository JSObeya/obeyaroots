<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Database\Seeder;

class SyncSundayObeyaSiblingsSeeder extends Seeder
{
    /**
     * @return array<int, array{first_name: string, middle_name: ?string, last_name: ?string, gender: ?string}>
     */
    public static function siblingsList(): array
    {
        return [
            ['first_name' => 'Jacob', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'Andrew', 'middle_name' => 'Ichukwu', 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'Inyanda', 'middle_name' => null, 'last_name' => 'Obeya', 'gender' => null],
            ['first_name' => 'Mama Aramatu', 'middle_name' => null, 'last_name' => 'Obeya', 'gender' => 'Female'],
            ['first_name' => 'Mama Oriko', 'middle_name' => null, 'last_name' => 'Obeya', 'gender' => 'Female'],
            ['first_name' => 'Mama Onyema', 'middle_name' => null, 'last_name' => 'Obeya', 'gender' => 'Female'],
            ['first_name' => 'Robert', 'middle_name' => 'Omakwu', 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'John', 'middle_name' => 'Eje', 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'Mama Aramatu', 'middle_name' => null, 'last_name' => 'Jnr', 'gender' => 'Female'],
            ['first_name' => 'James', 'middle_name' => null, 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'Ignatius', 'middle_name' => 'Ngwu', 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'Stephen', 'middle_name' => 'Adaudu', 'last_name' => 'Obeya', 'gender' => 'Male'],
            ['first_name' => 'Emmanuel', 'middle_name' => null, 'last_name' => 'Obeya', 'gender' => 'Male'],
        ];
    }

    public function run(): void
    {
        $tree = FamilyTree::where('name', 'Obeya Royal Family Tree')->first();
        if (! $tree) {
            $this->command?->warn('Obeya Royal Family Tree not found.');

            return;
        }

        $obeyaAbah = $tree->people()
            ->where('first_name', 'Obeya')
            ->where('last_name', 'Abah')
            ->first();

        $sundayObeya = $tree->people()
            ->where('first_name', 'Sunday')
            ->where('last_name', 'Obeya')
            ->first();

        if (! $obeyaAbah || ! $sundayObeya) {
            $this->command?->warn('Could not find Obeya Abah or Sunday Obeya in the tree.');

            return;
        }

        // Ensure Sunday Obeya stays on the primary root branch so he renders centered in the middle
        if ($sundayObeya->branch !== 'root') {
            $sundayObeya->update(['branch' => 'root']);
        }

        // Remove untouched placeholder siblings of Sunday Obeya ("Sibling 1 Obeya", "Sibling 2 Obeya")
        $placeholderIds = $tree->relationships()
            ->where('type', Relationship::TYPE_PARENT_CHILD)
            ->where('person_id', $obeyaAbah->id)
            ->pluck('related_person_id');

        $tree->people()
            ->whereIn('id', $placeholderIds)
            ->whereIn('first_name', ['Sibling 1', 'Sibling 2'])
            ->where('last_name', 'Obeya')
            ->delete();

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
                'gender' => $sib['gender'],
                'birth_place' => $okpokwu,
                'birth_lat' => $lat,
                'birth_lng' => $lng,
                'biography' => 'Sibling of Sunday Obeya (child of Obeya Abah). Click Edit to add dates, full history, and upload a portrait.',
                'generation' => 3,
                'branch' => 'paternal',
            ]);

            if (! $existing) {
                $added++;
            }

            Relationship::firstOrCreate([
                'family_tree_id' => $tree->id,
                'person_id' => $obeyaAbah->id,
                'related_person_id' => $person->id,
                'type' => Relationship::TYPE_PARENT_CHILD,
            ], ['created_by' => $tree->owner_id]);
        }

        app(TreeGraphService::class)->recalculateGenerations($tree);
        $tree->touch();

        $this->command?->info("Synced Sunday Obeya's siblings ({$added} added, Sunday Obeya centered).");
    }
}
