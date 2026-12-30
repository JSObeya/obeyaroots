<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('life_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_tree_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->string('title', 180);
            $table->string('event_type', 30);
            $table->date('event_date')->nullable();
            $table->unsignedSmallInteger('event_year')->nullable();
            $table->string('date_approx', 80)->nullable();
            $table->string('location', 255)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index(['family_tree_id', 'event_type']);
            $table->index(['family_tree_id', 'person_id']);
            $table->index(['family_tree_id', 'event_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('life_events');
    }
};
