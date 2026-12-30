<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('family_trees', function (Blueprint $table) {
            $table->boolean('allow_ancestor_matching')->default(false)->after('share_token_hash')->index();
        });

        Schema::create('ancestor_matches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tree_a_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('person_a_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('tree_b_id')->constrained('family_trees')->cascadeOnDelete();
            $table->foreignId('person_b_id')->constrained('people')->cascadeOnDelete();
            $table->unsignedTinyInteger('confidence_score');
            $table->json('match_reasons');
            $table->string('tree_a_status', 20)->default('pending');
            $table->string('tree_b_status', 20)->default('pending');
            $table->string('status', 20)->default('pending')->index();
            $table->timestamp('connected_at')->nullable();
            $table->timestamps();

            $table->unique(['person_a_id', 'person_b_id'], 'ancestor_match_unique_pair');
            $table->index(['tree_a_id', 'status']);
            $table->index(['tree_b_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ancestor_matches');

        Schema::table('family_trees', function (Blueprint $table) {
            $table->dropColumn('allow_ancestor_matching');
        });
    }
};
