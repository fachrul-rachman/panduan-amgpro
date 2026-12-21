<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->unsignedSmallInteger('capacity');
            $table->string('dimensions');
            $table->boolean('cash_only')->default(false);
            $table->string('area_service_type')->nullable();
            $table->timestamps();
        });

        Schema::create('pricelists', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('pricelist_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pricelist_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('booking_fee');
            $table->unsignedBigInteger('cash_normal_price');
            $table->unsignedBigInteger('cash_promo_price');
            $table->unsignedBigInteger('cash_early_price')->nullable();
            $table->unsignedBigInteger('installment_normal_price')->nullable();
            $table->unsignedBigInteger('installment_promo_price')->nullable();
            $table->unsignedBigInteger('down_payment')->nullable();
            $table->unsignedBigInteger('monthly_installment')->nullable();
            $table->unsignedBigInteger('area_service_price')->nullable();
            $table->decimal('discount_rate', 5, 2)->nullable();
            $table->decimal('early_discount_rate', 5, 2)->nullable();
            $table->unique(['pricelist_id', 'product_id']);
            $table->timestamps();
        });

        Schema::create('promotion_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pricelist_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->date('starts_at');
            $table->date('ends_at');
            $table->index(['starts_at', 'ends_at']);
            $table->timestamps();
        });

        Schema::create('additional_services', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->unsignedBigInteger('price');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('additional_services');
        Schema::dropIfExists('promotion_periods');
        Schema::dropIfExists('pricelist_items');
        Schema::dropIfExists('pricelists');
        Schema::dropIfExists('products');
    }
};
