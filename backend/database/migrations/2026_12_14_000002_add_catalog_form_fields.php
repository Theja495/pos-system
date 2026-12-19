<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('type', 20)->default('main');
            $table->foreignId('parent_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('color', 20)->nullable();
            $table->string('image_path')->nullable();
        });

        Schema::table('products', function (Blueprint $table) {
            $table->boolean('price_change_enabled')->default(true);
            $table->boolean('quantity_change_enabled')->default(false);
            $table->boolean('track_stock')->default(false);
            $table->boolean('is_composite')->default(false);
            $table->boolean('is_combo')->default(false);
            $table->boolean('is_variant')->default(false);
            $table->boolean('is_ingredient')->default(false);
            $table->string('color', 20)->nullable();
            $table->string('image_path')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['price_change_enabled', 'quantity_change_enabled', 'track_stock', 'is_composite', 'is_combo', 'is_variant', 'is_ingredient', 'color', 'image_path']);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropConstrainedForeignId('parent_id');
            $table->dropColumn(['type', 'color', 'image_path']);
        });
    }
};
