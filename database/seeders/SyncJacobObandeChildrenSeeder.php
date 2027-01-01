<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Services\TreeGraphService;
use Illuminate\Database\Seeder;

class SyncJacobObandeChildrenSeeder extends Seeder
{
    /**
     * All 36 children of Jacob Obande Obeya (11 living sons, 11 living daughters,
     * 7 deceased sons, 7 deceased daughters), preserving seniority order.
     *
     * @return array<int, array{
     *   first_name: string,
     *   middle_name: ?string,
     *   last_name: string,
     *   preferred_name: ?string,
     *   gender: string,
     *   is_living: bool,
     *   occupation: ?string,
     *   note: string
     * }>
     */
    public static function childrenList(): array
    {
        return [
            // Living Sons (in order of seniority)
            ['first_name' => 'Anthony', 'middle_name' => 'Oche Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '1st son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Sunday', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '2nd son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Andrew', 'middle_name' => 'Ode', 'last_name' => 'Obeya', 'preferred_name' => 'Kalemba', 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '3rd son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Friday', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '4th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Paul', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '5th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Ocheme', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '6th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Emma', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '7th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Clement', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '8th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Anyebe', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '9th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Michael', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '10th son of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Tony', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => true, 'occupation' => null, 'note' => '11th son of Jacob Obande Obeya (in order of seniority).'],

            // Living Daughters (in order of seniority)
            ['first_name' => 'Oberi', 'middle_name' => 'Obande', 'last_name' => 'Obeya Snr', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '1st daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Comfort', 'middle_name' => 'Egbi Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '2nd daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Mary', 'middle_name' => 'Ogwa Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '3rd daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Helen', 'middle_name' => 'Oyidu', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '4th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Rose', 'middle_name' => 'Ichemeta', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '5th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Victoria', 'middle_name' => 'Oberi', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '6th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Mary', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '7th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Lilian', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '8th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Anne', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '9th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Martha', 'middle_name' => 'Obande', 'last_name' => 'Obeya', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '10th daughter of Jacob Obande Obeya (in order of seniority).'],
            ['first_name' => 'Roselyn', 'middle_name' => 'Ichemeta Obande', 'last_name' => 'Obeya (Junior)', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => true, 'occupation' => null, 'note' => '11th daughter of Jacob Obande Obeya (in order of seniority).'],

            // Deceased Male Children
            ['first_name' => 'Andrew', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => 'Airforce', 'gender' => 'Male', 'is_living' => false, 'occupation' => 'Air Force', 'note' => 'Late son of Jacob Obande Obeya.'],
            ['first_name' => 'Agbo', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => false, 'occupation' => null, 'note' => 'Late son of Jacob Obande Obeya.'],
            ['first_name' => 'Amanyi', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => false, 'occupation' => null, 'note' => 'Late son of Jacob Obande Obeya.'],
            ['first_name' => 'Elias', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => false, 'occupation' => null, 'note' => 'Late son of Jacob Obande Obeya.'],
            ['first_name' => 'Obaike', 'middle_name' => 'David', 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => false, 'occupation' => null, 'note' => 'Late son of Jacob Obande Obeya.'],
            ['first_name' => 'Uge', 'middle_name' => 'Michael', 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => false, 'occupation' => null, 'note' => 'Late son of Jacob Obande Obeya.'],
            ['first_name' => 'Ogwuche', 'middle_name' => 'Lawrence', 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Male', 'is_living' => false, 'occupation' => null, 'note' => 'Late son of Jacob Obande Obeya.'],

            // Deceased Female Children
            ['first_name' => 'Diana', 'middle_name' => 'Oya', 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
            ['first_name' => 'Oomo', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
            ['first_name' => 'Awa', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
            ['first_name' => 'Catherine', 'middle_name' => 'Owole', 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
            ['first_name' => 'Josephine', 'middle_name' => 'Oyibo', 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
            ['first_name' => 'Anne', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
            ['first_name' => 'Ramatu', 'middle_name' => null, 'last_name' => 'Obande', 'preferred_name' => null, 'gender' => 'Female', 'is_living' => false, 'occupation' => null, 'note' => 'Late daughter of Jacob Obande Obeya.'],
        ];
    }

    public function run(): void
    {
        $tree = FamilyTree::where('name', 'Obeya Royal Family Tree')->first();
        if (! $tree) {
            $this->command?->warn('Obeya Royal Family Tree not found.');

            return;
        }

        $jacob = $tree->people()
            ->where('first_name', 'Jacob')
            ->where('middle_name', 'Obande')
            ->where('last_name', 'Obeya')
            ->first();

        if (! $jacob) {
            $this->command?->warn('Jacob Obande Obeya not found in Obeya Royal Family Tree.');

            return;
        }

        $okpokwu = 'Okpokwu LGA, Benue State, Nigeria';
        $lat = 7.0394;
        $lng = 7.8139;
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
                ->where('is_living', $child['is_living'])
                ->first();

            $person = $existing ?: Person::create([
                'family_tree_id' => $tree->id,
                'created_by' => $tree->owner_id,
                'first_name' => $child['first_name'],
                'middle_name' => $child['middle_name'],
                'last_name' => $child['last_name'],
                'preferred_name' => $child['preferred_name'],
                'gender' => $child['gender'],
                'is_living' => $child['is_living'],
                'occupation' => $child['occupation'],
                'birth_place' => $okpokwu,
                'birth_lat' => $lat,
                'birth_lng' => $lng,
                'biography' => $child['note'].' Click Edit to add dates, biography, and upload a portrait.',
                'generation' => 4,
                'branch' => 'paternal',
            ]);

            if (! $existing) {
                $added++;
            }

            Relationship::firstOrCreate([
                'family_tree_id' => $tree->id,
                'person_id' => $jacob->id,
                'related_person_id' => $person->id,
                'type' => Relationship::TYPE_PARENT_CHILD,
            ], ['created_by' => $tree->owner_id]);
        }

        app(TreeGraphService::class)->recalculateGenerations($tree);
        $tree->touch();

        $this->command?->info("Synced Jacob Obande Obeya's children ({$added} added, 36 total under Jacob Obande Obeya).");
    }
}
