<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quick_reply_topics', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('prompt');
            $table->text('message_1');
            $table->text('message_2');
            $table->unsignedInteger('position')->index();
            $table->timestamps();
        });

        Schema::create('faq_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->unsignedInteger('position')->index();
            $table->timestamps();
        });

        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('faq_category_id')->constrained()->restrictOnDelete();
            $table->string('question', 500)->unique();
            $table->text('answer');
            $table->unsignedInteger('position')->index();
            $table->timestamps();
        });

        Schema::create('important_links', function (Blueprint $table) {
            $table->id();
            $table->string('label', 150);
            $table->string('url', 2048);
            $table->unsignedInteger('position')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('important_links');
        Schema::dropIfExists('faqs');
        Schema::dropIfExists('faq_categories');
        Schema::dropIfExists('quick_reply_topics');
    }
};
