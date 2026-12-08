<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The initial schema is provisioned directly on Supabase before deployment.
        // This guard lets Laravel record the baseline migration without recreating it.
        if (Schema::hasTable('users')) {
            return;
        }

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('email', 180)->unique();
            $table->timestampTz('email_verified_at')->nullable();
            $table->string('password');
            $table->string('role', 30)->default('cashier');
            $table->boolean('is_active')->default(true);
            $table->rememberToken();
            $table->timestampsTz();
        });
        DB::statement("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('owner','admin','manager','cashier'))");

        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('sku', 80)->unique();
            $table->string('barcode', 100)->nullable()->unique();
            $table->string('name', 200);
            $table->text('description')->nullable();
            $table->string('unit', 30)->default('pcs');
            $table->decimal('cost_price', 12, 2)->default(0);
            $table->decimal('selling_price', 12, 2)->default(0);
            $table->decimal('stock_quantity', 14, 3)->default(0);
            $table->decimal('low_stock_level', 14, 3)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();
            $table->index('name');
        });
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_cost_price_check CHECK (cost_price >= 0)');
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_selling_price_check CHECK (selling_price >= 0)');
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_stock_quantity_check CHECK (stock_quantity >= 0)');
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_low_stock_level_check CHECK (low_stock_level >= 0)');

        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 180);
            $table->string('phone', 40)->nullable();
            $table->string('email', 180)->nullable();
            $table->text('address')->nullable();
            $table->text('notes')->nullable();
            $table->timestampsTz();
            $table->index('name');
            $table->index('phone');
        });

        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->text('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        foreach (['users', 'categories', 'products', 'customers', 'personal_access_tokens'] as $table) {
            DB::statement("ALTER TABLE {$table} ENABLE ROW LEVEL SECURITY");
            DB::statement("REVOKE ALL ON TABLE {$table} FROM anon, authenticated");
        }
        DB::statement('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated');
    }

    public function down(): void
    {
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('users');
    }
};
