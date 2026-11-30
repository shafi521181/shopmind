<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('display_name')->nullable();
            $table->string('locale', 16)->default('en');
            $table->string('preferred_currency', 3)->default('BDT');
            $table->date('date_of_birth')->nullable();
            $table->string('gender', 32)->nullable();
            $table->json('preferences')->nullable();
            $table->timestamps();
        });

        Schema::create('addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('label', 64)->nullable(); // home|office
            $table->string('name');
            $table->string('phone', 32);
            $table->string('line1');
            $table->string('line2')->nullable();
            $table->string('area')->nullable();
            $table->string('district');
            $table->string('division');
            $table->string('postal_code', 16)->nullable();
            $table->string('country_code', 2)->default('BD');
            $table->boolean('is_default_shipping')->default(false);
            $table->boolean('is_default_billing')->default(false);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['user_id', 'is_default_shipping']);
        });

        Schema::create('consent_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('purpose', 64); // marketing_email|sms|personalization|terms
            $table->string('status', 32); // granted|revoked
            $table->string('source', 64)->nullable();
            $table->string('policy_version', 32)->nullable();
            $table->timestamp('captured_at');
            $table->timestamps();
            $table->index(['user_id', 'purpose', 'captured_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consent_records');
        Schema::dropIfExists('addresses');
        Schema::dropIfExists('customer_profiles');
    }
};
