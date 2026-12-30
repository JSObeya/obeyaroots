<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('relationships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_tree_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('related_person_id')->constrained('people')->cascadeOnDelete();
            $table->string('type', 20);
            $table->date('marriage_date')->nullable();
            $table->string('marriage_date_approx', 80)->nullable();
            $table->string('marriage_place', 255)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['family_tree_id', 'person_id', 'related_person_id', 'type'], 'rel_unique_edge');
            $table->index(['family_tree_id', 'person_id']);
            $table->index(['family_tree_id', 'related_person_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('relationships');
    }
};
