<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipping_methods', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('label', 120);
            $table->boolean('enabled')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('shipping_zones', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 120);
            // division | district | wildcard — deterministic specificity: district > division > wildcard
            $table->string('match_type', 32);
            $table->string('match_value', 120);
            $table->unsignedInteger('priority')->default(100);
            $table->boolean('enabled')->default(true);
            $table->timestamps();

            $table->index(['enabled', 'match_type', 'match_value']);
        });

        Schema::create('shipping_zone_rates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('shipping_zone_id')->constrained('shipping_zones')->cascadeOnDelete();
            $table->string('method_code', 64);
            $table->unsignedInteger('amount_minor');
            $table->boolean('enabled')->default(true);
            $table->timestamps();

            $table->unique(['shipping_zone_id', 'method_code']);
            $table->index(['method_code', 'enabled']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipping_zone_rates');
        Schema::dropIfExists('shipping_zones');
        Schema::dropIfExists('shipping_methods');
    }
};
