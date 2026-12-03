<?php

namespace App\Services\Report;

use App\Models\CashierShift;
use App\Models\Medicine;
use App\Models\Order;
use App\Models\PurchasedItem;
use App\Models\Sale;
use App\Models\SalePayment;
use App\Models\SaleReturn;
use App\Models\StockMovement;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class ReportAnalyticsService
{
    /**
     * Resolve start and end dates from period presets or custom dates.
     *
     * @return array{0: Carbon, 1: Carbon, 2: string}
     */
    public function resolveDateRange(Request|array $input): array
    {
        $period = $input instanceof Request
            ? (string) $input->input('period', 'this_month')
            : (string) ($input['period'] ?? 'this_month');

        $startInput = $input instanceof Request ? $input->input('start_date') : ($input['start_date'] ?? null);
        $endInput = $input instanceof Request ? $input->input('end_date') : ($input['end_date'] ?? null);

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
                $start = ! empty($startInput)
                    ? Carbon::parse($startInput)->startOfDay()
                    : Carbon::now()->startOfMonth();
                $end = ! empty($endInput)
                    ? Carbon::parse($endInput)->endOfDay()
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
     * Build a complete, DB-portable analytics dataset including Profit & Loss
     * metrics tailored for both accountants and non-accountant store owners.
     *
     * @return array<string, mixed>
     */
    public function buildWorkbookData(Carbon $startDate, Carbon $endDate, string $period, ?string $cashierId = 'all'): array
    {
        $isAllCashiers = empty($cashierId) || $cashierId === 'all';
        $cashierName = 'All Staff / Cashiers';
        if (! $isAllCashiers) {
            $cashierName = User::query()->whereKey($cashierId)->value('name') ?? "Staff #{$cashierId}";
        }

        // Load POS sales with items, batch costs, payments, and returns
        $sales = Sale::query()
            ->with([
                'user',
                'payments',
                'items.medicine.category',
                'items.purchasedItem',
                'returns.items.purchasedItem',
                'returns.items.saleItem',
            ])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->when(! $isAllCashiers, fn ($q) => $q->where('sale_by', $cashierId))
            ->orderByDesc('created_at')
            ->get();

        // Preload fallback batch unit cost per medicine for items missing purchased_item_id
        $medicineIds = $sales->flatMap(fn ($s) => $s->items->pluck('medicine_id'))->unique()->values();

        // Online orders (included in full-store mode when all cashiers selected)
        $orders = collect();
        if ($isAllCashiers) {
            $orders = Order::query()
                ->with(['items.medicine.category', 'items.orderItemStock.purchasedItem'])
                ->whereBetween('created_at', [$startDate, $endDate])
                ->orderByDesc('created_at')
                ->get();

            $medicineIds = $medicineIds
                ->merge($orders->flatMap(fn ($o) => $o->items->pluck('medicine_id')))
                ->unique()
                ->values();
        }

        $fallbackCosts = $this->loadFallbackMedicineCosts($medicineIds);

        // Process POS invoices and per-medicine Profit & Loss aggregation
        $itemBreakdown = [];
        $salesRows = $sales->map(function (Sale $sale) use (&$itemBreakdown, $fallbackCosts) {
            // Map restocked return quantities & cost per sale_item_id
            $restockedQtyBySaleItem = [];
            $restockedCostBySaleItem = [];

            foreach ($sale->returns as $ret) {
                foreach ($ret->items as $retItem) {
                    if (! $retItem->restocked) {
                        continue;
                    }
                    $sid = (int) $retItem->sale_item_id;
                    $conv = max(1, (int) ($retItem->saleItem?->conversion_factor ?? 1));
                    $unitCost = $this->resolveUnitCost(
                        $retItem->purchasedItem?->unit_price,
                        (int) $retItem->medicine_id,
                        $fallbackCosts
                    );
                    $baseQty = (int) $retItem->quantity * $conv;
                    $restockedQtyBySaleItem[$sid] = ($restockedQtyBySaleItem[$sid] ?? 0) + $baseQty;
                    $restockedCostBySaleItem[$sid] = ($restockedCostBySaleItem[$sid] ?? 0.0) + ($baseQty * $unitCost);
                }
            }

            $saleCost = 0.0;
            $gross = (float) $sale->total;
            $refunded = (float) $sale->refunded_total;
            $netRevenue = max(0.0, $gross - $refunded);
            $refundRatio = $gross > 0 ? min(1.0, $refunded / $gross) : 0.0;

            foreach ($sale->items as $item) {
                $conv = max(1, (int) ($item->conversion_factor ?: 1));
                $baseQtySold = (int) $item->quantity * $conv;
                $unitCost = $this->resolveUnitCost(
                    $item->purchasedItem?->unit_price,
                    (int) $item->medicine_id,
                    $fallbackCosts
                );

                $lineGrossCost = $baseQtySold * $unitCost;
                $lineRestockedQty = $restockedQtyBySaleItem[$item->id] ?? 0;
                $lineRestockedCost = $restockedCostBySaleItem[$item->id] ?? 0.0;
                $lineNetCost = max(0.0, $lineGrossCost - $lineRestockedCost);

                $saleCost += $lineNetCost;

                $lineNetQty = max(0, $baseQtySold - $lineRestockedQty);
                $lineNetRevenue = max(0.0, (float) $item->subtotal * (1.0 - $refundRatio));

                $this->accumulateMedicineBreakdown(
                    $itemBreakdown,
                    $item->medicine,
                    (int) $item->medicine_id,
                    $lineNetQty,
                    $lineNetRevenue,
                    $lineNetCost
                );
            }

            $paymentsDetail = $sale->payments
                ->map(fn ($p) => ($p->payment_method_name ?: strtoupper((string) $p->payment_method_code)).': '.number_format((float) $p->amount))
                ->implode(' | ');

            return [
                'invoice_no' => $sale->invoice_no,
                'date' => $sale->created_at?->format('Y-m-d') ?? '',
                'time' => $sale->created_at?->format('H:i:s') ?? '',
                'cashier' => $sale->user?->name ?? 'Unknown',
                'primary_payment' => strtoupper((string) $sale->payment_method),
                'payments_detail' => $paymentsDetail ?: strtoupper((string) $sale->payment_method),
                'items_count' => $sale->items->count(),
                'gross_sales' => round($gross, 2),
                'refunded_total' => round($refunded, 2),
                'net_revenue' => round($netRevenue, 2),
                'cogs' => round($saleCost, 2),
                'profit' => round($netRevenue - $saleCost, 2),
            ];
        });

        // Process Online Orders
        $orderRows = $orders->map(function (Order $order) use (&$itemBreakdown, $fallbackCosts) {
            $orderCost = 0.0;
            $isCompleted = $order->status === 'completed';

            foreach ($order->items as $item) {
                $itemCost = 0.0;
                if ($item->orderItemStock->isNotEmpty()) {
                    foreach ($item->orderItemStock as $alloc) {
                        $unitCost = $this->resolveUnitCost(
                            $alloc->purchasedItem?->unit_price,
                            (int) $item->medicine_id,
                            $fallbackCosts
                        );
                        $itemCost += (int) $alloc->quantity * $unitCost;
                    }
                } else {
                    $unitCost = $this->resolveUnitCost(null, (int) $item->medicine_id, $fallbackCosts);
                    $itemCost = (int) $item->qty * $unitCost;
                }

                $orderCost += $itemCost;

                if ($isCompleted) {
                    $this->accumulateMedicineBreakdown(
                        $itemBreakdown,
                        $item->medicine,
                        (int) $item->medicine_id,
                        (int) $item->qty,
                        (float) $item->qty * (float) $item->price,
                        $itemCost
                    );
                }
            }

            $orderRevenue = $isCompleted ? (float) $order->total : 0.0;
            $realizedCost = $isCompleted ? $orderCost : 0.0;

            return [
                'order_no' => $order->order_no,
                'date' => $order->created_at?->format('Y-m-d') ?? '',
                'customer_name' => $order->customer?->name ?? $order->name ?? 'Guest',
                'phone' => $order->phone ?? '-',
                'status' => ucfirst((string) $order->status),
                'payment_method' => strtoupper((string) ($order->payment_method ?? 'CASH')),
                'order_total' => round((float) $order->total, 2),
                'realized_revenue' => round($orderRevenue, 2),
                'cogs' => round($realizedCost, 2),
                'profit' => round($orderRevenue - $realizedCost, 2),
            ];
        });

        // Item Profit & Loss sorted by Net Revenue desc
        $itemRows = collect($itemBreakdown)
            ->sortByDesc('net_revenue')
            ->values();

        // Payment breakdown across filtered sales
        $saleIds = $sales->pluck('id');
        $grossSales = (float) $salesRows->sum('gross_sales');

        $paymentRows = SalePayment::query()
            ->whereIn('sale_id', $saleIds)
            ->selectRaw('payment_method_name, payment_method_code, SUM(amount) as total_amount, COUNT(*) as tx_count')
            ->groupBy('payment_method_name', 'payment_method_code')
            ->orderByDesc('total_amount')
            ->get()
            ->map(function ($p) use ($grossSales) {
                $amt = (float) $p->total_amount;

                return [
                    'name' => $p->payment_method_name ?: ucfirst((string) $p->payment_method_code),
                    'code' => strtoupper((string) $p->payment_method_code),
                    'count' => (int) $p->tx_count,
                    'amount' => round($amt, 2),
                    'share_pct' => $grossSales > 0 ? round($amt / $grossSales, 4) : 0.0,
                ];
            });

        // Cashier Shifts
        $shifts = CashierShift::query()
            ->with('user')
            ->whereBetween('opened_at', [$startDate, $endDate])
            ->when(! $isAllCashiers, fn ($q) => $q->where('user_id', $cashierId))
            ->orderByDesc('opened_at')
            ->get();

        $netCashDiscrepancy = (float) $shifts->where('status', 'closed')->sum('difference');

        $shiftRows = $shifts->map(function (CashierShift $shift) {
            $live = $shift->status === 'open' ? $shift->getLiveMetrics() : null;
            $diff = $shift->difference !== null ? (float) $shift->difference : null;

            $auditStatus = 'Still Open';
            if ($shift->status === 'closed' && $diff !== null) {
                $auditStatus = abs($diff) < 0.01
                    ? 'Balanced'
                    : ($diff > 0 ? 'Cash Over' : 'Cash Short');
            }

            return [
                'shift_number' => $shift->shift_number,
                'cashier' => $shift->user?->name ?? 'Unknown',
                'status' => ucfirst((string) $shift->status),
                'opened_at' => $shift->opened_at?->format('Y-m-d H:i') ?? '',
                'closed_at' => $shift->closed_at?->format('Y-m-d H:i') ?? '-',
                'starting_cash' => round((float) $shift->starting_cash, 2),
                'expected_cash' => round($shift->status === 'open' ? (float) $live['expected_cash'] : (float) $shift->expected_cash, 2),
                'actual_cash' => $shift->actual_cash !== null ? round((float) $shift->actual_cash, 2) : null,
                'difference' => $diff !== null ? round($diff, 2) : null,
                'audit_status' => $auditStatus,
                'total_sales' => round($shift->status === 'open' ? (float) $live['total_sales'] : (float) $shift->total_sales_amount, 2),
                'cash_sales' => round($shift->status === 'open' ? (float) $live['cash_sales'] : (float) $shift->total_cash_sales, 2),
                'digital_sales' => round($shift->status === 'open' ? (float) $live['digital_sales'] : (float) $shift->total_digital_sales, 2),
            ];
        });

        // Returns & Waste Losses
        $returns = SaleReturn::query()
            ->with(['sale', 'processor', 'items.purchasedItem', 'items.saleItem', 'items.medicine'])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->when(! $isAllCashiers, fn ($q) => $q->where('processed_by', $cashierId))
            ->orderByDesc('created_at')
            ->get();

        $wastes = StockMovement::query()
            ->with(['medicine', 'purchasedItem', 'user'])
            ->where('type', StockMovement::TYPE_WASTE)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->when(! $isAllCashiers, fn ($q) => $q->where('user_id', $cashierId))
            ->orderByDesc('created_at')
            ->get();

        $lossRows = collect();
        $totalWasteLoss = 0.0;

        foreach ($returns as $ret) {
            $unrestockedCost = 0.0;
            $qtyReturned = 0;
            $restockedFlags = [];
            $medNames = [];

            foreach ($ret->items as $retItem) {
                $qtyReturned += (int) $retItem->quantity;
                $medNames[] = $retItem->medicine?->name ?? 'Medicine';
                $restockedFlags[] = $retItem->restocked ? 'Yes' : 'No';

                if (! $retItem->restocked) {
                    $conv = max(1, (int) ($retItem->saleItem?->conversion_factor ?? 1));
                    $unitCost = $this->resolveUnitCost(
                        $retItem->purchasedItem?->unit_price,
                        (int) $retItem->medicine_id,
                        $fallbackCosts
                    );
                    $unrestockedCost += (int) $retItem->quantity * $conv * $unitCost;
                }
            }

            $restockSummary = empty($restockedFlags)
                ? '-'
                : (count(array_unique($restockedFlags)) === 1 ? $restockedFlags[0] : 'Partial');

            $lossRows->push([
                'record_type' => 'Customer Return',
                'reference' => $ret->return_no,
                'date' => $ret->created_at?->format('Y-m-d') ?? '',
                'subject' => ($ret->sale?->invoice_no ? $ret->sale->invoice_no.' — ' : '').implode(', ', array_unique($medNames)),
                'staff' => $ret->processor?->name ?? 'Unknown',
                'reason' => $ret->reason ?: ($ret->notes ?: 'Customer return'),
                'qty' => $qtyReturned,
                'restocked' => $restockSummary,
                'refund_paid' => round((float) $ret->total, 2),
                'waste_cost' => round($unrestockedCost, 2),
                'profit_impact' => round(-((float) $ret->total + $unrestockedCost), 2),
            ]);
        }

        foreach ($wastes as $waste) {
            $qtyLost = abs((int) $waste->quantity);
            $unitCost = $this->resolveUnitCost(
                $waste->purchasedItem?->unit_price,
                (int) $waste->medicine_id,
                $fallbackCosts
            );
            $wasteCost = round($qtyLost * $unitCost, 2);
            $totalWasteLoss += $wasteCost;

            $lossRows->push([
                'record_type' => 'Expired / Waste Loss',
                'reference' => $waste->purchased_item_id ? "BATCH-{$waste->purchased_item_id}" : "MOV-{$waste->id}",
                'date' => $waste->created_at?->format('Y-m-d') ?? '',
                'subject' => $waste->medicine?->name ?? 'Medicine',
                'staff' => $waste->user?->name ?? 'System',
                'reason' => $waste->note ?: 'Expired / damaged stock write-off',
                'qty' => $qtyLost,
                'restocked' => 'No',
                'refund_paid' => 0.0,
                'waste_cost' => $wasteCost,
                'profit_impact' => round(-$wasteCost, 2),
            ]);
        }

        $lossRows = $lossRows->sortByDesc('date')->values();

        // New stock purchased in period (helpful cashflow & buying context)
        $purchases = PurchasedItem::query()
            ->with('medicine')
            ->whereBetween('created_at', [$startDate, $endDate])
            ->orderByDesc('created_at')
            ->get();

        $purchaseRows = $purchases->map(fn (PurchasedItem $p) => [
            'type' => 'Purchase (Stock Bought)',
            'date' => $p->created_at?->format('Y-m-d') ?? '',
            'reference' => "BATCH-{$p->id}",
            'details' => ($p->medicine?->name ?? 'Medicine').($p->description ? " ({$p->description})" : ''),
            'staff' => '-',
            'qty' => (int) $p->qty,
            'purchase_cost' => round((float) $p->qty * (float) $p->unit_price, 2),
            'loss_amount' => 0.0,
        ]);

        $stockPurchasedCost = (float) $purchaseRows->sum('purchase_cost');

        // Aggregate Profit & Loss metrics
        $posRefunds = (float) $salesRows->sum('refunded_total');
        $posNetSales = (float) $salesRows->sum('net_revenue');
        $posCogs = (float) $salesRows->sum('cogs');

        $onlineCompletedRows = $orderRows->where('status', 'Completed');
        $onlineCompletedSales = (float) $onlineCompletedRows->sum('realized_revenue');
        $onlineCompletedCost = (float) $onlineCompletedRows->sum('cogs');

        $totalGrossIncome = $grossSales + $onlineCompletedSales;
        $totalNetRevenue = $posNetSales + $onlineCompletedSales;
        $totalCogs = $posCogs + $onlineCompletedCost;
        $grossProfit = $totalNetRevenue - $totalCogs;
        $grossMarginPct = $totalNetRevenue > 0 ? round(($grossProfit / $totalNetRevenue) * 100, 1) : 0.0;
        $netProfit = $grossProfit - $totalWasteLoss + $netCashDiscrepancy;
        $netMarginPct = $totalNetRevenue > 0 ? round(($netProfit / $totalNetRevenue) * 100, 1) : 0.0;

        return [
            'meta' => [
                'period' => $period,
                'start_date' => $startDate->format('Y-m-d'),
                'end_date' => $endDate->format('Y-m-d'),
                'cashier_id' => $cashierId ?: 'all',
                'cashier_name' => $cashierName,
                'is_all_cashiers' => $isAllCashiers,
                'generated_at' => now()->format('Y-m-d H:i'),
            ],
            'financial_summary' => [
                'pos_gross_sales' => round($grossSales, 2),
                'pos_refunds' => round($posRefunds, 2),
                'pos_net_sales' => round($posNetSales, 2),
                'pos_cogs' => round($posCogs, 2),
                'pos_invoices_count' => $salesRows->count(),
                'online_completed_sales' => round($onlineCompletedSales, 2),
                'online_completed_cost' => round($onlineCompletedCost, 2),
                'online_completed_count' => $onlineCompletedRows->count(),
                'total_gross_income' => round($totalGrossIncome, 2),
                'total_net_revenue' => round($totalNetRevenue, 2),
                'total_cogs' => round($totalCogs, 2),
                'gross_profit' => round($grossProfit, 2),
                'gross_margin_pct' => $grossMarginPct,
                'waste_loss' => round($totalWasteLoss, 2),
                'net_cash_discrepancy' => round($netCashDiscrepancy, 2),
                'net_profit' => round($netProfit, 2),
                'net_margin_pct' => $netMarginPct,
                'stock_purchased_cost' => round($stockPurchasedCost, 2),
                'returns_count' => $returns->count(),
                'returns_total' => round((float) $returns->sum('total'), 2),
                'waste_count' => $wastes->count(),
            ],
            'sales_rows' => $salesRows,
            'item_rows' => $itemRows,
            'order_rows' => $orderRows,
            'payment_rows' => $paymentRows,
            'shift_rows' => $shiftRows,
            'loss_rows' => $lossRows,
            'purchase_rows' => $purchaseRows,
        ];
    }

    /**
     * Load latest known batch purchase cost per medicine as fallback.
     *
     * @param  Collection<int, int>  $medicineIds
     * @return Collection<int, float>
     */
    private function loadFallbackMedicineCosts(Collection $medicineIds): Collection
    {
        if ($medicineIds->isEmpty()) {
            return collect();
        }

        return PurchasedItem::query()
            ->whereIn('medicine_id', $medicineIds)
            ->orderByDesc('id')
            ->get(['medicine_id', 'unit_price'])
            ->unique('medicine_id')
            ->mapWithKeys(fn ($row) => [(int) $row->medicine_id => (float) $row->unit_price]);
    }

    private function resolveUnitCost(mixed $batchUnitPrice, int $medicineId, Collection $fallbackCosts): float
    {
        if ($batchUnitPrice !== null) {
            return (float) $batchUnitPrice;
        }

        return (float) ($fallbackCosts->get($medicineId) ?? 0.0);
    }

    /**
     * Accumulate per-medicine revenue and cost across POS and online sales.
     *
     * @param  array<int, array<string, mixed>>  $bucket
     */
    private function accumulateMedicineBreakdown(
        array &$bucket,
        ?Medicine $medicine,
        int $medicineId,
        int $qtySold,
        float $netRevenue,
        float $cost
    ): void {
        if (! isset($bucket[$medicineId])) {
            $bucket[$medicineId] = [
                'medicine_id' => $medicineId,
                'name' => $medicine?->name ?? "Medicine #{$medicineId}",
                'category' => $medicine?->category?->name ?? 'General',
                'barcode' => $medicine?->medicine_barcode ?: '-',
                'base_unit' => $medicine?->base_unit ?: 'pcs',
                'current_stock' => (int) ($medicine?->qty ?? 0),
                'qty_sold' => 0,
                'net_revenue' => 0.0,
                'total_cost' => 0.0,
                'profit' => 0.0,
            ];
        }

        $bucket[$medicineId]['qty_sold'] += $qtySold;
        $bucket[$medicineId]['net_revenue'] += $netRevenue;
        $bucket[$medicineId]['total_cost'] += $cost;
        $bucket[$medicineId]['profit'] = $bucket[$medicineId]['net_revenue'] - $bucket[$medicineId]['total_cost'];
    }
}
