<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->uuid('cart_token')->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('open')->index(); // open|converted|abandoned
            $table->string('currency_code', 3)->default('BDT');
            $table->string('locale', 16)->default('en');
            $table->timestamps();
            $table->softDeletes();
            $table->index(['user_id', 'status']);
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('unit_price_amount_minor'); // snapshot at add time
            $table->string('currency_code', 3)->default('BDT');
            $table->timestamps();
            $table->unique(['cart_id', 'product_variant_id']);
        });

        Schema::create('checkout_sessions', function (Blueprint $table) {
            $table->id();
            $table->uuid('checkout_token')->unique();
            $table->string('idempotency_key')->unique();
            $table->foreignId('cart_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('pending')->index(); // pending|completed|expired|failed
            $table->string('email')->nullable();
            $table->string('phone', 32)->nullable();
            $table->foreignId('shipping_address_id')->nullable()->constrained('addresses')->nullOnDelete();
            $table->string('shipping_method_code', 64)->nullable();
            $table->string('payment_method_code', 64)->nullable();
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('subtotal_amount_minor')->default(0);
            $table->unsignedBigInteger('shipping_amount_minor')->default(0);
            $table->unsignedBigInteger('discount_amount_minor')->default(0);
            $table->unsignedBigInteger('tax_amount_minor')->default(0);
            $table->unsignedBigInteger('total_amount_minor')->default(0);
            $table->json('snapshot')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('checkout_sessions');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
    }
};
