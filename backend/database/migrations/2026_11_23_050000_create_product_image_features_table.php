<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_image_features', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_media_id')->nullable()->constrained('product_media')->nullOnDelete();
            $table->string('provider', 32);
            $table->string('model', 64);
            $table->unsignedSmallInteger('dimensions');
            $table->string('content_hash', 64)->index();
            $table->json('vector');
            $table->timestamp('indexed_at')->nullable();
            $table->timestamps();

            $table->unique(['product_id', 'provider', 'model'], 'product_image_features_product_provider_unique');
            $table->index(['provider', 'model']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_image_features');
    }
};
