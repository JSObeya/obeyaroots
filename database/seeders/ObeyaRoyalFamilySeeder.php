<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\Story;
use App\Models\User;
use App\Services\TreeGraphService;
use Illuminate\Database\Seeder;

class ObeyaRoyalFamilySeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::where('email', 'jsobeya@gmail.com')->first()
            ?? User::where('is_superadmin', true)->first()
            ?? User::first();

        if (! $owner) {
            $this->command?->error('No user found to own the Obeya Royal Family Tree.');

            return;
        }

        // Idempotent: avoid duplicating if already seeded
        if (FamilyTree::where('name', 'Obeya Royal Family Tree')->exists()) {
            $this->command?->info('Obeya Royal Family Tree already exists.');

            return;
        }

        $oklenyi = 'Oklenyi, Okpoga District, Okpokwu LGA, Benue State, Nigeria';
        $okpokwu = 'Okpokwu LGA, Benue State, Nigeria';
        $oklenyiLat = 7.0394;
        $oklenyiLng = 7.8139;

        $tree = FamilyTree::create([
            'owner_id' => $owner->id,
            'name' => 'Obeya Royal Family Tree',
            'description' => 'Official genealogy and heritage archive of the Obeya Royal Family — predominantly found in Okpokwu LGA of Benue State, with ancestral roots in Oklenyi, Okpoga District, beginning from Ugada.',
            'slug' => FamilyTree::generateUniqueSlug('Obeya Royal Family Tree'),
            'visibility' => FamilyTree::VISIBILITY_PRIVATE,
            'allow_registered_view' => true,
        ]);

        $tree->members()->syncWithoutDetaching([
            $owner->id => ['role' => FamilyTree::ROLE_OWNER, 'invited_by' => $owner->id],
        ]);

        $addParentChild = function (Person $parent, Person $child) use ($tree, $owner) {
            Relationship::firstOrCreate([
                'family_tree_id' => $tree->id,
                'person_id' => $parent->id,
                'related_person_id' => $child->id,
                'type' => Relationship::TYPE_PARENT_CHILD,
            ], ['created_by' => $owner->id]);
        };

        // Generation 0 — Root Man: Ugada
        $ugada = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Ugada',
            'gender' => 'Male',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'is_living' => false,
            'occupation' => 'Royal Patriarch',
            'biography' => 'Founding root ancestor of the Obeya Royal Family, with roots in Oklenyi, Okpoga District, Okpokwu LGA, Benue State. Click Edit to add dates, full history, and portrait.',
            'generation' => 0,
            'branch' => 'root',
        ]);

        $tree->update(['root_person_id' => $ugada->id]);

        // Generation 1 — Abah Ugada and Siblings
        $abahUgada = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Abah',
            'last_name' => 'Ugada',
            'gender' => 'Male',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'is_living' => false,
            'biography' => 'Son of Ugada and father of Obeya Abah. Click Edit to add dates, biography, and upload a portrait.',
            'generation' => 1,
            'branch' => 'root',
        ]);

        $abahSib1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 1',
            'last_name' => 'Ugada',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Editable placeholder for a sibling of Abah Ugada. Click Edit to update name, dates, and upload a portrait.',
            'generation' => 1,
            'branch' => 'paternal',
        ]);

        $abahSib2 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 2',
            'last_name' => 'Ugada',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Editable placeholder for a sibling of Abah Ugada. Click Edit to update name, dates, and upload a portrait.',
            'generation' => 1,
            'branch' => 'paternal',
        ]);

        foreach ([$abahUgada, $abahSib1, $abahSib2] as $child) {
            $addParentChild($ugada, $child);
        }

        // Generation 2 — Obeya Abah and Siblings
        $obeyaAbah = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Obeya',
            'last_name' => 'Abah',
            'gender' => 'Male',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'is_living' => false,
            'biography' => 'Son of Abah Ugada and patriarch of the Obeya Royal Family line. Click Edit to add dates, history, and upload a portrait.',
            'generation' => 2,
            'branch' => 'root',
        ]);

        $obeyaSib1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 1',
            'last_name' => 'Abah',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Editable placeholder for a sibling of Obeya Abah. Click Edit to update name, dates, and upload a portrait.',
            'generation' => 2,
            'branch' => 'paternal',
        ]);

        $obeyaSib2 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 2',
            'last_name' => 'Abah',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Editable placeholder for a sibling of Obeya Abah. Click Edit to update name, dates, and upload a portrait.',
            'generation' => 2,
            'branch' => 'paternal',
        ]);

        foreach ([$obeyaAbah, $obeyaSib1, $obeyaSib2] as $child) {
            $addParentChild($abahUgada, $child);
        }

        // Generation 3 — Sunday Obeya and Siblings
        $sundayObeya = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sunday',
            'last_name' => 'Obeya',
            'gender' => 'Male',
            'birth_place' => $oklenyi,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Son of Obeya Abah and father of Jonnie Sunday Obeya. Click Edit to update dates, living status, biography, and upload a portrait.',
            'generation' => 3,
            'branch' => 'root',
        ]);

        $sundaySib1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 1',
            'last_name' => 'Obeya',
            'birth_place' => $okpokwu,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Editable placeholder for a sibling of Sunday Obeya. Click Edit to update name, dates, and upload a portrait.',
            'generation' => 3,
            'branch' => 'paternal',
        ]);

        $sundaySib2 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 2',
            'last_name' => 'Obeya',
            'birth_place' => $okpokwu,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'biography' => 'Editable placeholder for a sibling of Sunday Obeya. Click Edit to update name, dates, and upload a portrait.',
            'generation' => 3,
            'branch' => 'paternal',
        ]);

        foreach ([$sundayObeya, $sundaySib1, $sundaySib2] as $child) {
            $addParentChild($obeyaAbah, $child);
        }

        // Generation 4 — Jonnie Sunday Obeya and Siblings
        $jonnieObeya = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Jonnie',
            'middle_name' => 'Sunday',
            'last_name' => 'Obeya',
            'gender' => 'Male',
            'birth_place' => $okpokwu,
            'birth_lat' => $oklenyiLat,
            'birth_lng' => $oklenyiLng,
            'is_living' => true,
            'biography' => 'Son of Sunday Obeya. Click Edit to update full details and upload a portrait.',
            'generation' => 4,
            'branch' => 'root',
        ]);

        $jonnieSib1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 1',
            'middle_name' => 'Sunday',
            'last_name' => 'Obeya',
            'birth_place' => $okpokwu,
            'is_living' => true,
            'biography' => 'Editable placeholder for a sibling of Jonnie Sunday Obeya. Click Edit to enter full name, dates, and upload a portrait.',
            'generation' => 4,
            'branch' => 'root',
        ]);

        $jonnieSib2 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Sibling 2',
            'middle_name' => 'Sunday',
            'last_name' => 'Obeya',
            'birth_place' => $okpokwu,
            'is_living' => true,
            'biography' => 'Editable placeholder for a sibling of Jonnie Sunday Obeya. Click Edit to enter full name, dates, and upload a portrait.',
            'generation' => 4,
            'branch' => 'root',
        ]);

        foreach ([$jonnieObeya, $jonnieSib1, $jonnieSib2] as $child) {
            $addParentChild($sundayObeya, $child);
        }

        // Generation 5 — Children of Jonnie Sunday Obeya and Siblings
        $jonnieChild1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Child 1',
            'last_name' => 'Obeya',
            'is_living' => true,
            'biography' => 'Editable placeholder for a child of Jonnie Sunday Obeya. Click Edit to update name, birth details, and upload a portrait.',
            'generation' => 5,
            'branch' => 'root',
        ]);

        $jonnieChild2 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Child 2',
            'last_name' => 'Obeya',
            'is_living' => true,
            'biography' => 'Editable placeholder for a child of Jonnie Sunday Obeya. Click Edit to update name, birth details, and upload a portrait.',
            'generation' => 5,
            'branch' => 'root',
        ]);

        $sib1Child1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Child 1',
            'last_name' => 'Obeya',
            'is_living' => true,
            'biography' => 'Editable placeholder for a child of Sibling 1 (Sunday Obeya line). Click Edit to update name and upload a portrait.',
            'generation' => 5,
            'branch' => 'root',
        ]);

        $sib2Child1 = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Child 1',
            'last_name' => 'Obeya',
            'is_living' => true,
            'biography' => 'Editable placeholder for a child of Sibling 2 (Sunday Obeya line). Click Edit to update name and upload a portrait.',
            'generation' => 5,
            'branch' => 'root',
        ]);

        $addParentChild($jonnieObeya, $jonnieChild1);
        $addParentChild($jonnieObeya, $jonnieChild2);
        $addParentChild($jonnieSib1, $sib1Child1);
        $addParentChild($jonnieSib2, $sib2Child1);

        app(TreeGraphService::class)->recalculateGenerations($tree);

        // Founding heritage milestone & story
        LifeEvent::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'person_id' => $ugada->id,
            'title' => 'Ancestral Roots in Oklenyi, Okpoga District',
            'event_type' => 'milestone',
            'location' => $oklenyi,
            'latitude' => $oklenyiLat,
            'longitude' => $oklenyiLng,
            'description' => 'The Obeya Royal Family traces its origin to Oklenyi in Okpoga District, Okpokwu LGA of Benue State, Nigeria.',
        ]);

        Story::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'person_id' => $ugada->id,
            'author_name' => $owner->name,
            'title' => 'Roots of the Obeya Royal Family',
            'content' => 'The Obeya Royal Family is predominantly found in Okpokwu Local Government Area of Benue State, Nigeria, with deep ancestral roots in Oklenyi, Okpoga District. This living archive begins with our root patriarch Ugada and preserves every branch, portrait, and memory for generations to come.',
        ]);
    }
}
