<?php

namespace App\Repositories\Dashboard;

use App\Models\Medicine;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PurchasedItem;
use App\Models\SaleItem;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Read-only reporting queries. There is no Eloquent model for the dashboard,
 * so this repository composes aggregates instead of extending BaseRepository.
 */
class DashboardRepository implements DashboardRepositoryInterface
{
    public function totalPurchasesToday(): float
    {
        return (float) PurchasedItem::query()
            ->whereDate('created_at', today())
            ->sum(DB::raw('qty * unit_price'));
    }

    public function totalSalesToday(): float
    {
        $online = (float) Order::query()
            ->whereDate('updated_at', today())
            ->where('status', 'completed')
            ->sum(DB::raw('total'));

        $shop = (float) SaleItem::query()
            ->whereDate('created_at', today())
            ->sum('subtotal');

        return $online + $shop;
    }

    public function totalRevenue(): float
    {
        return (float) OrderItem::query()->sum(DB::raw('qty * price'))
            + (float) SaleItem::query()->sum('subtotal');
    }

    public function totalCost(): float
    {
        return (float) PurchasedItem::query()->sum(DB::raw('qty * unit_price'));
    }

    public function dailySales(): Collection
    {
        $currentYear = now()->year;
        $currentMonth = now()->month;
        $dayExpr = fn (string $column): string => DB::getDriverName() === 'pgsql'
            ? "EXTRACT(DAY FROM {$column})::integer"
            : "DAY({$column})";

        $dailyOnline = Order::query()
            ->select(DB::raw($dayExpr('updated_at').' as day_num'), DB::raw('SUM(total) as total'))
            ->where('status', 'completed')
            ->whereYear('updated_at', $currentYear)
            ->whereMonth('updated_at', $currentMonth)
            ->groupBy(DB::raw($dayExpr('updated_at')));

        $dailyShop = SaleItem::query()
            ->select(DB::raw($dayExpr('created_at').' as day_num'), DB::raw('SUM(subtotal) as total'))
            ->whereYear('created_at', $currentYear)
            ->whereMonth('created_at', $currentMonth)
            ->groupBy(DB::raw($dayExpr('created_at')));

        $combined = $dailyOnline
            ->unionAll($dailyShop)
            ->get()
            ->groupBy('day_num');

        $days = collect();

        foreach (CarbonPeriod::create(now()->startOfMonth(), now()->endOfMonth()) as $day) {
            $dayNumber = $day->day;

            $days->push([
                'day' => $dayNumber,
                'date' => $day->format('M d'),
                'total' => $combined->get($dayNumber)['total'] ?? 0,
            ]);
        }

        return $days;
    }

    public function topMedicines(): Collection
    {
        $online = OrderItem::query()
            ->with('medicine')
            ->whereHas('medicine')
            ->select('medicine_id', DB::raw('SUM(qty * price) as sales'))
            ->groupBy('medicine_id');

        $shop = SaleItem::query()
            ->with('medicine')
            ->whereHas('medicine')
            ->select('medicine_id', DB::raw('SUM(subtotal) as sales'))
            ->groupBy('medicine_id');

        return $online
            ->unionAll($shop)
            ->get()
            ->groupBy('medicine_id')
            ->map(function (Collection $items) {
                $item = $items->first();

                return [
                    'name' => $item->medicine->name,
                    'sales' => $items->sum('sales'),
                ];
            })
            ->sortByDesc('sales')
            ->take(5)
            ->values();
    }

    public function topSellingMedicineIds(int $limit = 9): array
    {
        $online = OrderItem::query()
            ->whereHas('medicine')
            ->select('medicine_id', DB::raw('SUM(qty * price) as sales'))
            ->groupBy('medicine_id');

        $shop = SaleItem::query()
            ->whereHas('medicine')
            ->select('medicine_id', DB::raw('SUM(subtotal) as sales'))
            ->groupBy('medicine_id');

        return $online
            ->unionAll($shop)
            ->get()
            ->groupBy('medicine_id')
            ->map(fn (Collection $items) => [
                'id' => (int) $items->first()->medicine_id,
                'sales' => (float) $items->sum('sales'),
            ])
            ->sortByDesc('sales')
            ->take($limit)
            ->pluck('id')
            ->values()
            ->all();
    }

    public function medicineAlerts(): Collection
    {
        $alerts = collect();

        // 1. Expired Batches with remaining unsold quantity
        $expiredBatches = PurchasedItem::query()
            ->with('medicine')
            ->whereDate('exp_date', '<', today())
            ->whereColumn('qty', '>', 'sold_qty')
            ->orderBy('exp_date')
            ->get();

        foreach ($expiredBatches as $batch) {
            if (! $batch->medicine) {
                continue;
            }
            $sellable = $batch->medicine->sellableQty();
            $expiredUnits = $batch->qty - $batch->sold_qty;
            $expDateStr = $batch->exp_date?->format('d-m-Y') ?? 'unknown';

            $alerts->push([
                'medicine_id' => $batch->medicine_id,
                'name' => $batch->medicine->name,
                'stock' => $sellable,
                'current_stock' => $sellable,
                'batch_stock' => $expiredUnits,
                'status' => 'Expired',
                'detail' => "{$expiredUnits} units expired on {$expDateStr}",
            ]);
        }

        // 2. Near-Expiry Batches (expiring in next 30 days) with remaining unsold quantity
        $nearExpiryBatches = PurchasedItem::query()
            ->with('medicine')
            ->whereBetween('exp_date', [today(), today()->addDays(30)])
            ->whereColumn('qty', '>', 'sold_qty')
            ->orderBy('exp_date')
            ->get();

        foreach ($nearExpiryBatches as $batch) {
            if (! $batch->medicine) {
                continue;
            }
            $sellable = $batch->medicine->sellableQty();
            $nearUnits = $batch->qty - $batch->sold_qty;
            $expDateStr = $batch->exp_date?->format('d-m-Y') ?? 'unknown';

            $alerts->push([
                'medicine_id' => $batch->medicine_id,
                'name' => $batch->medicine->name,
                'stock' => $sellable,
                'current_stock' => $sellable,
                'batch_stock' => $nearUnits,
                'status' => 'Near Expiry',
                'detail' => "{$nearUnits} units expire on {$expDateStr}",
            ]);
        }

        // 3. Low Stock & Out of Stock Medicines
        $medicines = Medicine::query()
            ->withSellableQty()
            ->get();

        foreach ($medicines as $med) {
            $sellable = (int) ($med->sellable_qty ?? $med->sellableQty());

            if ($sellable <= 0) {
                $alerts->push([
                    'medicine_id' => $med->id,
                    'name' => $med->name,
                    'stock' => 0,
                    'current_stock' => 0,
                    'batch_stock' => 0,
                    'status' => 'Out of Stock',
                    'detail' => '0 sellable units remaining',
                ]);
            } elseif ($sellable <= $med->stock_limit) {
                $alerts->push([
                    'medicine_id' => $med->id,
                    'name' => $med->name,
                    'stock' => $sellable,
                    'current_stock' => $sellable,
                    'batch_stock' => $sellable,
                    'status' => 'Low Stock',
                    'detail' => "{$sellable} units left (threshold: {$med->stock_limit})",
                ]);
            }
        }

        return $alerts->values();
    }
}
