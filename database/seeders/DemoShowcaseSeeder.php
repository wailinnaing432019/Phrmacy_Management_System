<?php

namespace Database\Seeders;

use App\Models\CashierShift;
use App\Models\CashierShiftMovement;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Medicine;
use App\Models\MedicineSupplier;
use App\Models\MedicineUnit;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderItemStock;
use App\Models\PaymentMethod;
use App\Models\PurchasedItem;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use App\Models\SaleReturn;
use App\Models\SaleReturnItem;
use App\Models\Sequence;
use App\Models\SiteContent;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Seeds a complete, realistic showcase dataset for HelixPharma:
 * - Staff accounts (Admin + 2 Cashiers) & Verified Storefront Customers
 * - Payment Methods & Storefront CMS Site Contents
 * - Categories, Suppliers, Medicines, Multi-Pack Units, and FEFO Batches
 *   (including Healthy, Low Stock, Out of Stock, Near Expiry, and Expired scenarios)
 * - Closed & Live Open Cashier Shifts with Cash Movements
 * - POS Sales (Cash, Digital Wallets, Split Payments), Sale Returns, and Online Orders
 * - Consistent Stock Movement Ledger and Sequence Counters
 *
 * Demo Credentials (all passwords: "password"):
 *   Admin:    admin@helixpharma.com
 *   Cashier1: cashier@helixpharma.com  (has an active open shift today)
 *   Cashier2: cashier2@helixpharma.com (no active shift; triggers Open Shift modal)
 *   Customer: customer@helixpharma.com
 */
class DemoShowcaseSeeder extends Seeder
{
    public function run(): void
    {
        if (
            User::query()->where('email', 'admin@helixpharma.com')->exists()
            && Medicine::query()->exists()
        ) {
            $this->command?->info('Showcase demo data already seeded. Skipping.');

            return;
        }

        DB::transaction(function () {
            $this->seedSiteContents();
            $paymentMethods = $this->seedPaymentMethods();
            $staff = $this->seedStaffUsers();
            $customers = $this->seedCustomers();
            $categories = $this->seedCategories();
            $suppliers = $this->seedSuppliers();

            ['medicines' => $medicines, 'batches' => $batches] = $this->seedCatalogAndInventory(
                $categories,
                $suppliers,
                $staff['admin']->id,
            );

            $this->seedShiftsSalesAndReturns($staff, $paymentMethods, $medicines, $batches);
            $this->seedOnlineOrders($customers, $medicines, $batches, $staff['admin']->id);

            // Reconcile every medicine's cached physical quantity with its batch ledger.
            foreach ($medicines as $medicine) {
                $physicalQty = (int) PurchasedItem::query()
                    ->where('medicine_id', $medicine->id)
                    ->sum(DB::raw('qty - sold_qty'));

                $medicine->forceFill(['qty' => $physicalQty])->save();
            }
        });

        $this->command?->info('HelixPharma showcase demo dataset seeded successfully.');
    }

    /**
     * Ensure storefront CMS sections exist.
     */
    private function seedSiteContents(): void
    {
        $defaults = [
            'about' => [
                'badge' => 'Dedicated Healthcare Partner',
                'title' => 'About HelixPharma',
                'description' => 'Founded with a commitment to patient wellness and pharmaceutical integrity, HelixPharma combines modern retail pharmacy excellence with swift, reliable doorstep delivery across Myanmar.',
            ],
            'mission' => [
                'title' => 'Our Mission',
                'description' => 'To deliver safe, genuine, and affordable pharmaceutical care directly to every home, backed by professional clinical guidance, transparent pricing, and rigorous quality standards.',
                'points' => [
                    '100% verified authentic medicines direct from licensed distributors',
                    'Prescription accuracy and clinical verification for every order',
                    'Accessible healthcare support regardless of geography or time',
                ],
            ],
            'vision' => [
                'title' => 'Our Vision',
                'description' => "To be Myanmar's most trusted digital and community healthcare ecosystem, leading the transition to transparent, intelligent, and patient-centered pharmacy services.",
                'points' => [
                    'Seamless integration between digital orders and physical dispensing',
                    'Advanced cold-chain storage logistics for specialized therapeutics',
                    'Empowering patients with medication literacy and preventative health care',
                ],
            ],
            'contact' => [
                'hotline' => '+95 9 123 456 789',
                'email' => 'support@helixpharma.com',
                'address' => 'No. 124, Pyay Road, Kamayut Township, Yangon, Myanmar',
                'operating_hours' => 'Monday – Sunday: 8:00 AM – 10:00 PM',
                'emergency_hours' => '24/7 Emergency Medicine Dispatch Available',
                'emergency_notice' => 'If you are experiencing a life-threatening medical emergency, please contact 192 (Ambulance) or visit your nearest hospital emergency department immediately.',
            ],
            'stats' => [
                ['label' => 'Prescriptions Dispensed', 'value' => '50K+'],
                ['label' => 'Verified Patients', 'value' => '15,000+'],
                ['label' => 'FDA Approved Items', 'value' => '100%'],
                ['label' => 'Emergency Counter', 'value' => '24/7'],
            ],
            'values' => [
                ['title' => 'Uncompromising Authenticity', 'description' => 'Zero tolerance for counterfeit medications. Batch tracing and sealed manufacturer packaging.'],
                ['title' => 'Licensed Pharmacists', 'description' => 'Every dispensed item is verified by certified pharmacists for correct strength, dosage, and compatibility.'],
                ['title' => 'Cold-Chain Storage', 'description' => 'Temperature-regulated storage and packaging to protect sensitive biologics, vaccines, and insulins.'],
                ['title' => 'Patient-Centric Care', 'description' => 'Warm, attentive care. Clear dosage instructions in Burmese and English with refill reminders.'],
            ],
        ];

        foreach ($defaults as $key => $value) {
            SiteContent::query()->firstOrCreate(['key' => $key], ['value' => $value]);
        }
    }

    /**
     * Ensure default Myanmar POS payment channels exist.
     *
     * @return array<string, PaymentMethod>
     */
    private function seedPaymentMethods(): array
    {
        $definitions = [
            [
                'name' => 'Cash',
                'code' => 'cash',
                'type' => 'cash',
                'account_name' => null,
                'account_number' => null,
                'instructions' => 'Physical currency accepted at cash drawer.',
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'name' => 'KBZPay',
                'code' => 'kpay',
                'type' => 'digital',
                'account_name' => 'HelixPharma Pharmacy',
                'account_number' => '09790000001',
                'instructions' => 'Scan KBZPay QR code or transfer to shop phone number.',
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'name' => 'WavePay',
                'code' => 'wavepay',
                'type' => 'digital',
                'account_name' => 'HelixPharma Pharmacy',
                'account_number' => '09790000001',
                'instructions' => 'Scan WavePay QR code or transfer to shop Wave account.',
                'is_active' => true,
                'sort_order' => 3,
            ],
            [
                'name' => 'AYA Pay',
                'code' => 'aya_pay',
                'type' => 'digital',
                'account_name' => 'HelixPharma Pharmacy',
                'account_number' => '09790000001',
                'instructions' => 'Scan AYA Pay QR code.',
                'is_active' => true,
                'sort_order' => 4,
            ],
            [
                'name' => 'CB Pay',
                'code' => 'cb_pay',
                'type' => 'digital',
                'account_name' => 'HelixPharma Pharmacy',
                'account_number' => '09790000001',
                'instructions' => 'Scan CB Pay QR code.',
                'is_active' => false,
                'sort_order' => 5,
            ],
        ];

        $methods = [];
        foreach ($definitions as $def) {
            $methods[$def['code']] = PaymentMethod::query()->firstOrCreate(
                ['code' => $def['code']],
                $def,
            );
        }

        return $methods;
    }

