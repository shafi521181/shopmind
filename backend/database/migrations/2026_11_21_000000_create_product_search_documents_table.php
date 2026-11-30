<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_search_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained('products')->cascadeOnDelete();
            $table->string('title');
            $table->string('normalized_title');
            $table->text('searchable_text');
            $table->char('content_hash', 64);
            $table->unsignedInteger('document_version')->default(1);
            $table->timestamp('source_updated_at')->nullable();
            $table->timestamp('indexed_at');
            $table->timestamps();

            $table->index('normalized_title');
            $table->index('source_updated_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_search_documents');
    }
};
