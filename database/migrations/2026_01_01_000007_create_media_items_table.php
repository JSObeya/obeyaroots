<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_tree_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title', 200);
            $table->text('caption')->nullable();
            $table->string('file_path', 255);
            $table->string('thumbnail_path', 255)->nullable();
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size');
            $table->string('original_filename', 255);
            $table->string('media_type', 20)->default('photo');
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('location', 255)->nullable();
            $table->string('album', 100)->default('General');
            $table->timestamps();

            $table->index(['family_tree_id', 'media_type']);
            $table->index(['family_tree_id', 'album']);
            $table->index(['family_tree_id', 'year']);
        });

        Schema::create('media_person', function (Blueprint $table) {
            $table->id();
            $table->foreignId('media_item_id')->constrained('media_items')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['media_item_id', 'person_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media_person');
        Schema::dropIfExists('media_items');
    }
};