    /**
     * Create verified demo Admin and Cashier staff accounts.
     *
     * @return array{admin: User, cashier1: User, cashier2: User}
     */
    private function seedStaffUsers(): array
    {
        $password = Hash::make('password');

        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@helixpharma.com'],
            [
                'name' => 'Super Admin',
                'password' => $password,
                'role' => User::ROLE_ADMIN,
                'is_super_admin' => true,
            ],
        );
        if (! $admin->hasVerifiedEmail()) {
            $admin->markEmailAsVerified();
        }

        $cashier1 = User::query()->firstOrCreate(
            ['email' => 'cashier@helixpharma.com'],
            [
                'name' => 'Su Myat Noe',
                'password' => $password,
                'role' => User::ROLE_CASHIER,
                'is_super_admin' => false,
            ],
        );
        if (! $cashier1->hasVerifiedEmail()) {
            $cashier1->markEmailAsVerified();
        }

        $cashier2 = User::query()->firstOrCreate(
            ['email' => 'cashier2@helixpharma.com'],
            [
                'name' => 'Kyaw Zin Htet',
                'password' => $password,
                'role' => User::ROLE_CASHIER,
                'is_super_admin' => false,
            ],
        );
        if (! $cashier2->hasVerifiedEmail()) {
            $cashier2->markEmailAsVerified();
        }

