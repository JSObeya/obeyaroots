<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('relationships', function (Blueprint $table) {
            $table->string('status', 20)->nullable()->default('married')->after('type');
            $table->date('end_date')->nullable()->after('marriage_place');
            $table->string('end_date_approx', 80)->nullable()->after('end_date');
        });
    }

    public function down(): void
    {
        Schema::table('relationships', function (Blueprint $table) {
            $table->dropColumn(['status', 'end_date', 'end_date_approx']);
        });
    }
};
