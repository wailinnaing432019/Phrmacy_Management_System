<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasTable('payment_methods')) {
            Schema::create('payment_methods', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('code')->unique();
                $table->string('type')->default('digital'); // 'cash', 'digital', 'card'
                $table->string('account_name')->nullable();
                $table->string('account_number')->nullable();
                $table->string('qr_image')->nullable();
                $table->text('instructions')->nullable();
                $table->boolean('is_active')->default(true);
                $table->integer('sort_order')->default(0);
                $table->timestamps();
            });

            // Seed initial common Myanmar payment methods
            DB::table('payment_methods')->insert([
                [
                    'name' => 'Cash',
                    'code' => 'cash',
                    'type' => 'cash',
                    'account_name' => null,
                    'account_number' => null,
                    'qr_image' => null,
                    'instructions' => 'Physical currency accepted at cash drawer.',
                    'is_active' => true,
                    'sort_order' => 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'name' => 'KBZPay',
                    'code' => 'kpay',
                    'type' => 'digital',
                    'account_name' => 'HelixPharma Pharmacy',
                    'account_number' => '09790000001',
                    'qr_image' => null,
                    'instructions' => 'Scan KBZPay QR code or transfer to shop phone number.',
                    'is_active' => true,
                    'sort_order' => 2,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'name' => 'WavePay',
                    'code' => 'wavepay',
                    'type' => 'digital',
                    'account_name' => 'HelixPharma Pharmacy',
                    'account_number' => '09790000001',
                    'qr_image' => null,
                    'instructions' => 'Scan WavePay QR code or transfer to shop Wave account.',
                    'is_active' => true,
                    'sort_order' => 3,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'name' => 'AYA Pay',
                    'code' => 'aya_pay',
                    'type' => 'digital',
                    'account_name' => 'HelixPharma Pharmacy',
                    'account_number' => '09790000001',
                    'qr_image' => null,
                    'instructions' => 'Scan AYA Pay QR code.',
                    'is_active' => true,
                    'sort_order' => 4,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'name' => 'CB Pay',
                    'code' => 'cb_pay',
                    'type' => 'digital',
                    'account_name' => 'HelixPharma Pharmacy',
                    'account_number' => '09790000001',
                    'qr_image' => null,
                    'instructions' => 'Scan CB Pay QR code.',
                    'is_active' => false,
                    'sort_order' => 5,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }

        if (! Schema::hasColumn('sales', 'payment_ref')) {
            Schema::table('sales', function (Blueprint $table) {
                $table->string('payment_ref')->nullable()->after('payment_method');
            });
        }

        if (! Schema::hasTable('sale_payments')) {
            Schema::create('sale_payments', function (Blueprint $table) {
                $table->id();
                $table->foreignId('sale_id')->constrained()->cascadeOnDelete();
                $table->foreignId('payment_method_id')->nullable()->nullOnDelete();
                $table->string('payment_method_code');
                $table->string('payment_method_name');
                $table->decimal('amount', 10, 2);
                $table->string('transaction_ref')->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sale_payments');

        if (Schema::hasColumn('sales', 'payment_ref')) {
            Schema::table('sales', function (Blueprint $table) {
                $table->dropColumn('payment_ref');
            });
        }

        Schema::dropIfExists('payment_methods');
    }
};
