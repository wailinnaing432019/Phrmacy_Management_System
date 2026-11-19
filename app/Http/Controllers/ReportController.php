<?php

namespace App\Http\Controllers;

use App\Models\CashierShift;
use App\Models\Medicine;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use App\Models\SaleReturn;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /**
     * Display the main Reports & Analytics dashboard.
     */
    public function index(Request $request)
    {
        [$startDate, $endDate, $period] = $this->resolveDateRange($request);
        $cashierId = $request->input('cashier_id');

        // 1. Sales Summary
        $salesQuery = Sale::query()->whereBetween('created_at', [$startDate, $endDate]);
        if ($cashierId && $cashierId !== 'all') {
            $salesQuery->where('sale_by', $cashierId);
        }

        $grossSales = (float) (clone $salesQuery)->sum('total');
        $refundsTotal = (float) (clone $salesQuery)->sum('refunded_total');
        $netSales = max(0, $grossSales - $refundsTotal);
        $totalOrders = (int) (clone $salesQuery)->count();
        $avgOrderValue = $totalOrders > 0 ? round($grossSales / $totalOrders, 2) : 0;

        $saleIds = (clone $salesQuery)->pluck('id');

        $totalItemsSold = (int) SaleItem::query()
            ->whereIn('sale_id', $saleIds)
            ->sum('quantity');

        // 2. Payment Methods Breakdown
        $paymentsBreakdown = SalePayment::query()
            ->whereIn('sale_id', $saleIds)
            ->selectRaw('payment_method_name, payment_method_code, SUM(amount) as total_amount, COUNT(*) as count')
            ->groupBy('payment_method_name', 'payment_method_code')
            ->orderByDesc('total_amount')
            ->get()
            ->map(function ($p) use ($grossSales) {
                $amt = (float) $p->total_amount;
                $pct = $grossSales > 0 ? round(($amt / $grossSales) * 100, 1) : 0;

                return [
                    'name' => $p->payment_method_name ?: ucfirst($p->payment_method_code),
                    'code' => $p->payment_method_code,
                    'amount' => $amt,
                    'count' => (int) $p->count,
                    'percentage' => $pct,
                ];
            });

        // 3. Daily Sales Trends
        $dailyTrends = (clone $salesQuery)
            ->selectRaw('DATE(created_at) as sale_date, COUNT(*) as invoice_count, SUM(total) as daily_gross, SUM(refunded_total) as daily_refunds')
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('sale_date', 'asc')
            ->get()
            ->map(function ($d) {
                $gross = (float) $d->daily_gross;
                $refund = (float) $d->daily_refunds;

                return [
                    'date' => $d->sale_date,
                    'formatted_date' => Carbon::parse($d->sale_date)->format('M d, Y'),
                    'day_name' => Carbon::parse($d->sale_date)->format('D'),
                    'invoices' => (int) $d->invoice_count,
                    'gross' => $gross,
                    'refunds' => $refund,
                    'net' => max(0, $gross - $refund),
                ];
            });

        // 4. Cashier Shifts & Cash Discrepancies
        $shiftsQuery = CashierShift::query()
            ->with('user')
            ->whereBetween('opened_at', [$startDate, $endDate]);

        if ($cashierId && $cashierId !== 'all') {
            $shiftsQuery->where('user_id', $cashierId);
        }

        $allShifts = (clone $shiftsQuery)->latest('opened_at')->get();
        $totalShifts = $allShifts->count();
        $closedShifts = $allShifts->where('status', 'closed');
        $netCashDiscrepancy = (float) $closedShifts->sum('difference');

        $shiftsList = $allShifts->map(function ($shift) {
            $live = $shift->status === 'open' ? $shift->getLiveMetrics() : null;

            return [
                'id' => $shift->id,
                'uuid' => $shift->uuid,
                'shift_number' => $shift->shift_number,
                'cashier_name' => $shift->user?->name ?? 'Unknown',
                'status' => $shift->status,
                'opened_at' => $shift->opened_at?->format('Y-m-d H:i'),
                'closed_at' => $shift->closed_at?->format('Y-m-d H:i'),
                'starting_cash' => (float) $shift->starting_cash,
                'expected_cash' => $shift->status === 'open' ? $live['expected_cash'] : (float) $shift->expected_cash,
                'actual_cash' => $shift->actual_cash !== null ? (float) $shift->actual_cash : null,
                'difference' => $shift->difference !== null ? (float) $shift->difference : null,
                'total_sales' => $shift->status === 'open' ? $live['total_sales'] : (float) $shift->total_sales_amount,
                'total_cash_sales' => $shift->status === 'open' ? $live['cash_sales'] : (float) $shift->total_cash_sales,
                'total_digital_sales' => $shift->status === 'open' ? $live['digital_sales'] : (float) $shift->total_digital_sales,
            ];
        });

        // 5. Medicine Velocity: Top Selling Drugs
        $topMedicines = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->join('medicines', 'medicines.id', '=', 'sale_items.medicine_id')
            ->leftJoin('categories', 'categories.id', '=', 'medicines.category_id')
            ->whereBetween('sales.created_at', [$startDate, $endDate])
            ->when($cashierId && $cashierId !== 'all', fn ($q) => $q->where('sales.sale_by', $cashierId))
            ->selectRaw('
                medicines.id,
                medicines.uuid,
                medicines.name,
                medicines.medicine_barcode,
                medicines.qty as current_stock,
                medicines.base_unit,
                categories.name as category_name,
                SUM(sale_items.quantity) as sold_qty,
                SUM(sale_items.subtotal) as total_revenue
            ')
            ->groupBy('medicines.id', 'medicines.uuid', 'medicines.name', 'medicines.medicine_barcode', 'medicines.qty', 'medicines.base_unit', 'categories.name')
            ->orderByDesc('sold_qty')
            ->limit(10)
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'uuid' => $m->uuid,
                'name' => $m->name,
                'barcode' => $m->medicine_barcode,
                'category' => $m->category_name ?? 'General',
                'current_stock' => (int) $m->current_stock,
                'unit' => $m->base_unit ?? 'pcs',
                'sold_qty' => (int) $m->sold_qty,
                'total_revenue' => (float) $m->total_revenue,
            ]);

        // 6. Slow Moving / Low Velocity Medicines (In stock but zero sales in period)
        $soldMedIds = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->whereBetween('sales.created_at', [$startDate, $endDate])
            ->pluck('sale_items.medicine_id')
            ->unique();

        $slowMovingMedicines = Medicine::query()
            ->with('category')
            ->whereNotIn('id', $soldMedIds)
            ->where('qty', '>', 0)
            ->orderByDesc('qty')
            ->limit(8)
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'uuid' => $m->uuid,
                'name' => $m->name,
                'barcode' => $m->medicine_barcode,
                'category' => $m->category?->name ?? 'General',
                'current_stock' => (int) $m->qty,
                'unit' => $m->base_unit ?? 'pcs',
                'selling_price' => (float) $m->selling_price,
            ]);

        // 7. Returns & Refunds Summary
        $returnsQuery = SaleReturn::query()
            ->whereBetween('created_at', [$startDate, $endDate]);

        $returnsCount = (clone $returnsQuery)->count();
        $returnsAmount = (float) (clone $returnsQuery)->sum('total');

        $returnsByReason = (clone $returnsQuery)
            ->selectRaw('reason, COUNT(*) as count, SUM(total) as amount')
            ->groupBy('reason')
            ->orderByDesc('amount')
            ->get()
            ->map(fn ($r) => [
                'reason' => $r->reason ?: 'Unspecified',
                'count' => (int) $r->count,
                'amount' => (float) $r->amount,
            ]);

        // Cashiers list for filter
        $cashiers = User::query()
            ->whereIn('role', ['cashier', 'admin'])
            ->select('id', 'name', 'role')
            ->get();

        return Inertia::render('reports/Index', [
            'summary' => [
                'gross_sales' => $grossSales,
                'refunds_total' => $refundsTotal,
                'net_sales' => $netSales,
                'total_orders' => $totalOrders,
                'average_order_value' => $avgOrderValue,
                'items_sold_count' => $totalItemsSold,
                'total_shifts' => $totalShifts,
                'net_cash_discrepancy' => $netCashDiscrepancy,
                'returns_count' => $returnsCount,
                'returns_amount' => $returnsAmount,
            ],
            'payment_methods_breakdown' => $paymentsBreakdown,
            'daily_trends' => $dailyTrends,
            'shifts_list' => $shiftsList,
            'top_medicines' => $topMedicines,
            'slow_moving_medicines' => $slowMovingMedicines,
            'returns_by_reason' => $returnsByReason,
            'cashiers' => $cashiers,
            'filters' => [
                'period' => $period,
                'start_date' => $startDate->format('Y-m-d'),
                'end_date' => $endDate->format('Y-m-d'),
                'cashier_id' => $cashierId ?: 'all',
            ],
        ]);
    }

    /**
     * Export sales & transactions report as CSV.
     */
    public function export(Request $request): StreamedResponse
    {
        [$startDate, $endDate, $period] = $this->resolveDateRange($request);
        $cashierId = $request->input('cashier_id');

        $sales = Sale::query()
            ->with(['user', 'payments'])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->when($cashierId && $cashierId !== 'all', fn ($q) => $q->where('sale_by', $cashierId))
            ->orderBy('created_at', 'desc')
            ->get();

        $fileName = 'sales_report_'.$startDate->format('Ymd').'_to_'.$endDate->format('Ymd').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($sales) {
            $handle = fopen('php://output', 'w');
            // Write UTF-8 BOM for Excel compatibility
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));

            // Header row
            fputcsv($handle, [
                'Invoice No',
                'Date & Time',
                'Cashier',
                'Gross Total (MMK)',
                'Refunded Total (MMK)',
                'Net Total (MMK)',
                'Primary Payment Method',
                'All Payments Breakdown',
            ]);

            foreach ($sales as $sale) {
                $paymentsDetail = $sale->payments->map(function ($p) {
                    return "{$p->payment_method_name}: ".number_format($p->amount);
                })->implode(' | ');

                $netTotal = max(0, (float) $sale->total - (float) $sale->refunded_total);

                fputcsv($handle, [
                    $sale->invoice_no,
                    $sale->created_at?->format('Y-m-d H:i:s'),
                    $sale->user?->name ?? 'Unknown',
                    number_format($sale->total, 2, '.', ''),
                    number_format($sale->refunded_total, 2, '.', ''),
                    number_format($netTotal, 2, '.', ''),
                    strtoupper($sale->payment_method),
                    $paymentsDetail ?: strtoupper($sale->payment_method),
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Resolve start and end dates from user input or period presets.
     */
    private function resolveDateRange(Request $request): array
    {
        $period = $request->input('period', 'this_month');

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
                $start = $request->filled('start_date')
                    ? Carbon::parse($request->input('start_date'))->startOfDay()
                    : Carbon::now()->startOfMonth();
                $end = $request->filled('end_date')
                    ? Carbon::parse($request->input('end_date'))->endOfDay()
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
}
