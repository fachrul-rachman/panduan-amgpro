<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** WhatsApp Business guide: product tags on gallery photos and the catalog descriptions. Adds only. */
return new class extends Migration
{
    public function up(): void
    {
        // cover | photo | sampul: how the WA Business pages use a category, whatever it is named.
        Schema::table('gallery_categories', function (Blueprint $table) {
            $table->string('role', 10)->nullable()->unique();
        });

        Schema::create('gallery_item_product', function (Blueprint $table) {
            $table->foreignId('gallery_item_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->primary(['gallery_item_id', 'product_id']);
        });

        Schema::create('catalog_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('intro')->default('');
            $table->string('walkway', 20)->default('');
            $table->text('specification')->default('');
            $table->text('extra_info')->default('');
            $table->timestamps();
        });

        // One row: the shared description template.
        Schema::create('catalog_settings', function (Blueprint $table) {
            $table->id();
            $table->text('template')->default('');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('catalog_settings');
        Schema::dropIfExists('catalog_entries');
        Schema::dropIfExists('gallery_item_product');
        Schema::table('gallery_categories', function (Blueprint $table) {
            $table->dropUnique(['role']);
            $table->dropColumn('role');
        });
    }
};
