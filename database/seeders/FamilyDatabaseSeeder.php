<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\Story;
use App\Models\User;
use App\Services\TreeGraphService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class FamilyDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('Refusing to run FamilyDatabaseSeeder in production.');

            return;
        }

        $superadmin = User::firstOrCreate(
            ['email' => 'admin@lineage.test'],
            ['name' => 'Platform Superadmin', 'password' => Hash::make('password'), 'is_superadmin' => true]
        );
        if (! $superadmin->is_superadmin) {
            $superadmin->update(['is_superadmin' => true]);
        }

        $owner = User::firstOrCreate(
            ['email' => 'elena@lineage.test'],
            ['name' => 'Elena Mercer-Okafor', 'password' => Hash::make('password')]
        );

        $sibling = User::firstOrCreate(
            ['email' => 'marcus@lineage.test'],
            ['name' => 'Marcus Okafor', 'password' => Hash::make('password')]
        );

        // First Family Tree: Obeya Abah -> Sunday Obeya -> Jonnie Sunday Obeya
        $obeyaTree = FamilyTree::create([
            'owner_id' => $superadmin->id,
            'name' => 'The Obeya Family Tree',
            'description' => 'Three generations from Obeya Abah to Sunday Obeya to Jonnie Sunday Obeya.',
            'slug' => FamilyTree::generateUniqueSlug('The Obeya Family Tree'),
            'visibility' => FamilyTree::VISIBILITY_PRIVATE,
        ]);

        $obeyaTree->members()->attach($superadmin->id, ['role' => FamilyTree::ROLE_OWNER, 'invited_by' => $superadmin->id]);
        $obeyaTree->members()->attach($owner->id, ['role' => FamilyTree::ROLE_EDITOR, 'invited_by' => $superadmin->id]);
        $obeyaTree->members()->attach($sibling->id, ['role' => FamilyTree::ROLE_EDITOR, 'invited_by' => $superadmin->id]);

        $obeyaAbah = Person::create([
            'family_tree_id' => $obeyaTree->id,
            'created_by' => $superadmin->id,
            'first_name' => 'Obeya',
            'last_name' => 'Abah',
            'gender' => 'Male',
            'generation' => 0,
            'branch' => 'root',
        ]);

        $sundayObeya = Person::create([
            'family_tree_id' => $obeyaTree->id,
            'created_by' => $superadmin->id,
            'first_name' => 'Sunday',
            'last_name' => 'Obeya',
            'gender' => 'Male',
            'generation' => 1,
            'branch' => 'root',
        ]);

        $jonnieObeya = Person::create([
            'family_tree_id' => $obeyaTree->id,
            'created_by' => $superadmin->id,
            'first_name' => 'Jonnie',
            'middle_name' => 'Sunday',
            'last_name' => 'Obeya',
            'gender' => 'Male',
            'is_living' => true,
            'generation' => 2,
            'branch' => 'root',
        ]);

        $obeyaTree->update(['root_person_id' => $obeyaAbah->id]);

        Relationship::create([
            'family_tree_id' => $obeyaTree->id,
            'created_by' => $superadmin->id,
            'person_id' => $obeyaAbah->id,
            'related_person_id' => $sundayObeya->id,
            'type' => Relationship::TYPE_PARENT_CHILD,
        ]);

        Relationship::create([
            'family_tree_id' => $obeyaTree->id,
            'created_by' => $superadmin->id,
            'person_id' => $sundayObeya->id,
            'related_person_id' => $jonnieObeya->id,
            'type' => Relationship::TYPE_PARENT_CHILD,
        ]);

        app(TreeGraphService::class)->recalculateGenerations($obeyaTree);

        // Tree 2: 4-generation fictional family (18 people)
        $tree = FamilyTree::create([
            'owner_id' => $owner->id,
            'name' => 'The Mercer–Okafor Heritage',
            'description' => 'Four generations spanning Lagos, Dublin, London, Toronto, and Boston.',
            'slug' => FamilyTree::generateUniqueSlug('The Mercer–Okafor Heritage'),
            'visibility' => FamilyTree::VISIBILITY_PRIVATE,
        ]);

        $tree->members()->attach($owner->id, ['role' => FamilyTree::ROLE_OWNER, 'invited_by' => $owner->id]);
        $tree->members()->attach($sibling->id, ['role' => FamilyTree::ROLE_EDITOR, 'invited_by' => $owner->id]);

        $p = [];

        // Generation -2 (Great-Grandparents / Grandparents relative to root)
        $p['samuel'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Samuel',
            'last_name' => 'Okafor',
            'gender' => 'Male',
            'birth_date_approx' => 'c. 1912',
            'birth_place' => 'Enugu, Nigeria',
            'birth_lat' => 6.4584,
            'birth_lng' => 7.5464,
            'death_date' => '1991-08-14',
            'death_place' => 'Lagos, Nigeria',
            'is_living' => false,
            'occupation' => 'Railway Engineer',
            'biography' => 'Samuel worked on the eastern railway lines before relocating his family to Lagos in 1948.',
            'generation' => -2,
            'branch' => 'paternal',
        ]);

        $p['grace'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Grace',
            'last_name' => 'Okafor',
            'maiden_name' => 'Nwosu',
            'preferred_name' => 'Mama Grace',
            'gender' => 'Female',
            'birth_date_approx' => 'c. 1916',
            'birth_place' => 'Onitsha, Nigeria',
            'birth_lat' => 6.1498,
            'birth_lng' => 6.7857,
            'death_date' => '2002-03-22',
            'death_place' => 'Lagos, Nigeria',
            'is_living' => false,
            'occupation' => 'Textile Merchant',
            'biography' => 'Known across Surulere for her indigo cloth trade and Sunday storytelling.',
            'generation' => -2,
            'branch' => 'paternal',
        ]);

        $p['arthur'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Arthur',
            'middle_name' => 'James',
            'last_name' => 'Mercer',
            'gender' => 'Male',
            'birth_date' => '1918-05-09',
            'birth_place' => 'Cork, Ireland',
            'birth_lat' => 51.8985,
            'birth_lng' => -8.4756,
            'death_date' => '1995-11-30',
            'death_place' => 'London, United Kingdom',
            'is_living' => false,
            'occupation' => 'Shipwright & Naval Reservist',
            'biography' => 'Served in the merchant marine during the 1940s before settling in Greenwich, London.',
            'generation' => -2,
            'branch' => 'maternal',
        ]);

        $p['clara'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Clara',
            'last_name' => 'Mercer',
            'maiden_name' => 'Byrne',
            'gender' => 'Female',
            'birth_date' => '1921-09-17',
            'birth_place' => 'Dublin, Ireland',
            'birth_lat' => 53.3498,
            'birth_lng' => -6.2603,
            'death_date' => '2008-01-12',
            'death_place' => 'London, United Kingdom',
            'is_living' => false,
            'occupation' => 'Botanical Illustrator',
            'biography' => 'Painted watercolors of coastal wildflowers and kept meticulous family photo albums.',
            'generation' => -2,
            'branch' => 'maternal',
        ]);

        // Generation -1 (Parents, Aunts, Uncles)
        $p['david'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'David',
            'middle_name' => 'Chukwuma',
            'last_name' => 'Okafor',
            'gender' => 'Male',
            'birth_date' => '1949-04-12',
            'birth_place' => 'Lagos, Nigeria',
            'birth_lat' => 6.5244,
            'birth_lng' => 3.3792,
            'is_living' => true,
            'occupation' => 'Civil Architect',
            'biography' => 'Studied architecture in London in 1971, where he met Margaret Mercer.',
            'generation' => -1,
            'branch' => 'paternal',
        ]);

        $p['ngozi'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Ngozi',
            'last_name' => 'Adeyemi',
            'maiden_name' => 'Okafor',
            'gender' => 'Female',
            'birth_date' => '1952-10-03',
            'birth_place' => 'Lagos, Nigeria',
            'birth_lat' => 6.5244,
            'birth_lng' => 3.3792,
            'is_living' => true,
            'occupation' => 'Pediatrician',
            'generation' => -1,
            'branch' => 'paternal',
        ]);

        $p['femi'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Femi',
            'last_name' => 'Adeyemi',
            'gender' => 'Male',
            'birth_date' => '1950-07-19',
            'birth_place' => 'Ibadan, Nigeria',
            'birth_lat' => 7.3775,
            'birth_lng' => 3.9470,
            'is_living' => true,
            'occupation' => 'Historian',
            'generation' => -1,
            'branch' => 'paternal',
        ]);

        $p['margaret'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Margaret',
            'last_name' => 'Okafor',
            'maiden_name' => 'Mercer',
            'preferred_name' => 'Maggie',
            'gender' => 'Female',
            'birth_date' => '1951-02-25',
            'birth_place' => 'London, United Kingdom',
            'birth_lat' => 51.5072,
            'birth_lng' => -0.1276,
            'is_living' => true,
            'occupation' => 'Music Educator',
            'biography' => 'Taught conservatory piano in London and later Toronto.',
            'generation' => -1,
            'branch' => 'maternal',
        ]);

        $p['thomas'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Thomas',
            'last_name' => 'Mercer',
            'gender' => 'Male',
            'birth_date' => '1954-06-11',
            'birth_place' => 'London, United Kingdom',
            'birth_lat' => 51.5072,
            'birth_lng' => -0.1276,
            'is_living' => true,
            'occupation' => 'Marine Biologist',
            'generation' => -1,
            'branch' => 'maternal',
        ]);

        // Generation 0 (Root, Siblings, Cousins, Spouses)
        $p['elena'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Elena',
            'last_name' => 'Mercer-Okafor',
            'gender' => 'Female',
            'birth_date' => '1980-08-18',
            'birth_place' => 'London, United Kingdom',
            'birth_lat' => 51.5072,
            'birth_lng' => -0.1276,
            'is_living' => true,
            'occupation' => 'Archivist & Designer',
            'biography' => 'Curates the Mercer–Okafor family archive from Toronto.',
            'generation' => 0,
            'branch' => 'root',
        ]);

        $p['daniel'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Daniel',
            'last_name' => 'Chen',
            'gender' => 'Male',
            'birth_date' => '1979-11-04',
            'birth_place' => 'Toronto, Canada',
            'birth_lat' => 43.6532,
            'birth_lng' => -79.3832,
            'is_living' => true,
            'occupation' => 'Urban Planner',
            'generation' => 0,
            'branch' => 'root',
        ]);

        $p['marcus'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Marcus',
            'last_name' => 'Okafor',
            'gender' => 'Male',
            'birth_date' => '1983-03-27',
            'birth_place' => 'Toronto, Canada',
            'birth_lat' => 43.6532,
            'birth_lng' => -79.3832,
            'is_living' => true,
            'occupation' => 'Documentary Filmmaker',
            'generation' => 0,
            'branch' => 'root',
        ]);

        $p['amina'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Amina',
            'last_name' => 'Okafor',
            'maiden_name' => 'Bello',
            'gender' => 'Female',
            'birth_date' => '1985-09-14',
            'birth_place' => 'Abuja, Nigeria',
            'birth_lat' => 9.0765,
            'birth_lng' => 7.3986,
            'is_living' => true,
            'occupation' => 'Journalist',
            'generation' => 0,
            'branch' => 'root',
        ]);

        $p['tunde'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Tunde',
            'last_name' => 'Adeyemi',
            'gender' => 'Male',
            'birth_date' => '1981-12-09',
            'birth_place' => 'Lagos, Nigeria',
            'birth_lat' => 6.5244,
            'birth_lng' => 3.3792,
            'is_living' => true,
            'occupation' => 'Renewable Energy Engineer',
            'generation' => 0,
            'branch' => 'paternal',
        ]);

        $p['hannah'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Hannah',
            'last_name' => 'Mercer',
            'gender' => 'Female',
            'birth_date' => '1986-05-21',
            'birth_place' => 'Boston, United States',
            'birth_lat' => 42.3601,
            'birth_lng' => -71.0589,
            'is_living' => null, // Explicitly unknown living status for testing honest display
            'occupation' => 'Oceanographer',
            'generation' => 0,
            'branch' => 'maternal',
        ]);

        // Generation +1 (Children)
        $p['maya'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Maya',
            'last_name' => 'Chen-Okafor',
            'gender' => 'Female',
            'birth_date' => '2011-04-06',
            'birth_place' => 'Toronto, Canada',
            'birth_lat' => 43.6532,
            'birth_lng' => -79.3832,
            'is_living' => true,
            'generation' => 1,
            'branch' => 'root',
        ]);

        $p['leo'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Leo',
            'last_name' => 'Chen-Okafor',
            'gender' => 'Male',
            'birth_date' => '2014-09-29',
            'birth_place' => 'Toronto, Canada',
            'birth_lat' => 43.6532,
            'birth_lng' => -79.3832,
            'is_living' => true,
            'generation' => 1,
            'branch' => 'root',
        ]);

        $p['zara'] = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Zara',
            'last_name' => 'Okafor',
            'gender' => 'Female',
            'birth_date' => '2016-07-15',
            'birth_place' => 'London, United Kingdom',
            'birth_lat' => 51.5072,
            'birth_lng' => -0.1276,
            'is_living' => true,
            'generation' => 1,
            'branch' => 'root',
        ]);

        $tree->update(['root_person_id' => $p['elena']->id]);

        // Helper for relationships
        $addSpouse = function (Person $a, Person $b, ?string $date = null, ?string $approx = null, ?string $place = null) use ($tree, $owner) {
            Relationship::create([
                'family_tree_id' => $tree->id,
                'created_by' => $owner->id,
                'person_id' => min($a->id, $b->id),
                'related_person_id' => max($a->id, $b->id),
                'type' => Relationship::TYPE_SPOUSE,
                'marriage_date' => $date,
                'marriage_date_approx' => $approx,
                'marriage_place' => $place,
            ]);
        };

        $addParentChild = function (Person $parent, Person $child) use ($tree, $owner) {
            Relationship::create([
                'family_tree_id' => $tree->id,
                'created_by' => $owner->id,
                'person_id' => $parent->id,
                'related_person_id' => $child->id,
                'type' => Relationship::TYPE_PARENT_CHILD,
            ]);
        };

        // Spouses
        $addSpouse($p['samuel'], $p['grace'], null, 'c. 1941', 'Onitsha, Nigeria');
        $addSpouse($p['arthur'], $p['clara'], '1947-06-14', null, 'Dublin, Ireland');
        $addSpouse($p['david'], $p['margaret'], '1976-09-18', null, 'London, United Kingdom');
        $addSpouse($p['ngozi'], $p['femi'], '1978-12-20', null, 'Lagos, Nigeria');
        $addSpouse($p['elena'], $p['daniel'], '2008-06-21', null, 'Toronto, Canada');
        $addSpouse($p['marcus'], $p['amina'], '2013-08-10', null, 'London, United Kingdom');

        // Parent -> Child
        foreach ([$p['david'], $p['ngozi']] as $child) {
            $addParentChild($p['samuel'], $child);
            $addParentChild($p['grace'], $child);
        }
        foreach ([$p['margaret'], $p['thomas']] as $child) {
            $addParentChild($p['arthur'], $child);
            $addParentChild($p['clara'], $child);
        }
        foreach ([$p['elena'], $p['marcus']] as $child) {
            $addParentChild($p['david'], $child);
            $addParentChild($p['margaret'], $child);
        }
        $addParentChild($p['ngozi'], $p['tunde']);
        $addParentChild($p['femi'], $p['tunde']);
        $addParentChild($p['thomas'], $p['hannah']);
        foreach ([$p['maya'], $p['leo']] as $child) {
            $addParentChild($p['elena'], $child);
            $addParentChild($p['daniel'], $child);
        }
        $addParentChild($p['marcus'], $p['zara']);
        $addParentChild($p['amina'], $p['zara']);

        app(TreeGraphService::class)->recalculateGenerations($tree);

        // Life Events (all event types + multi-country migrations + undated record)
        $events = [
            [$p['samuel'], 'Relocated to Lagos Railway Quarters', 'migration', '1948-05-01', 1948, null, 'Lagos, Nigeria', 6.5244, 3.3792, 'Assigned to lead track maintenance in Ebute Metta.'],
            [$p['arthur'], 'Merchant Marine Atlantic Service', 'military', null, 1942, '1942–1945', 'Liverpool, United Kingdom', 53.4084, -2.9916, 'Served aboard supply convoys across the North Atlantic.'],
            [$p['arthur'], 'Settled in Greenwich, London', 'migration', '1948-09-12', 1948, null, 'London, United Kingdom', 51.5072, -0.1276, 'Moved with Clara to work at the Thames shipyards.'],
            [$p['david'], 'Moved to London for Architecture Studies', 'migration', '1971-09-04', 1971, null, 'London, United Kingdom', 51.5072, -0.1276, 'Enrolled at the Architectural Association School.'],
            [$p['david'], 'Graduated in Civil Architecture', 'education', '1975-06-20', 1975, null, 'London, United Kingdom', 51.5072, -0.1276, 'Completed honours thesis on tropical passive cooling.'],
            [$p['david'], 'Relocated Family to Toronto', 'migration', '1982-04-15', 1982, null, 'Toronto, Canada', 43.6532, -79.3832, 'Joined an urban civic design practice in Ontario.'],
            [$p['thomas'], 'Relocated to Woods Hole & Boston', 'migration', '1980-08-01', 1980, null, 'Boston, United States', 42.3601, -71.0589, 'Accepted a marine research fellowship in Massachusetts.'],
            [$p['margaret'], 'Founded Youth Piano Collective', 'career', '1988-10-01', 1988, null, 'Toronto, Canada', 43.6532, -79.3832, 'Established a community music school.'],
            [$p['elena'], 'Completed Master of Archival Studies', 'education', '2005-06-10', 2005, null, 'Toronto, Canada', 43.6532, -79.3832, null],
            [$p['marcus'], 'Moved to London for Film Production', 'migration', '2009-02-14', 2009, null, 'London, United Kingdom', 51.5072, -0.1276, 'Directed his first heritage documentary series.'],
            [$p['grace'], 'Golden Jubilee Community Honour', 'milestone', null, null, null, 'Lagos, Nigeria', null, null, 'Honoured by the local weavers guild (exact year unrecorded).'],
        ];

        foreach ($events as [$person, $title, $type, $date, $year, $approx, $loc, $lat, $lng, $desc]) {
            LifeEvent::create([
                'family_tree_id' => $tree->id,
                'created_by' => $owner->id,
                'person_id' => $person->id,
                'title' => $title,
                'event_type' => $type,
                'event_date' => $date,
                'event_year' => $year,
                'date_approx' => $approx,
                'location' => $loc,
                'latitude' => $lat,
                'longitude' => $lng,
                'description' => $desc,
            ]);
        }

        // Stories
        Story::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'person_id' => $p['grace']->id,
            'author_name' => 'David Okafor',
            'title' => 'Sunday evenings on the veranda in Surulere',
            'content' => "Every Sunday after the rain cooled the street, Mama Grace would spread fresh indigo cloth to dry and recount how Samuel proposed near the Niger ferry crossing. She insisted every grandchild learn both Igbo proverbs and careful handwriting.",
        ]);

        Story::create([
            'family_tree_id' => $tree->id,
            'created_by' => $sibling->id,
            'person_id' => $p['clara']->id,
            'author_name' => 'Marcus Okafor',
            'title' => 'Grandma Clara’s pressed flower sketchbook',
            'content' => "We discovered Clara’s 1947 Dublin sketchbook inside a cedar trunk in London. Between dried sea-thrift blossoms were pencil notes documenting the day she and Arthur boarded the ferry to Holyhead.",
        ]);

        // Generate synthetic sample media assets (100% locally generated via GD & minimal PDF)
        $mediaDir = "lineage/trees/{$tree->id}/media";
        Storage::disk('local')->makeDirectory($mediaDir);

        $photo1 = $this->generateSampleJpeg($mediaDir.'/sample_wedding_1976.jpg', 'David & Margaret · London 1976', [42, 71, 56]);
        $photo2 = $this->generateSampleJpeg($mediaDir.'/sample_reunion_2015.jpg', 'Toronto Family Gathering · 2015', [184, 146, 74]);
        $pdfPath = $mediaDir.'/sample_sketchbook_notes.pdf';
        Storage::disk('local')->put($pdfPath, $this->generateMinimalPdf('Clara Byrne Mercer - Archival Notes 1947'));

        $m1 = MediaItem::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'title' => 'David & Margaret Wedding Portrait',
            'caption' => 'Taken outside the registry hall in Greenwich, September 1976.',
            'file_path' => $photo1,
            'thumbnail_path' => $photo1,
            'mime_type' => 'image/jpeg',
            'file_size' => Storage::disk('local')->size($photo1),
            'original_filename' => 'wedding_1976.jpg',
            'media_type' => 'photo',
            'year' => 1976,
            'location' => 'London, United Kingdom',
            'album' => 'Weddings',
        ]);
        $m1->people()->sync([$p['david']->id, $p['margaret']->id]);

        $m2 = MediaItem::create([
            'family_tree_id' => $tree->id,
            'created_by' => $sibling->id,
            'title' => 'Summer Reunion in High Park',
            'caption' => 'Three generations gathered in Toronto for Elena and Marcus’s summer visit.',
            'file_path' => $photo2,
            'thumbnail_path' => $photo2,
            'mime_type' => 'image/jpeg',
            'file_size' => Storage::disk('local')->size($photo2),
            'original_filename' => 'toronto_reunion_2015.jpg',
            'media_type' => 'photo',
            'year' => 2015,
            'location' => 'Toronto, Canada',
            'album' => 'Reunions',
        ]);
        $m2->people()->sync([$p['elena']->id, $p['marcus']->id, $p['maya']->id, $p['david']->id]);

        $m3 = MediaItem::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'title' => 'Clara Byrne Archival Notebook (PDF)',
            'caption' => 'Digitized transcription of Clara’s 1947 Dublin botanical notes.',
            'file_path' => $pdfPath,
            'thumbnail_path' => null,
            'mime_type' => 'application/pdf',
            'file_size' => Storage::disk('local')->size($pdfPath),
            'original_filename' => 'clara_notes_1947.pdf',
            'media_type' => 'document',
            'year' => 1947,
            'location' => 'Dublin, Ireland',
            'album' => 'Documents',
        ]);
        $m3->people()->sync([$p['clara']->id, $p['arthur']->id]);

        // Tree 2: Second isolated private tree (owned by Elena, NOT shared with Marcus)
        $tree2 = FamilyTree::create([
            'owner_id' => $owner->id,
            'name' => 'The Chen Family Chronicle',
            'description' => 'A separate private tree for Daniel’s side of the family.',
            'slug' => FamilyTree::generateUniqueSlug('The Chen Family Chronicle'),
            'visibility' => FamilyTree::VISIBILITY_PRIVATE,
        ]);
        $tree2->members()->attach($owner->id, ['role' => FamilyTree::ROLE_OWNER, 'invited_by' => $owner->id]);

        $chenRoot = Person::create([
            'family_tree_id' => $tree2->id,
            'created_by' => $owner->id,
            'first_name' => 'Wei',
            'last_name' => 'Chen',
            'birth_date' => '1950-01-15',
            'birth_place' => 'Vancouver, Canada',
            'birth_lat' => 49.2827,
            'birth_lng' => -123.1207,
            'is_living' => true,
            'generation' => 0,
            'branch' => 'root',
        ]);
        $tree2->update(['root_person_id' => $chenRoot->id]);
    }

    /**
     * @param  array{0: int, 1: int, 2: int}  $rgb
     */
    private function generateSampleJpeg(string $relativePath, string $label, array $rgb): string
    {
        $absPath = Storage::disk('local')->path($relativePath);
        if (extension_loaded('gd')) {
            $img = imagecreatetruecolor(800, 540);
            $bg = imagecolorallocate($img, $rgb[0], $rgb[1], $rgb[2]);
            $border = imagecolorallocate($img, 250, 248, 245);
            $text = imagecolorallocate($img, 250, 248, 245);
            imagefill($img, 0, 0, $bg);
            imagerectangle($img, 24, 24, 776, 516, $border);
            imagestring($img, 5, 60, 255, $label, $text);
            imagestring($img, 3, 60, 290, 'Lineage Demo Archive Sample', $text);
            imagejpeg($img, $absPath, 85);
            imagedestroy($img);
        } else {
            Storage::disk('local')->put($relativePath, 'sample-image');
        }

        return $relativePath;
    }

    private function generateMinimalPdf(string $text): string
    {
        $escaped = str_replace(['(', ')'], ['\(', '\)'], $text);

        return "%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
            ."2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
            ."3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n"
            ."4 0 obj << /Length ".(strlen($escaped) + 45)." >> stream\nBT /F1 16 Tf 72 720 Td ({$escaped}) Tj ET\nendstream endobj\n"
            ."5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
            ."xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000360 00000 n \n"
            ."trailer << /Size 6 /Root 1 0 R >>\nstartxref\n430\n%%EOF\n";
    }
}
