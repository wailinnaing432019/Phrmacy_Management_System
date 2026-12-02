<?php

namespace App\Services\PurchasedItem;

use App\Models\PurchasedItem;
use App\Repositories\PurchasedItem\PurchasedItemRepositoryInterface;
use App\Services\InventoryService;
use Illuminate\Support\Facades\DB;

class PurchasedItemService
{
    public function __construct(
        private readonly PurchasedItemRepositoryInterface $purchasedItems,
        private readonly InventoryService $inventory,
    ) {}

    /**
     * Record a waste disposal / write-off for a specific batch.
     */
    public function recordWaste(int $id, int $quantity, string $reason, ?string $note = null): void
    {
        /** @var PurchasedItem $batch */
        $batch = $this->purchasedItems->findOrFail($id);
        $this->inventory->recordWaste($batch, $quantity, $reason, $note, auth()->id());
    }

    /**
     * Get batches categorized for the expiry watchlist.
     *
     * @return array<string, mixed>
     */
    public function getExpiryWatchlist(string $filter = '30_days', ?string $search = null): array
    {
        $query = PurchasedItem::query()
            ->with(['medicine.category'])
            ->whereColumn('qty', '>', 'sold_qty');

        if ($search) {
            $like = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->whereHas('medicine', function ($q) use ($search, $like) {
                $q->where('name', $like, "%{$search}%")
                    ->orWhere('medicine_barcode', $like, "%{$search}%");
            });
        }

        $now = today();

        match ($filter) {
            'expired' => $query->whereDate('exp_date', '<', $now),
            '30_days' => $query->whereBetween('exp_date', [$now, $now->copy()->addDays(30)]),
            '60_days' => $query->whereBetween('exp_date', [$now, $now->copy()->addDays(60)]),
            '90_days' => $query->whereBetween('exp_date', [$now, $now->copy()->addDays(90)]),
            default => null,
        };

        $batches = $query->orderBy('exp_date', 'asc')->paginate(15);

        // Summary counts
        $expiredCount = PurchasedItem::query()
            ->whereColumn('qty', '>', 'sold_qty')
            ->whereDate('exp_date', '<', $now)
            ->count();

        $within30Count = PurchasedItem::query()
            ->whereColumn('qty', '>', 'sold_qty')
            ->whereBetween('exp_date', [$now, $now->copy()->addDays(30)])
            ->count();

        $within60Count = PurchasedItem::query()
            ->whereColumn('qty', '>', 'sold_qty')
            ->whereBetween('exp_date', [$now, $now->copy()->addDays(60)])
            ->count();

        $within90Count = PurchasedItem::query()
            ->whereColumn('qty', '>', 'sold_qty')
            ->whereBetween('exp_date', [$now, $now->copy()->addDays(90)])
            ->count();

        return [
            'batches' => $batches->through(fn (PurchasedItem $b) => [
                'id' => $b->id,
                'batch_no' => 'B'.str_pad((string) $b->id, 5, '0', STR_PAD_LEFT),
                'medicine_id' => $b->medicine_id,
                'medicine_name' => $b->medicine?->name ?? 'Unknown',
                'medicine_barcode' => $b->medicine?->medicine_barcode,
                'category_name' => $b->medicine?->category?->name ?? 'General',
                'qty' => $b->qty,
                'sold_qty' => $b->sold_qty,
                'available_qty' => $b->qty - $b->sold_qty,
                'unit_price' => (float) $b->unit_price,
                'mfd_date' => $b->mfd_date?->format('Y-m-d'),
                'exp_date' => $b->exp_date?->format('Y-m-d'),
                'days_until_expiry' => $b->exp_date ? (int) $now->diffInDays($b->exp_date, false) : null,
                'is_expired' => $b->exp_date ? $b->exp_date->isPast() : false,
            ]),
            'counts' => [
                'expired' => $expiredCount,
                'within_30' => $within30Count,
                'within_60' => $within60Count,
                'within_90' => $within90Count,
            ],
            'filter' => $filter,
            'search' => $search,
        ];
    }

    public function update(int $id, array $data): PurchasedItem
    {
        return DB::transaction(function () use ($id, $data) {
            /** @var PurchasedItem $purchasedItem */
            $purchasedItem = $this->purchasedItems->findOrFail($id);

            $before = $purchasedItem->qty - $purchasedItem->sold_qty;

            /** @var PurchasedItem $purchasedItem */
            $purchasedItem = $this->purchasedItems->update($purchasedItem, $data);

            $after = $purchasedItem->qty - $purchasedItem->sold_qty;
            $medicine = $purchasedItem->medicine;

            if ($medicine) {
                $this->inventory->recordAdjustment(
                    $medicine,
                    $after - $before,
                    auth()->id(),
                    "Batch #{$purchasedItem->id} edited manually.",
                );
            }

            return $purchasedItem;
        });
    }
}
