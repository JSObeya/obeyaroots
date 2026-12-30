<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin_audit_logs', function (Blueprint $table) {
            $table->string('category', 40)->default('admin')->after('admin_id')->index();
            $table->string('actor_email', 255)->nullable()->after('category')->index();
            $table->string('user_agent', 255)->nullable()->after('ip_address');
            $table->json('metadata')->nullable()->after('user_agent');
        });
    }

    public function down(): void
    {
        Schema::table('admin_audit_logs', function (Blueprint $table) {
            $table->dropColumn(['category', 'actor_email', 'user_agent', 'metadata']);
        });
    }
};
