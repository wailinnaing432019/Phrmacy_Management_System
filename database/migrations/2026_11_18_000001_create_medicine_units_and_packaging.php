<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('medicines', 'base_unit')) {
            Schema::table('medicines', function (Blueprint $table) {
                $table->string('base_unit')->default('Piece')->after('selling_price');
            });
        }

        if (! Schema::hasTable('medicine_units')) {
            Schema::create('medicine_units', function (Blueprint $table) {
                $table->id();
                $table->foreignId('medicine_id')->constrained()->cascadeOnDelete();
                $table->string('unit_name');
                $table->integer('conversion_factor')->default(1);
                $table->decimal('selling_price', 10, 2);
                $table->string('barcode')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasColumn('sale_items', 'unit_name')) {
            Schema::table('sale_items', function (Blueprint $table) {
                $table->string('unit_name')->nullable()->after('quantity');
                $table->integer('conversion_factor')->default(1)->after('unit_name');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('sale_items', 'unit_name')) {
            Schema::table('sale_items', function (Blueprint $table) {
                $table->dropColumn(['unit_name', 'conversion_factor']);
            });
        }

        Schema::dropIfExists('medicine_units');

        if (Schema::hasColumn('medicines', 'base_unit')) {
            Schema::table('medicines', function (Blueprint $table) {
                $table->dropColumn('base_unit');
            });
        }
    }
};
