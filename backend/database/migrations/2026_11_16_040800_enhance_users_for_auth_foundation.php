<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('type', 32)->default('customer')->after('id')->index();
            $table->string('status', 32)->default('active')->after('type')->index();
            $table->string('staff_role', 32)->nullable()->after('status');
            $table->string('phone', 32)->nullable()->unique()->after('email');
            $table->timestamp('phone_verified_at')->nullable()->after('phone');
            $table->timestamp('last_login_at')->nullable()->after('remember_token');
            $table->timestamp('suspended_at')->nullable()->after('last_login_at');
            $table->string('suspension_reason')->nullable()->after('suspended_at');
            $table->uuid('session_version')->nullable()->after('suspension_reason');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'type',
                'status',
                'staff_role',
                'phone',
                'phone_verified_at',
                'last_login_at',
                'suspended_at',
                'suspension_reason',
                'session_version',
            ]);
        });
    }
};
