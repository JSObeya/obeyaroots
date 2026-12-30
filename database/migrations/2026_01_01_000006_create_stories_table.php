<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_tree_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->string('author_name', 160);
            $table->string('title', 200);
            $table->longText('content');
            $table->timestamps();

            $table->index(['family_tree_id', 'person_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stories');
    }
};
