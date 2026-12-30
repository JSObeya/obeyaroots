<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\Story;
use App\Models\User;
use App\Services\TreeBackupService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BackupAndRestoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_archive_export_and_restore_round_trip_and_invalid_import_rejection(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();

        $this->actingAs($owner)->post('/trees', [
            'name' => 'Original Heritage',
            'description' => 'Backup source tree',
            'start_with_me' => true,
            'root_first_name' => 'Elena',
            'root_last_name' => 'Mercer',
        ]);
        $tree = FamilyTree::where('name', 'Original Heritage')->firstOrFail();
        $elena = Person::findOrFail($tree->root_person_id);

        $parent = Person::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'first_name' => 'Arthur',
            'last_name' => 'Mercer',
            'birth_date' => '1950-03-10',
            'birth_place' => 'Cork, Ireland',
            'birth_lat' => 51.8985,
            'birth_lng' => -8.4756,
            'is_living' => true,
        ]);

        Relationship::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'person_id' => $parent->id,
            'related_person_id' => $elena->id,
            'type' => Relationship::TYPE_PARENT_CHILD,
        ]);

        LifeEvent::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'person_id' => $parent->id,
            'title' => 'Moved to London',
            'event_type' => 'migration',
            'event_date' => '1972-09-01',
            'location' => 'London, UK',
            'latitude' => 51.5072,
            'longitude' => -0.1276,
        ]);

        Story::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'person_id' => $parent->id,
            'author_name' => 'Elena',
            'title' => 'Cork Harbour',
            'content' => 'Memories of boats in Cork.',
        ]);

        // Store a real test binary in private storage
        $pdfContent = "%PDF-1.4\n%Test Binary Content 12345\n%%EOF";
        $pdfPath = "lineage/trees/{$tree->id}/media/test.pdf";
        Storage::disk('local')->put($pdfPath, $pdfContent);

        $media = MediaItem::create([
            'family_tree_id' => $tree->id,
            'created_by' => $owner->id,
            'title' => 'Birth Record',
            'file_path' => $pdfPath,
            'mime_type' => 'application/pdf',
            'file_size' => strlen($pdfContent),
            'original_filename' => 'birth_record.pdf',
            'media_type' => 'certificate',
            'year' => 1950,
            'album' => 'Certificates',
        ]);
        $media->people()->sync([$parent->id, $elena->id]);

        // 1. JSON Export contains no sensitive fields
        $jsonPayload = app(TreeBackupService::class)->buildExportPayload($tree);
        $this->assertArrayNotHasKey('share_token_hash', $jsonPayload['tree']);
        $this->assertArrayNotHasKey('collaborators', $jsonPayload);
        $this->assertCount(2, $jsonPayload['people']);

        // 2. Invalid JSON import is rejected and leaves existing data intact
        $badFile = UploadedFile::fake()->createWithContent('bad.json', '{"schema_version":"9.9","people":[]}');
        $this->actingAs($owner)->post('/trees/import/preview', ['backup_file' => $badFile])
            ->assertStatus(422)
            ->assertJsonPath('valid', false);
        $this->assertEquals(1, FamilyTree::count());

        // 3. Create Full ZIP Archive and restore into a separate new private tree
        $zipPath = app(TreeBackupService::class)->createFullArchive($tree);
        $uploadedZip = new UploadedFile($zipPath, 'backup.zip', 'application/zip', null, true);

        $this->actingAs($owner)->post('/trees/import/restore', [
            'backup_file' => $uploadedZip,
            'tree_name' => 'Restored Heritage',
        ])->assertRedirect();

        @unlink($zipPath);

        $restored = FamilyTree::where('name', 'Restored Heritage')->firstOrFail();
        $this->assertNotEquals($tree->id, $restored->id);
        $this->assertEquals(FamilyTree::VISIBILITY_PRIVATE, $restored->visibility);
        $this->assertEquals(2, $restored->people()->count());
        $this->assertEquals(1, $restored->relationships()->count());
        $this->assertEquals(1, $restored->lifeEvents()->count());
        $this->assertEquals(1, $restored->stories()->count());
        $this->assertEquals(1, $restored->mediaItems()->count());

        $restoredMedia = $restored->mediaItems()->with('people')->firstOrFail();
        $this->assertCount(2, $restoredMedia->people);
        $this->assertTrue(Storage::disk('local')->exists($restoredMedia->file_path));
        $this->assertEquals($pdfContent, Storage::disk('local')->get($restoredMedia->file_path));
    }
}
