<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gallery_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 60)->unique();
            $table->boolean('is_monthly_promo')->default(false);
            $table->unsignedInteger('position')->index();
            $table->timestamps();
        });

        Schema::create('gallery_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gallery_category_id')->constrained()->restrictOnDelete();
            $table->string('name', 120);
            $table->string('drive_id', 100);
            $table->unsignedInteger('position')->index();
            $table->timestamps();
            $table->unique(['gallery_category_id', 'name']);
            $table->unique(['gallery_category_id', 'drive_id']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('CREATE UNIQUE INDEX gallery_categories_one_monthly_promo ON gallery_categories (is_monthly_promo) WHERE is_monthly_promo');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('gallery_items');
        Schema::dropIfExists('gallery_categories');
    }
};
