<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exchange_rates', function (Blueprint $table) {
            $table->id();
            $table->string('base_currency', 3);
            $table->string('quote_currency', 3);
            // Decimal string of quote major units per 1 base major unit (precision-safe storage).
            $table->decimal('rate', 24, 12);
            $table->string('source', 64); // local_mock|live:<provider>
            $table->timestamp('effective_at');
            $table->timestamp('fetched_at');
            $table->timestamp('expires_at')->nullable()->index();
            $table->boolean('is_mock')->default(true);
            $table->json('meta')->nullable(); // freshness notes; never secrets
            $table->timestamps();

            $table->unique(['base_currency', 'quote_currency']);
            $table->index(['base_currency', 'quote_currency', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exchange_rates');
    }
};