        return compact('admin', 'cashier1', 'cashier2');
    }

    /**
     * Create verified demo storefront customers.
     *
     * @return array<int, Customer>
     */
    private function seedCustomers(): array
    {
        $password = Hash::make('password');

        $rows = [
            [
                'name' => 'Hnin Wai Lwin',
                'email' => 'customer@helixpharma.com',
                'phone' => '09791234567',
                'password' => $password,
            ],
            [
                'name' => 'Min Thant Kyaw',
                'email' => 'minthant@example.com',
                'phone' => '09421112233',
                'password' => $password,
            ],
        ];

        $customers = [];
        foreach ($rows as $row) {
            $customer = Customer::query()->firstOrCreate(
                ['email' => $row['email']],
                $row,
            );
            if (! $customer->hasVerifiedEmail()) {
                $customer->markEmailAsVerified();
            }
            $customers[] = $customer;
        }

        return $customers;
    }

    /**
     * @return array<string, Category>
     */
    private function seedCategories(): array
    {
        $definitions = [
            'pain' => ['name' => 'Pain & Fever', 'description' => 'Analgesics, antipyretics, and anti-inflammatory relief.', 'trending' => true],
            'antibiotics' => ['name' => 'Antibiotics', 'description' => 'Prescription broad-spectrum antibacterial medications.', 'trending' => true],
            'vitamins' => ['name' => 'Vitamins & Supplements', 'description' => 'Daily immunity, bone health, and multivitamin formulas.', 'trending' => true],
            'allergy' => ['name' => 'Cold, Cough & Allergy', 'description' => 'Antihistamines, decongestants, and respiratory relief.', 'trending' => true],
            'digestive' => ['name' => 'Digestive & Gut Health', 'description' => 'Antacids, PPIs, probiotics, and oral rehydration salts.', 'trending' => false],
            'chronic' => ['name' => 'Chronic Care & Diabetes', 'description' => 'Long-term blood pressure, glucose, and cardiac care.', 'trending' => false],
            'first_aid' => ['name' => 'First Aid & Topical', 'description' => 'Antiseptics, wound dressings, and dermatological creams.', 'trending' => false],
            'pediatric' => ['name' => 'Pediatric Care', 'description' => 'Gentle syrups, drops, and children wellness formulations.', 'trending' => false],
            'small_change' => ['name' => 'Small Change & Counter Care', 'description' => 'Affordable 100–500 MMK counter lozenges and care essentials for small-change convenience.', 'trending' => false],
        ];

        $categories = [];
        foreach ($definitions as $key => $def) {
            $categories[$key] = Category::query()->firstOrCreate(
                ['name' => $def['name']],
                $def,
            );
        }

        return $categories;
    }

    /**
     * @return array<string, Supplier>
     */
    private function seedSuppliers(): array
    {
        $definitions = [
            'aa' => [
                'name' => 'AA Medical Products Ltd.',
                'phone' => '095123456',
                'email' => 'orders@aamedical.com.mm',
                'address' => 'No. 45, Industrial Zone 2, Hlaing Tharyar, Yangon',
            ],
            'dksh' => [
                'name' => 'DKSH Myanmar Healthcare',
                'phone' => '012304567',
                'email' => 'healthcare.mm@dksh.com',
                'address' => 'Pyay Road, Mayangone Township, Yangon',
            ],
            'mega' => [
                'name' => 'Mega Lifesciences Myanmar',
                'phone' => '09450011223',
                'email' => 'sales@megalifesciences.mm',
                'address' => 'Kabar Aye Pagoda Road, Bahan Township, Yangon',
            ],
            'zifam' => [
                'name' => 'Zifam Myanmar Distribution',
                'phone' => '09788899001',
                'email' => 'supply@zifam.com.mm',
                'address' => 'Sanchaung Township, Yangon',
            ],
        ];

        $suppliers = [];
        foreach ($definitions as $key => $def) {
            $suppliers[$key] = Supplier::query()->firstOrCreate(
                ['email' => $def['email']],
                $def,
            );
        }

        return $suppliers;
    }

    /**
     * Seed realistic medicines, multi-pack units, preferred suppliers, and FEFO batches.
     *
     * @param  array<string, Category>  $categories
     * @param  array<string, Supplier>  $suppliers
     * @return array{medicines: array<string, Medicine>, batches: array<string, array<int, PurchasedItem>>}
     */
    private function seedCatalogAndInventory(array $categories, array $suppliers, int $adminId): array
    {
        $now = Carbon::now();
        $monthPurchaseAt = $now->copy()->startOfMonth()->addHours(9);
        $olderPurchaseAt = $now->copy()->subMonths(2);

        $catalog = [
            'paracetamol' => [
                'name' => 'Paracetamol 500mg (Biogesic)',
                'category' => 'pain',
                'supplier' => 'aa',
                'description' => 'Fast-acting fever reducer and mild-to-moderate pain reliever suitable for adults and children over 12.',
                'base_unit' => 'Tablet',
                'selling_price' => 150,
                'stock_limit' => 50,
                'barcode' => '8851000001012',
                'units' => [
                    ['unit_name' => 'Strip', 'conversion_factor' => 10, 'selling_price' => 1400, 'barcode' => '8851000001013'],
                    ['unit_name' => 'Box', 'conversion_factor' => 100, 'selling_price' => 13000, 'barcode' => '8851000001014'],
                ],
                'batches' => [
                    ['qty' => 200, 'unit_price' => 95, 'mfd' => $now->copy()->subMonths(4), 'exp' => $now->copy()->addMonths(8), 'at' => $olderPurchaseAt, 'desc' => 'Opening stock batch'],
                    ['qty' => 300, 'unit_price' => 100, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(18), 'at' => $monthPurchaseAt, 'desc' => 'Monthly replenishment'],
                ],
            ],
            'ibuprofen' => [
                'name' => 'Ibuprofen 400mg',
                'category' => 'pain',
                'supplier' => 'dksh',
                'description' => 'NSAID tablet for headache, dental pain, muscle ache, and joint inflammation.',
                'base_unit' => 'Tablet',
                'selling_price' => 250,
                'stock_limit' => 30,
                'barcode' => '8851000001029',
                'units' => [
                    ['unit_name' => 'Strip', 'conversion_factor' => 10, 'selling_price' => 2300, 'barcode' => '8851000001020'],
                ],
                'batches' => [
                    // Intentionally expired batch with unsold remainder to showcase Expired Watchlist + FEFO skip
                    ['qty' => 40, 'sold_pre' => 25, 'unit_price' => 160, 'mfd' => $now->copy()->subMonths(18), 'exp' => $now->copy()->subDays(12), 'at' => $olderPurchaseAt, 'desc' => 'Old shelf batch (partially expired)'],
                    ['qty' => 180, 'unit_price' => 170, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(15), 'at' => $monthPurchaseAt, 'desc' => 'Fresh restock batch'],
                ],
            ],
            'diclofenac' => [
                'name' => 'Diclofenac Sodium Gel 1%',
                'category' => 'pain',
                'supplier' => 'dksh',
                'description' => 'Topical anti-inflammatory analgesic gel for sprains, strains, and arthritis pain.',
                'base_unit' => 'Tube',
                'selling_price' => 4800,
                'stock_limit' => 10,
                'barcode' => '8851000001036',
                'units' => [],
                'batches' => [
                    ['qty' => 35, 'unit_price' => 3400, 'mfd' => $now->copy()->subMonths(3), 'exp' => $now->copy()->addMonths(14), 'at' => $monthPurchaseAt, 'desc' => 'Standard stock'],
                ],
            ],
            'amoxicillin' => [
                'name' => 'Amoxicillin 500mg Capsule',
                'category' => 'antibiotics',
                'supplier' => 'aa',
                'description' => 'Broad-spectrum penicillin antibiotic for bacterial respiratory, ear, and urinary infections.',
                'base_unit' => 'Capsule',
                'selling_price' => 350,
                'stock_limit' => 40,
                'barcode' => '8851000002019',
                'units' => [
                    ['unit_name' => 'Strip', 'conversion_factor' => 10, 'selling_price' => 3200, 'barcode' => '8851000002010'],
                ],
                'batches' => [
                    // Near-expiry batch to demonstrate Near Expiry Watchlist + FEFO priority
                    ['qty' => 50, 'sold_pre' => 32, 'unit_price' => 220, 'mfd' => $now->copy()->subMonths(11), 'exp' => $now->copy()->addDays(14), 'at' => $olderPurchaseAt, 'desc' => 'Near-expiry batch (sell first)'],
                    ['qty' => 150, 'unit_price' => 235, 'mfd' => $now->copy()->subMonths(1), 'exp' => $now->copy()->addMonths(16), 'at' => $monthPurchaseAt, 'desc' => 'New stock arrival'],
                ],
            ],
            'azithromycin' => [
                'name' => 'Azithromycin 500mg',
                'category' => 'antibiotics',
                'supplier' => 'zifam',
                'description' => 'Macrolide antibiotic commonly prescribed for 3-day or 5-day respiratory infection courses.',
                'base_unit' => 'Tablet',
                'selling_price' => 1200,
                'stock_limit' => 20,
                'barcode' => '8851000002026',
                'units' => [
                    ['unit_name' => 'Pack (3s)', 'conversion_factor' => 3, 'selling_price' => 3400, 'barcode' => '8851000002027'],
                ],
                'batches' => [
                    // Low stock showcase item (12 remaining <= threshold 20)
                    ['qty' => 30, 'sold_pre' => 18, 'unit_price' => 850, 'mfd' => $now->copy()->subMonths(3), 'exp' => $now->copy()->addMonths(11), 'at' => $olderPurchaseAt, 'desc' => 'Low stock batch'],
                ],
            ],
            'vitamin_c' => [
                'name' => 'Vitamin C 1000mg + Zinc',
                'category' => 'vitamins',
                'supplier' => 'mega',
                'description' => 'Effervescent/chewable immune support supplement with bioflavonoids and zinc.',
                'base_unit' => 'Tablet',
                'selling_price' => 450,
                'stock_limit' => 40,
                'barcode' => '8851000003016',
                'units' => [
                    ['unit_name' => 'Tube (10s)', 'conversion_factor' => 10, 'selling_price' => 4200, 'barcode' => '8851000003017'],
                    ['unit_name' => 'Box (30s)', 'conversion_factor' => 30, 'selling_price' => 12000, 'barcode' => '8851000003018'],
                ],
                'batches' => [
                    ['qty' => 240, 'unit_price' => 310, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(19), 'at' => $monthPurchaseAt, 'desc' => 'Immunity campaign stock'],
                ],
            ],
            'vitamin_d3' => [
                'name' => 'Vitamin D3 1000 IU Softgel',
                'category' => 'vitamins',
                'supplier' => 'mega',
                'description' => 'Cholecalciferol daily softgel supporting calcium absorption, bone density, and immunity.',
                'base_unit' => 'Capsule',
                'selling_price' => 380,
                'stock_limit' => 30,
                'barcode' => '8851000003023',
                'units' => [
                    ['unit_name' => 'Bottle (60s)', 'conversion_factor' => 60, 'selling_price' => 21000, 'barcode' => '8851000003024'],
                ],
                'batches' => [
                    ['qty' => 180, 'unit_price' => 250, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(20), 'at' => $monthPurchaseAt, 'desc' => 'Wellness inventory'],
                ],
            ],
            'cetirizine' => [
                'name' => 'Cetirizine 10mg',
                'category' => 'allergy',
                'supplier' => 'zifam',
                'description' => 'Non-drowsy second-generation antihistamine for allergic rhinitis, sneezing, and hives.',
                'base_unit' => 'Tablet',
                'selling_price' => 180,
                'stock_limit' => 40,
                'barcode' => '8851000004013',
                'units' => [
                    ['unit_name' => 'Strip', 'conversion_factor' => 10, 'selling_price' => 1650, 'barcode' => '8851000004014'],
                ],
                'batches' => [
                    ['qty' => 220, 'unit_price' => 105, 'mfd' => $now->copy()->subMonths(3), 'exp' => $now->copy()->addMonths(15), 'at' => $monthPurchaseAt, 'desc' => 'Allergy season supply'],
                ],
            ],
            'cough_syrup' => [
                'name' => 'Dextromethorphan Cough Syrup 120ml',
                'category' => 'allergy',
                'supplier' => 'aa',
                'description' => 'Soothing honey-menthol formula for dry, persistent cough relief.',
                'base_unit' => 'Bottle',
                'selling_price' => 5500,
                'stock_limit' => 12,
                'barcode' => '8851000004020',
                'units' => [],
                'batches' => [
                    ['qty' => 48, 'unit_price' => 3900, 'mfd' => $now->copy()->subMonths(3), 'exp' => $now->copy()->addMonths(13), 'at' => $monthPurchaseAt, 'desc' => 'Respiratory counter stock'],
                ],
            ],
            'omeprazole' => [
                'name' => 'Omeprazole 20mg Gastro-Resistant',
                'category' => 'digestive',
                'supplier' => 'dksh',
                'description' => 'Proton pump inhibitor for acid reflux, heartburn, and gastric ulcer protection.',
                'base_unit' => 'Capsule',
                'selling_price' => 300,
                'stock_limit' => 40,
                'barcode' => '8851000005010',
                'units' => [
                    ['unit_name' => 'Strip', 'conversion_factor' => 10, 'selling_price' => 2800, 'barcode' => '8851000005011'],
                ],
                'batches' => [
                    ['qty' => 260, 'unit_price' => 190, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(17), 'at' => $monthPurchaseAt, 'desc' => 'GI section stock'],
                ],
            ],
            'ors' => [
                'name' => 'Oral Rehydration Salts (ORS) Sachet',
                'category' => 'digestive',
                'supplier' => 'aa',
                'description' => 'WHO-formula electrolyte powder for rapid hydration recovery.',
                'base_unit' => 'Sachet',
                'selling_price' => 400,
                'stock_limit' => 30,
                'barcode' => '8851000005027',
                'units' => [
                    ['unit_name' => 'Box (10s)', 'conversion_factor' => 10, 'selling_price' => 3700, 'barcode' => '8851000005028'],
                ],
                'batches' => [
                    ['qty' => 150, 'unit_price' => 240, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(16), 'at' => $monthPurchaseAt, 'desc' => 'Hydration stock'],
                ],
            ],
            'antacid' => [
                'name' => 'Antacid Relief Suspension 200ml',
                'category' => 'digestive',
                'supplier' => 'zifam',
                'description' => 'Mint-flavored rapid neutralization of stomach acid and bloating.',
                'base_unit' => 'Bottle',
                'selling_price' => 4500,
                'stock_limit' => 8,
                'barcode' => '8851000005034',
                'units' => [],
                'batches' => [
                    // Near-expiry batch (expiring in 22 days)
                    ['qty' => 12, 'sold_pre' => 6, 'unit_price' => 3100, 'mfd' => $now->copy()->subMonths(11), 'exp' => $now->copy()->addDays(22), 'at' => $olderPurchaseAt, 'desc' => 'Short-expiry batch'],
                    ['qty' => 20, 'unit_price' => 3200, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(14), 'at' => $monthPurchaseAt, 'desc' => 'New shelf batch'],
                ],
            ],
            'metformin' => [
                'name' => 'Metformin HCl 500mg',
                'category' => 'chronic',
                'supplier' => 'dksh',
                'description' => 'First-line oral antihyperglycemic medication for Type 2 diabetes management.',
                'base_unit' => 'Tablet',
                'selling_price' => 220,
                'stock_limit' => 50,
                'barcode' => '8851000006017',
                'units' => [
                    ['unit_name' => 'Strip', 'conversion_factor' => 10, 'selling_price' => 2000, 'barcode' => '8851000006018'],
                    ['unit_name' => 'Box', 'conversion_factor' => 100, 'selling_price' => 19000, 'barcode' => '8851000006019'],
                ],
                'batches' => [
                    ['qty' => 300, 'unit_price' => 135, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(22), 'at' => $monthPurchaseAt, 'desc' => 'Chronic care refill stock'],
                ],
            ],
            'insulin' => [
                'name' => 'Insulin Glargine Pre-Filled Pen',
                'category' => 'chronic',
                'supplier' => 'dksh',
                'description' => 'Long-acting basal insulin pen (100 IU/mL, 3 mL) stored under cold-chain control.',
                'base_unit' => 'Pen',
                'selling_price' => 24500,
                'stock_limit' => 5,
                'barcode' => '8851000006024',
                'units' => [],
                'batches' => [
                    // Out of stock showcase item (0 remaining)
                    ['qty' => 10, 'sold_pre' => 10, 'unit_price' => 18500, 'mfd' => $now->copy()->subMonths(3), 'exp' => $now->copy()->addMonths(9), 'at' => $olderPurchaseAt, 'desc' => 'Cold-chain batch (sold out)'],
                ],
            ],
            'povidone' => [
                'name' => 'Povidone-Iodine Antiseptic 60ml',
                'category' => 'first_aid',
                'supplier' => 'aa',
                'description' => 'Topical broad-spectrum microbicidal solution for minor cuts, abrasions, and wound care.',
                'base_unit' => 'Bottle',
                'selling_price' => 2800,
                'stock_limit' => 10,
                'barcode' => '8851000007014',
                'units' => [],
                'batches' => [
                    ['qty' => 45, 'unit_price' => 1950, 'mfd' => $now->copy()->subMonths(2), 'exp' => $now->copy()->addMonths(24), 'at' => $monthPurchaseAt, 'desc' => 'First-aid stock'],
                ],
            ],
            'pediatric_syrup' => [
                'name' => 'Kids Multivitamin & Lysine Syrup 100ml',
                'category' => 'pediatric',
                'supplier' => 'mega',
                'description' => 'Orange-flavored daily nutritional syrup supporting growth and appetite in children.',
                'base_unit' => 'Bottle',
                'selling_price' => 6800,
                'stock_limit' => 10,
                'barcode' => '8851000008011',
                'units' => [],
                'batches' => [
                    // Low stock showcase item (5 left <= threshold 10)
                    ['qty' => 15, 'sold_pre' => 10, 'unit_price' => 4800, 'mfd' => $now->copy()->subMonths(3), 'exp' => $now->copy()->addMonths(12), 'at' => $olderPurchaseAt, 'desc' => 'Low stock pediatric batch'],
                ],
            ],
            // Small-change counter substitute items (100 - 500 MMK)
            'lozenge_100' => [
                'name' => 'Herbal Mint Lozenge (Single)',
                'category' => 'small_change',
                'supplier' => 'aa',
                'description' => 'Refreshing herbal mint candy/lozenge (100 MMK counter small-change item).',
                'base_unit' => 'Piece',
                'selling_price' => 100,
                'stock_limit' => 50,
                'barcode' => '8851000009101',
                'units' => [],
                'batches' => [
                    ['qty' => 500, 'unit_price' => 65, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(18), 'at' => $monthPurchaseAt, 'desc' => 'Counter change jar batch'],
                ],
            ],
            'prep_pad_200' => [
                'name' => 'Alcohol Prep Swab Pad',
                'category' => 'small_change',
                'supplier' => 'aa',
                'description' => 'Single sterile 70% isopropyl alcohol prep pad (200 MMK counter small-change item).',
                'base_unit' => 'Sachet',
                'selling_price' => 200,
                'stock_limit' => 50,
                'barcode' => '8851000009201',
                'units' => [],
                'batches' => [
                    ['qty' => 400, 'unit_price' => 120, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(24), 'at' => $monthPurchaseAt, 'desc' => 'Counter change box'],
                ],
            ],
            'plaster_300' => [
                'name' => 'Waterproof Adhesive Plaster Strip',
                'category' => 'small_change',
                'supplier' => 'aa',
                'description' => 'Individually wrapped flexible bandage strip (300 MMK counter small-change item).',
                'base_unit' => 'Strip',
                'selling_price' => 300,
                'stock_limit' => 40,
                'barcode' => '8851000009301',
                'units' => [],
                'batches' => [
                    ['qty' => 350, 'unit_price' => 180, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(24), 'at' => $monthPurchaseAt, 'desc' => 'Counter change box'],
                ],
            ],
            'honey_lozenge_400' => [
                'name' => 'Honey Lemon Throat Lozenge (2s)',
                'category' => 'small_change',
                'supplier' => 'mega',
                'description' => 'Soothing 2-piece honey lemon lozenge pack (400 MMK counter small-change item).',
                'base_unit' => 'Pack',
                'selling_price' => 400,
                'stock_limit' => 30,
                'barcode' => '8851000009401',
                'units' => [],
                'batches' => [
                    ['qty' => 300, 'unit_price' => 260, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(18), 'at' => $monthPurchaseAt, 'desc' => 'Counter change pack'],
                ],
            ],
            'mask_500' => [
                'name' => '3-Ply Medical Mask / Mini Tissue (Single)',
                'category' => 'small_change',
                'supplier' => 'aa',
                'description' => 'Sealed single-pack hygiene mask / pocket tissue (500 MMK counter small-change item).',
                'base_unit' => 'Pack',
                'selling_price' => 500,
                'stock_limit' => 30,
                'barcode' => '8851000009501',
                'units' => [],
                'batches' => [
                    ['qty' => 300, 'unit_price' => 300, 'mfd' => $now->copy()->subMonth(), 'exp' => $now->copy()->addMonths(24), 'at' => $monthPurchaseAt, 'desc' => 'Counter change supply'],
                ],
            ],
        ];

        $medicines = [];
        $batches = [];

        foreach ($catalog as $key => $item) {
            $medicine = Medicine::query()->create([
                'uuid' => (string) Str::uuid(),
                'name' => $item['name'],
                'category_id' => $categories[$item['category']]->id,
                'description' => $item['description'],
                'base_unit' => $item['base_unit'],
                'selling_price' => $item['selling_price'],
                'qty' => 0,
                'stock_limit' => $item['stock_limit'],
                'medicine_barcode' => $item['barcode'],
                'status' => 'available',
            ]);

            foreach ($item['units'] as $unitRow) {
                MedicineUnit::query()->create([
                    'medicine_id' => $medicine->id,
                    'unit_name' => $unitRow['unit_name'],
                    'conversion_factor' => $unitRow['conversion_factor'],
                    'selling_price' => $unitRow['selling_price'],
                    'barcode' => $unitRow['barcode'],
                ]);
            }

            $firstUnitPrice = $item['batches'][0]['unit_price'] ?? ($item['selling_price'] * 0.7);
            MedicineSupplier::query()->create([
                'medicine_id' => $medicine->id,
                'supplier_id' => $suppliers[$item['supplier']]->id,
                'supplier_price' => $firstUnitPrice,
                'is_preferred' => true,
            ]);

            $runningBalance = 0;
            $medBatches = [];

            foreach ($item['batches'] as $batchDef) {
                $soldPre = (int) ($batchDef['sold_pre'] ?? 0);
                $batch = PurchasedItem::query()->create([
                    'medicine_id' => $medicine->id,
                    'qty' => $batchDef['qty'],
                    'sold_qty' => $soldPre,
                    'unit_price' => $batchDef['unit_price'],
                    'description' => $batchDef['desc'],
                    'mfd_date' => $batchDef['mfd']->format('Y-m-d'),
                    'exp_date' => $batchDef['exp']->format('Y-m-d'),
                    'created_at' => $batchDef['at'],
                    'updated_at' => $batchDef['at'],
                ]);

                $runningBalance += ($batchDef['qty'] - $soldPre);

                StockMovement::query()->create([
                    'medicine_id' => $medicine->id,
                    'purchased_item_id' => $batch->id,
                    'type' => StockMovement::TYPE_PURCHASE,
                    'quantity' => $batchDef['qty'],
                    'balance_after' => $runningBalance + $soldPre,
                    'reference_type' => 'purchased_item',
                    'reference_id' => $batch->id,
                    'user_id' => $adminId,
                    'note' => "Demo initial purchase ({$batchDef['desc']})",
                    'created_at' => $batchDef['at'],
                    'updated_at' => $batchDef['at'],
                ]);

                $medBatches[] = $batch;
            }

            $medicine->forceFill(['qty' => $runningBalance])->save();
            $medicines[$key] = $medicine;
            $batches[$key] = $medBatches;
        }

        return compact('medicines', 'batches');
    }

    /**
     * Seed closed shifts, a live open shift for today, multi-channel POS sales, and returns.
     *
     * @param  array{admin: User, cashier1: User, cashier2: User}  $staff
     * @param  array<string, PaymentMethod>  $paymentMethods
     * @param  array<string, Medicine>  $medicines
     * @param  array<string, array<int, PurchasedItem>>  $batches
     */
    private function seedShiftsSalesAndReturns(
        array $staff,
        array $paymentMethods,
        array $medicines,
        array $batches,
    ): void {
        $now = Carbon::now();
        $monthStart = $now->copy()->startOfMonth();

        $inMonthDay = function (int $daysAgo) use ($now, $monthStart): Carbon {
            $candidate = $now->copy()->subDays($daysAgo);

            return $candidate->lt($monthStart) ? $monthStart->copy()->addHours(10) : $candidate;
        };

        $lastMonthDate = $now->copy()->subMonth()->startOfMonth()->addDays(12)->setTime(14, 20);
        $closedShift1At = $inMonthDay(5)->setTime(8, 30);
        $closedShift2At = $inMonthDay(1)->setTime(9, 0);
        $openShiftAt = $now->copy()->setTime(8, 30);
        if ($openShiftAt->gt($now)) {
            $openShiftAt = $now->copy()->subHours(2);
        }

        $shiftCounters = [];
        $nextShiftNumber = function (Carbon $at) use (&$shiftCounters): string {
            $dateKey = $at->format('Y-md');
            $shiftCounters[$dateKey] = ($shiftCounters[$dateKey] ?? 0) + 1;

            return sprintf('SH-%s%02d', $dateKey, $shiftCounters[$dateKey]);
        };

        // 1. Closed Shift (Earlier in month - Cashier 2)
        $shift1 = CashierShift::query()->create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $staff['cashier2']->id,
            'shift_number' => $nextShiftNumber($closedShift1At),
            'status' => 'closed',
            'opened_at' => $closedShift1At,
            'closed_at' => $closedShift1At->copy()->addHours(8),
            'starting_cash' => 50000,
            'expected_cash' => 50000,
            'actual_cash' => 50000,
            'difference' => 0,
            'opening_notes' => 'Morning register float verified.',
            'closing_notes' => 'Drawer balanced without discrepancy.',
        ]);

        // 2. Closed Shift (Yesterday / recent - Cashier 1)
        $shift2 = CashierShift::query()->create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $staff['cashier1']->id,
            'shift_number' => $nextShiftNumber($closedShift2At),
            'status' => 'closed',
            'opened_at' => $closedShift2At,
            'closed_at' => $closedShift2At->copy()->addHours(9),
            'starting_cash' => 50000,
            'expected_cash' => 50000,
            'actual_cash' => 50000,
            'difference' => 0,
            'opening_notes' => 'Regular day shift start.',
            'closing_notes' => 'Cash handed over to night manager.',
        ]);

        CashierShiftMovement::query()->create([
            'cashier_shift_id' => $shift2->id,
            'user_id' => $staff['cashier1']->id,
            'type' => 'cash_out',
            'amount' => 3000,
            'reason' => 'Petty cash for thermal receipt paper rolls',
            'created_at' => $closedShift2At->copy()->addHours(3),
            'updated_at' => $closedShift2At->copy()->addHours(3),
        ]);

        // 3. Live Open Shift (Today - Cashier 1)
        $openShift = CashierShift::query()->create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $staff['cashier1']->id,
            'shift_number' => $nextShiftNumber($now),
            'status' => 'open',
            'opened_at' => $openShiftAt,
            'starting_cash' => 50000,
            'expected_cash' => 50000,
            'opening_notes' => 'Morning counter opened with standard change float.',
        ]);

        CashierShiftMovement::query()->create([
            'cashier_shift_id' => $openShift->id,
            'user_id' => $staff['cashier1']->id,
            'type' => 'cash_in',
            'amount' => 10000,
            'reason' => 'Added 1,000 MMK notes for customer change',
            'created_at' => $openShiftAt->copy()->addMinutes(40),
            'updated_at' => $openShiftAt->copy()->addMinutes(40),
        ]);

        $todayKey = $now->format('Y-md');
        Sequence::query()->updateOrCreate(
            ['name' => 'shift_'.$now->format('md'), 'year' => (int) $now->year],
            ['value' => $shiftCounters[$todayKey] ?? 1],
        );

        // Helper to insert one complete POS Sale
        $invoiceCounters = [];
        $createSale = function (
            User $cashier,
            ?CashierShift $shift,
            Carbon $at,
            array $lines,
            array $payments,
        ) use (&$invoiceCounters, $medicines, $batches, $paymentMethods): array {
            $dateKey = $at->format('Y-md');
            $invoiceCounters[$dateKey] = ($invoiceCounters[$dateKey] ?? 0) + 1;
            $invoiceNo = sprintf('INVC-%s%02d', $dateKey, $invoiceCounters[$dateKey]);

            $total = 0.0;
            foreach ($lines as $line) {
                $total += $line['unit_price'] * $line['qty'];
            }

            $isSplit = count($payments) > 1;
            if ($isSplit) {
                $primaryMethod = 'SPLIT ('.collect($payments)->map(fn ($p) => $paymentMethods[$p['code']]->name)->implode(' + ').')';
                $primaryRef = collect($payments)->pluck('ref')->filter()->implode(', ');
            } else {
                $primaryMethod = strtoupper($paymentMethods[$payments[0]['code']]->name);
                $primaryRef = $payments[0]['ref'] ?? null;
            }

            $received = collect($payments)->sum('received');
            $refund = max(0, $received - $total);

            $sale = Sale::query()->create([
                'invoice_no' => $invoiceNo,
                'total' => $total,
                'refunded_total' => 0,
                'sale_by' => $cashier->id,
                'cashier_shift_id' => $shift?->id,
                'received_amount' => $received,
                'refund_amount' => $refund,
                'payment_method' => strtoupper($primaryMethod),
                'payment_ref' => $primaryRef ?: null,
                'created_at' => $at,
                'updated_at' => $at,
            ]);

            $createdItems = [];
            foreach ($lines as $line) {
                /** @var Medicine $med */
                $med = $medicines[$line['med']];
                $batchIndex = $line['batch_index'] ?? 0;
                /** @var PurchasedItem $batch */
                $batch = $batches[$line['med']][$batchIndex];
                $conversion = (int) ($line['conversion'] ?? 1);
                $baseDeduct = $line['qty'] * $conversion;

                $batch->increment('sold_qty', $baseDeduct);

                $saleItem = SaleItem::query()->create([
                    'sale_id' => $sale->id,
                    'medicine_id' => $med->id,
                    'purchased_item_id' => $batch->id,
                    'quantity' => $line['qty'],
                    'unit_name' => $line['unit_name'] ?? $med->base_unit,
                    'conversion_factor' => $conversion,
                    'returned_qty' => 0,
                    'unit_price' => $line['unit_price'],
                    'subtotal' => $line['unit_price'] * $line['qty'],
                    'created_at' => $at,
                    'updated_at' => $at,
                ]);

                $currentBalance = (int) PurchasedItem::query()
                    ->where('medicine_id', $med->id)
                    ->sum(DB::raw('qty - sold_qty'));

                StockMovement::query()->create([
                    'medicine_id' => $med->id,
                    'purchased_item_id' => $batch->id,
                    'type' => StockMovement::TYPE_SALE,
                    'quantity' => -$baseDeduct,
                    'balance_after' => $currentBalance,
                    'reference_type' => 'sale',
                    'reference_id' => $sale->id,
                    'user_id' => $cashier->id,
                    'note' => "Demo POS sale {$invoiceNo}",
                    'created_at' => $at,
                    'updated_at' => $at,
                ]);

                $createdItems[] = $saleItem;
            }

            foreach ($payments as $pay) {
                $pm = $paymentMethods[$pay['code']];
                SalePayment::query()->create([
                    'sale_id' => $sale->id,
                    'payment_method_id' => $pm->id,
                    'payment_method_code' => $pm->code,
                    'payment_method_name' => $pm->name,
                    'amount' => $pay['amount'],
                    'transaction_ref' => $pay['ref'] ?? null,
                    'created_at' => $at,
                    'updated_at' => $at,
                ]);
            }

            return ['sale' => $sale, 'items' => $createdItems];
        };

        // Last Month Sales (so "Last Month" dashboard filter has data)
        $createSale(
            $staff['cashier1'],
            null,
            $lastMonthDate,
            [
                ['med' => 'paracetamol', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 1400],
                ['med' => 'cetirizine', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 1650],
            ],
            [['code' => 'cash', 'amount' => 6100, 'received' => 10000]],
        );
        $createSale(
            $staff['cashier2'],
            null,
            $lastMonthDate->copy()->addDays(4),
            [
                ['med' => 'omeprazole', 'batch_index' => 0, 'qty' => 3, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 2800],
                ['med' => 'ors', 'batch_index' => 0, 'qty' => 5, 'unit_name' => 'Sachet', 'conversion' => 1, 'unit_price' => 400],
            ],
            [['code' => 'kpay', 'amount' => 10400, 'received' => 10400, 'ref' => 'KPAY-884120']],
        );

        // Current Month - Shift 1 Sales (Cashier 2)
        $saleForReturn1 = $createSale(
            $staff['cashier2'],
            $shift1,
            $closedShift1At->copy()->addHours(1),
            [
                ['med' => 'vitamin_c', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Tube (10s)', 'conversion' => 10, 'unit_price' => 4200],
                ['med' => 'paracetamol', 'batch_index' => 1, 'qty' => 3, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 1400],
            ],
            [['code' => 'cash', 'amount' => 12600, 'received' => 15000]],
        );

        $createSale(
            $staff['cashier2'],
            $shift1,
            $closedShift1At->copy()->addHours(3),
            [
                ['med' => 'metformin', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Box', 'conversion' => 100, 'unit_price' => 19000],
                ['med' => 'vitamin_d3', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Bottle (60s)', 'conversion' => 60, 'unit_price' => 21000],
            ],
            [['code' => 'wavepay', 'amount' => 40000, 'received' => 40000, 'ref' => 'WAVE-330911']],
        );

        $createSale(
            $staff['cashier2'],
            $shift1,
            $closedShift1At->copy()->addHours(5),
            [
                ['med' => 'cough_syrup', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Bottle', 'conversion' => 1, 'unit_price' => 5500],
                ['med' => 'povidone', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Bottle', 'conversion' => 1, 'unit_price' => 2800],
            ],
            [['code' => 'aya_pay', 'amount' => 13800, 'received' => 13800, 'ref' => 'AYA-772190']],
        );

        // Current Month - Shift 2 Sales (Cashier 1)
        $saleForReturn2 = $createSale(
            $staff['cashier1'],
            $shift2,
            $closedShift2At->copy()->addHours(2),
            [
                ['med' => 'diclofenac', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Tube', 'conversion' => 1, 'unit_price' => 4800],
                ['med' => 'ibuprofen', 'batch_index' => 1, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 2300],
            ],
            [['code' => 'cash', 'amount' => 14200, 'received' => 15000]],
        );

        $createSale(
            $staff['cashier1'],
            $shift2,
            $closedShift2At->copy()->addHours(4),
            [
                ['med' => 'amoxicillin', 'batch_index' => 1, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 3200],
                ['med' => 'omeprazole', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 2800],
                ['med' => 'ors', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Box (10s)', 'conversion' => 10, 'unit_price' => 3700],
            ],
            [
                ['code' => 'cash', 'amount' => 5700, 'received' => 5700],
                ['code' => 'kpay', 'amount' => 10000, 'received' => 10000, 'ref' => 'KPAY-902344'],
            ],
        );

        // Today - Live Open Shift Sales (Cashier 1)
        $createSale(
            $staff['cashier1'],
            $openShift,
            $openShiftAt->copy()->addMinutes(20),
            [
                ['med' => 'paracetamol', 'batch_index' => 1, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 1400],
                ['med' => 'vitamin_c', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Tube (10s)', 'conversion' => 10, 'unit_price' => 4200],
            ],
            [['code' => 'cash', 'amount' => 7000, 'received' => 10000]],
        );

        $createSale(
            $staff['cashier1'],
            $openShift,
            $openShiftAt->copy()->addMinutes(55),
            [
                ['med' => 'cetirizine', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 1650],
                ['med' => 'cough_syrup', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Bottle', 'conversion' => 1, 'unit_price' => 5500],
            ],
            [['code' => 'kpay', 'amount' => 8800, 'received' => 8800, 'ref' => 'KPAY-918821']],
        );

        $createSale(
            $staff['cashier1'],
            $openShift,
            $now->copy()->subMinutes(15),
            [
                ['med' => 'metformin', 'batch_index' => 0, 'qty' => 2, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 2000],
                ['med' => 'omeprazole', 'batch_index' => 0, 'qty' => 1, 'unit_name' => 'Strip', 'conversion' => 10, 'unit_price' => 2800],
            ],
            [
                ['code' => 'cash', 'amount' => 2800, 'received' => 2800],
                ['code' => 'wavepay', 'amount' => 4000, 'received' => 4000, 'ref' => 'WAVE-512004'],
            ],
        );

        // Update closed shifts' reconciled snapshots cleanly from their real metrics
        foreach ([$shift1, $shift2] as $closedShift) {
            $metrics = $closedShift->getLiveMetrics();
            $closedShift->update([
                'expected_cash' => $metrics['expected_cash'],
                'actual_cash' => $metrics['expected_cash'],
                'difference' => 0,
                'total_sales_amount' => $metrics['total_sales'],
                'total_cash_sales' => $metrics['cash_sales'],
                'total_digital_sales' => $metrics['digital_sales'],
                'total_transactions' => $metrics['transaction_count'],
            ]);
        }

        // Record today's invoice sequence value so next live POS sale doesn't collide
        if (isset($invoiceCounters[$todayKey])) {
            Sequence::query()->updateOrCreate(
                ['name' => 'invoice_'.$now->format('md'), 'year' => (int) $now->year],
                ['value' => $invoiceCounters[$todayKey]],
            );
        }

        // Seed 2 Demo Sale Returns
        $returnCounters = [];
        $nextReturnNumber = function (Carbon $at) use (&$returnCounters): string {
            $dateKey = $at->format('Y-md');
            $returnCounters[$dateKey] = ($returnCounters[$dateKey] ?? 0) + 1;

            return sprintf('RET-%s%02d', $dateKey, $returnCounters[$dateKey]);
        };

        $return1At = $closedShift1At->copy()->addHours(2);
        $this->seedReturnForSale(
            $saleForReturn1['sale'],
            $saleForReturn1['items'][0],
            1,
            true,
            $staff['cashier2']->id,
            'cash',
            'Customer bought extra tube by mistake',
            $return1At,
            $nextReturnNumber($return1At),
        );

        $return2At = $closedShift2At->copy()->addHours(3);
        $this->seedReturnForSale(
            $saleForReturn2['sale'],
            $saleForReturn2['items'][0],
            1,
            false,
            $staff['cashier1']->id,
            'cash',
            'Seal broken before opening; written off instead of restocking',
            $return2At,
            $nextReturnNumber($return2At),
        );

        if (isset($returnCounters[$todayKey])) {
            Sequence::query()->updateOrCreate(
                ['name' => 'return_'.$now->format('md'), 'year' => (int) $now->year],
                ['value' => $returnCounters[$todayKey]],
            );
        }
    }

    private function seedReturnForSale(
        Sale $sale,
        SaleItem $saleItem,
        int $qty,
        bool $restock,
        int $userId,
        string $refundMethod,
        string $reason,
        Carbon $at,
        string $returnNo,
    ): void {
        $subtotal = (float) $saleItem->unit_price * $qty;

        $saleReturn = SaleReturn::query()->create([
            'sale_id' => $sale->id,
            'return_no' => $returnNo,
            'processed_by' => $userId,
            'total' => $subtotal,
            'refund_method' => $refundMethod,
            'reason' => $reason,
            'notes' => 'Seeded showcase return record.',
            'created_at' => $at,
            'updated_at' => $at,
        ]);

        SaleReturnItem::query()->create([
            'sale_return_id' => $saleReturn->id,
            'sale_item_id' => $saleItem->id,
            'medicine_id' => $saleItem->medicine_id,
            'purchased_item_id' => $saleItem->purchased_item_id,
            'quantity' => $qty,
            'unit_price' => $saleItem->unit_price,
            'subtotal' => $subtotal,
            'restocked' => $restock,
            'created_at' => $at,
            'updated_at' => $at,
        ]);

        $saleItem->increment('returned_qty', $qty);
        $sale->increment('refunded_total', $subtotal);

        if ($restock && $saleItem->purchased_item_id) {
            $batch = PurchasedItem::query()->find($saleItem->purchased_item_id);
            $restoreUnits = $qty * max(1, (int) $saleItem->conversion_factor);

            if ($batch) {
                $batch->decrement('sold_qty', min($batch->sold_qty, $restoreUnits));
            }

            $balanceAfter = (int) PurchasedItem::query()
                ->where('medicine_id', $saleItem->medicine_id)
                ->sum(DB::raw('qty - sold_qty'));

            StockMovement::query()->create([
                'medicine_id' => $saleItem->medicine_id,
                'purchased_item_id' => $saleItem->purchased_item_id,
                'type' => StockMovement::TYPE_SALE_RETURNED,
                'quantity' => $restoreUnits,
                'balance_after' => $balanceAfter,
                'reference_type' => 'sale_return',
                'reference_id' => $saleReturn->id,
                'user_id' => $userId,
                'note' => "Return {$returnNo} restocked",
                'created_at' => $at,
                'updated_at' => $at,
            ]);
        }
    }

    /**
     * Seed storefront customer orders (completed, pending reserved, and cancelled).
     *
     * @param  array<int, Customer>  $customers
     * @param  array<string, Medicine>  $medicines
     * @param  array<string, array<int, PurchasedItem>>  $batches
     */
    private function seedOnlineOrders(
        array $customers,
        array $medicines,
        array $batches,
        int $adminId,
    ): void {
        $now = Carbon::now();
        $year = (int) $now->year;

        // 1. Completed online order
        $completedAt = $now->copy()->subDays(2);
        $order1 = Order::query()->create([
            'customer_id' => $customers[0]->id,
            'order_no' => sprintf('ORD-%d-%06d', $year, 1),
            'total' => 11100,
            'status' => 'completed',
            'reserved_at' => $completedAt,
            'reservation_expires_at' => $completedAt->copy()->addHours(24),
            'name' => $customers[0]->name,
            'email' => $customers[0]->email,
            'phone' => $customers[0]->phone ?? '09791234567',
            'address' => 'No. 42, University Avenue, Bahan Township, Yangon',
            'payment_method' => 'kpay',
            'transaction_id' => 'KPAY-ONL-10021',
            'created_at' => $completedAt,
            'updated_at' => $completedAt->copy()->addHours(2),
        ]);

        $this->attachOrderItem($order1, $medicines['paracetamol'], $batches['paracetamol'][1], 20, 150, $adminId, StockMovement::TYPE_ORDER, $completedAt);
        $this->attachOrderItem($order1, $medicines['vitamin_c'], $batches['vitamin_c'][0], 18, 450, $adminId, StockMovement::TYPE_ORDER, $completedAt);

        // 2. Pending online order (with active stock reservation)
        $pendingAt = $now->copy()->subHours(3);
        $order2 = Order::query()->create([
            'customer_id' => $customers[1]->id,
            'order_no' => sprintf('ORD-%d-%06d', $year, 2),
            'total' => 11300,
            'status' => 'pending',
            'reserved_at' => $pendingAt,
            'reservation_expires_at' => $pendingAt->copy()->addHours(24),
            'name' => $customers[1]->name,
            'email' => $customers[1]->email,
            'phone' => $customers[1]->phone ?? '09421112233',
            'address' => 'No. 18, Insein Road, Hlaing Township, Yangon',
            'payment_method' => 'wavepay',
            'transaction_id' => 'WAVE-ONL-20419',
            'created_at' => $pendingAt,
            'updated_at' => $pendingAt,
        ]);

        $this->attachOrderItem($order2, $medicines['cough_syrup'], $batches['cough_syrup'][0], 1, 5500, $adminId, StockMovement::TYPE_ORDER_RESERVED, $pendingAt);
        $this->attachOrderItem($order2, $medicines['povidone'], $batches['povidone'][0], 2, 2800, $adminId, StockMovement::TYPE_ORDER_RESERVED, $pendingAt);
        // Sync exact total for order2: 5500 + 5600 = 11100
        $order2->update(['total' => 11100]);

        // 3. Cancelled online order (no active stock deduction)
        $cancelledAt = $now->copy()->subDays(4);
        $order3 = Order::query()->create([
            'customer_id' => $customers[0]->id,
            'order_no' => sprintf('ORD-%d-%06d', $year, 3),
            'total' => 4500,
            'status' => 'cancelled',
            'reserved_at' => $cancelledAt,
            'reservation_expires_at' => $cancelledAt->copy()->addHours(24),
            'cancelled_at' => $cancelledAt->copy()->addHours(1),
            'cancellation_reason' => 'Customer requested cancellation before dispatch',
            'name' => $customers[0]->name,
            'email' => $customers[0]->email,
            'phone' => $customers[0]->phone ?? '09791234567',
            'address' => 'No. 42, University Avenue, Bahan Township, Yangon',
            'payment_method' => 'cod',
            'transaction_id' => null,
            'created_at' => $cancelledAt,
            'updated_at' => $cancelledAt->copy()->addHours(1),
        ]);

        OrderItem::query()->create([
            'order_id' => $order3->id,
            'medicine_id' => $medicines['antacid']->id,
            'qty' => 1,
            'price' => 4500,
            'created_at' => $cancelledAt,
            'updated_at' => $cancelledAt,
        ]);

        Sequence::query()->updateOrCreate(
            ['name' => 'order', 'year' => $year],
            ['value' => 3],
        );
    }

    private function attachOrderItem(
        Order $order,
        Medicine $medicine,
        PurchasedItem $batch,
        int $qty,
        float $price,
        int $userId,
        string $movementType,
        Carbon $at,
    ): void {
        $orderItem = OrderItem::query()->create([
            'order_id' => $order->id,
            'medicine_id' => $medicine->id,
            'qty' => $qty,
            'price' => $price,
            'created_at' => $at,
            'updated_at' => $at,
        ]);

        $batch->increment('sold_qty', $qty);

        OrderItemStock::query()->create([
            'order_item_id' => $orderItem->id,
            'purchased_item_id' => $batch->id,
            'quantity' => $qty,
            'created_at' => $at,
            'updated_at' => $at,
        ]);

        $balanceAfter = (int) PurchasedItem::query()
            ->where('medicine_id', $medicine->id)
            ->sum(DB::raw('qty - sold_qty'));

        StockMovement::query()->create([
            'medicine_id' => $medicine->id,
            'purchased_item_id' => $batch->id,
            'type' => $movementType,
            'quantity' => -$qty,
            'balance_after' => $balanceAfter,
            'reference_type' => 'order',
            'reference_id' => $order->id,
            'user_id' => $userId,
            'note' => "Demo online order {$order->order_no}",
            'created_at' => $at,
            'updated_at' => $at,
        ]);
    }
}
