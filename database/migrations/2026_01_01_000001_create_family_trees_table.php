<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('family_trees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->restrictOnDelete();
            $table->string('name', 160);
            $table->text('description')->nullable();
            $table->string('slug', 180)->unique();
            $table->unsignedBigInteger('root_person_id')->nullable()->index();
            $table->string('visibility', 20)->default('private')->index();
            $table->string('share_token_hash', 64)->nullable()->unique();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('family_trees');
    }
};
