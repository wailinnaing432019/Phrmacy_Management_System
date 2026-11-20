<?php

namespace App\Services\Dashboard;

use App\Models\CashierShift;
use App\Models\Medicine;
use App\Models\PurchasedItem;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use App\Repositories\Dashboard\DashboardRepositoryInterface;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    public function __construct(
        private readonly DashboardRepositoryInterface $dashboard,
    ) {}

    /**
     * Resolve start date, end date, and period from filters.
     */
    public function resolveDateRange(array $filters = []): array
    {
        $period = $filters['period'] ?? 'this_month';

        switch ($period) {
            case 'today':
                $start = Carbon::today()->startOfDay();
                $end = Carbon::today()->endOfDay();
                break;
            case 'yesterday':
                $start = Carbon::yesterday()->startOfDay();
                $end = Carbon::yesterday()->endOfDay();
                break;
            case 'this_week':
                $start = Carbon::now()->startOfWeek();
                $end = Carbon::now()->endOfWeek();
                break;
            case 'last_week':
                $start = Carbon::now()->subWeek()->startOfWeek();
                $end = Carbon::now()->subWeek()->endOfWeek();
                break;
            case 'this_month':
                $start = Carbon::now()->startOfMonth();
                $end = Carbon::now()->endOfMonth();
                break;
            case 'last_month':
                $start = Carbon::now()->subMonth()->startOfMonth();
                $end = Carbon::now()->subMonth()->endOfMonth();
                break;
            case 'custom':
                $start = ! empty($filters['start_date'])
                    ? Carbon::parse($filters['start_date'])->startOfDay()
                    : Carbon::now()->startOfMonth();
                $end = ! empty($filters['end_date'])
                    ? Carbon::parse($filters['end_date'])->endOfDay()
                    : Carbon::now()->endOfDay();
                break;
            default:
                $period = 'this_month';
                $start = Carbon::now()->startOfMonth();
                $end = Carbon::now()->endOfMonth();
                break;
        }

        return [$start, $end, $period];
    }

    /**
     * Comprehensive real-world pharmacy dashboard metrics.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function metrics(array $filters = []): array
    {
        [$startDate, $endDate, $period] = $this->resolveDateRange($filters);

        // 1. Period Financials
        $periodSales = (float) Sale::query()->whereBetween('created_at', [$startDate, $endDate])->sum('total');
        $periodRefunds = (float) Sale::query()->whereBetween('created_at', [$startDate, $endDate])->sum('refunded_total');
        $periodNetSales = max(0, $periodSales - $periodRefunds);
        $periodOrdersCount = (int) Sale::query()->whereBetween('created_at', [$startDate, $endDate])->count();
        $periodAvgVoucher = $periodOrdersCount > 0 ? round($periodSales / $periodOrdersCount, 2) : 0;

        $saleIds = Sale::query()->whereBetween('created_at', [$startDate, $endDate])->pluck('id');

        $periodItemsSold = (int) SaleItem::query()
            ->whereIn('sale_id', $saleIds)
            ->sum('quantity');

        $periodPurchases = (float) PurchasedItem::query()
            ->whereBetween('created_at', [$startDate, $endDate])
            ->sum(DB::raw('qty * unit_price'));

        // Lifetime metrics
        $lifetimeRevenue = (float) Sale::query()->sum('total');
        $lifetimeCost = (float) PurchasedItem::query()->sum(DB::raw('qty * unit_price'));

        // 2. Live Active Cashier Shift (Current real-time operational status)
        $activeShift = CashierShift::query()
            ->with('user')
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();

        $activeShiftData = null;
        if ($activeShift) {
            $liveMetrics = $activeShift->getLiveMetrics();
            $activeShiftData = [
                'id' => $activeShift->id,
                'uuid' => $activeShift->uuid,
                'shift_number' => $activeShift->shift_number,
                'cashier_name' => $activeShift->user?->name ?? 'Unknown',
                'opened_at' => $activeShift->opened_at?->format('h:i A'),
                'opened_at_date' => $activeShift->opened_at?->format('M d, Y'),
                'duration' => $activeShift->opened_at ? now()->diffForHumans($activeShift->opened_at, true) : 'Active',
                'starting_cash' => (float) $activeShift->starting_cash,
                'drawer_cash' => (float) $liveMetrics['expected_cash'],
                'total_sales' => (float) $liveMetrics['total_sales'],
                'transaction_count' => (int) $liveMetrics['transaction_count'],
            ];
        }

        // 3. Payment Channels Split in Period (Cash vs Digital Wallets)
        $cashTotal = (float) SalePayment::query()
            ->whereIn('sale_id', $saleIds)
            ->where('payment_method_code', 'cash')
            ->sum('amount');

        $digitalTotal = (float) SalePayment::query()
            ->whereIn('sale_id', $saleIds)
            ->where('payment_method_code', '!=', 'cash')
            ->sum('amount');

        $totalPayment = $cashTotal + $digitalTotal;

        $paymentChannels = SalePayment::query()
            ->whereIn('sale_id', $saleIds)
            ->selectRaw('payment_method_name, payment_method_code, SUM(amount) as amount, COUNT(*) as count')
            ->groupBy('payment_method_name', 'payment_method_code')
            ->orderByDesc('amount')
            ->get()
            ->map(function ($p) use ($totalPayment) {
                $amt = (float) $p->amount;
                $pct = $totalPayment > 0 ? round(($amt / $totalPayment) * 100, 1) : 0;

                return [
                    'name' => $p->payment_method_name ?: ucfirst($p->payment_method_code),
                    'code' => $p->payment_method_code,
                    'amount' => $amt,
                    'count' => (int) $p->count,
                    'percentage' => $pct,
                ];
            });

        $paymentSplit = [
            'cash_total' => $cashTotal,
            'cash_percentage' => $totalPayment > 0 ? round(($cashTotal / $totalPayment) * 100, 1) : 0,
            'digital_total' => $digitalTotal,
            'digital_percentage' => $totalPayment > 0 ? round(($digitalTotal / $totalPayment) * 100, 1) : 0,
            'total_payment' => $totalPayment,
            'channels' => $paymentChannels,
        ];

        // 4. Daily Sales Velocity for the Period (Area Chart)
        $salesByDate = Sale::query()
            ->whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw('DATE(created_at) as sale_date, SUM(total) as daily_total, COUNT(*) as daily_orders')
            ->groupBy(DB::raw('DATE(created_at)'))
            ->get()
            ->keyBy('sale_date');

        $dailySales = collect();
        $periodDays = CarbonPeriod::create($startDate->copy()->startOfDay(), $endDate->copy()->startOfDay());
        foreach ($periodDays as $day) {
            $dateKey = $day->format('Y-m-d');
            $record = $salesByDate->get($dateKey);

            $dailySales->push([
                'day' => (int) $day->format('d'),
                'date' => $day->format('M d'),
                'day_name' => $day->format('D'),
                'total' => $record ? (float) $record->daily_total : 0,
                'orders' => $record ? (int) $record->daily_orders : 0,
            ]);
        }

        // 5. Top 5 Best-Selling Medicines in Period
        $topMedicines = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->join('medicines', 'medicines.id', '=', 'sale_items.medicine_id')
            ->leftJoin('categories', 'categories.id', '=', 'medicines.category_id')
            ->whereBetween('sales.created_at', [$startDate, $endDate])
            ->selectRaw('
                medicines.id,
                medicines.name,
                categories.name as category_name,
                SUM(sale_items.quantity) as sold_qty,
                SUM(sale_items.subtotal) as sales
            ')
            ->groupBy('medicines.id', 'medicines.name', 'categories.name')
            ->orderByDesc('sales')
            ->limit(5)
            ->get()
            ->map(fn ($m) => [
                'name' => $m->name,
                'category' => $m->category_name ?? 'General',
                'sold_qty' => (int) $m->sold_qty,
                'sales' => (float) $m->sales,
            ]);

        // 6. Live Recent Sales Stream (Last 6 vouchers)
        $recentSales = Sale::query()
            ->with(['user', 'items.medicine'])
            ->latest('created_at')
            ->limit(6)
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'invoice_no' => $s->invoice_no,
                'cashier_name' => $s->user?->name ?? 'Unknown',
                'payment_method' => strtoupper($s->payment_method),
                'total' => (float) $s->total,
                'items_count' => $s->items->count(),
                'created_at' => $s->created_at?->format('h:i A'),
                'time_ago' => $s->created_at?->diffForHumans(),
            ]);

        // 7. Inventory Health Overview & Alerts
        $expiredCount = (int) PurchasedItem::query()
            ->whereDate('exp_date', '<', today())
            ->whereColumn('qty', '>', 'sold_qty')
            ->count();

        $nearExpiryCount = (int) PurchasedItem::query()
            ->whereBetween('exp_date', [today(), today()->addDays(30)])
            ->whereColumn('qty', '>', 'sold_qty')
            ->count();

        $medicinesWithSellable = Medicine::query()
            ->withSellableQty()
            ->get();

        $lowStockCount = $medicinesWithSellable
            ->filter(fn ($m) => ($m->sellable_qty ?? 0) > 0 && ($m->sellable_qty ?? 0) <= $m->stock_limit)
            ->count();

        $outOfStockCount = $medicinesWithSellable
            ->filter(fn ($m) => ($m->sellable_qty ?? 0) <= 0)
            ->count();

        $inventoryHealth = [
            'expired_count' => $expiredCount,
            'near_expiry_count' => $nearExpiryCount,
            'low_stock_count' => $lowStockCount,
            'out_of_stock_count' => $outOfStockCount,
        ];

        // Specific urgent medicine alerts list
        $medicineAlerts = $this->dashboard->medicineAlerts();

        return [
            // Period Financials
            'period_sales' => $periodSales,
            'period_refunds' => $periodRefunds,
            'period_net_sales' => $periodNetSales,
            'period_orders_count' => $periodOrdersCount,
            'period_items_sold' => $periodItemsSold,
            'period_purchases' => $periodPurchases,
            'period_avg_voucher' => $periodAvgVoucher,
            'lifetime_revenue' => $lifetimeRevenue,
            'lifetime_cost' => $lifetimeCost,

            // Backwards compatibility keys
            'total_sales_today' => $this->dashboard->totalSalesToday(),
            'total_purchases_today' => $this->dashboard->totalPurchasesToday(),
            'total_revenue' => $lifetimeRevenue,
            'total_cost' => $lifetimeCost,

            // Real-world operational widgets
            'active_shift' => $activeShiftData,
            'payment_split' => $paymentSplit,
            'recent_sales' => $recentSales,
            'daily_sales' => $dailySales->values(),
            'top_medicines' => $topMedicines,
            'inventory_health' => $inventoryHealth,
            'medicine_alerts' => $medicineAlerts,

            // Filters
            'filters' => [
                'period' => $period,
                'start_date' => $startDate->format('Y-m-d'),
                'end_date' => $endDate->format('Y-m-d'),
            ],
        ];
    }
}
