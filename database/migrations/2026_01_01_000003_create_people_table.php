<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('people', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_tree_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('first_name', 120);
            $table->string('middle_name', 120)->nullable();
            $table->string('last_name', 120)->nullable();
            $table->string('maiden_name', 120)->nullable();
            $table->string('preferred_name', 120)->nullable();
            $table->string('gender', 40)->nullable();
            $table->date('birth_date')->nullable();
            $table->string('birth_date_approx', 80)->nullable();
            $table->string('birth_place', 255)->nullable();
            $table->decimal('birth_lat', 10, 7)->nullable();
            $table->decimal('birth_lng', 10, 7)->nullable();
            $table->date('death_date')->nullable();
            $table->string('death_date_approx', 80)->nullable();
            $table->string('death_place', 255)->nullable();
            $table->decimal('death_lat', 10, 7)->nullable();
            $table->decimal('death_lng', 10, 7)->nullable();
            $table->boolean('is_living')->nullable();
            $table->string('occupation', 180)->nullable();
            $table->text('biography')->nullable();
            $table->string('portrait_path', 255)->nullable();
            $table->string('portrait_thumb_path', 255)->nullable();
            $table->integer('generation')->default(0);
            $table->string('branch', 20)->default('other');
            $table->timestamps();

            $table->index(['family_tree_id', 'last_name', 'first_name']);
            $table->index(['family_tree_id', 'generation']);
            $table->index(['family_tree_id', 'branch']);
        });

        Schema::table('family_trees', function (Blueprint $table) {
            $table->foreign('root_person_id')
                ->references('id')
                ->on('people')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('family_trees', function (Blueprint $table) {
            $table->dropForeign(['root_person_id']);
        });

        Schema::dropIfExists('people');
    }
};
