<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('additional_services', function (Blueprint $table) {
            $table->string('kind')->default('other');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE promotion_periods ADD CONSTRAINT promotion_periods_valid_dates CHECK (starts_at <= ends_at)');
            DB::statement("ALTER TABLE promotion_periods ADD CONSTRAINT promotion_periods_no_overlap EXCLUDE USING gist (daterange(starts_at, ends_at, '[]') WITH &&)");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE promotion_periods DROP CONSTRAINT promotion_periods_no_overlap, DROP CONSTRAINT promotion_periods_valid_dates');
        }

        Schema::table('additional_services', function (Blueprint $table) {
            $table->dropColumn('kind');
        });
    }
};
