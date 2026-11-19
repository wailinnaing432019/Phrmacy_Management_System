<?php

namespace App\Services\Medicine;

use App\Models\Medicine;
use App\Models\PurchasedItem;
use App\Repositories\Medicine\MedicineRepositoryInterface;
use App\Services\InventoryService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class MedicineService
{
    public function __construct(
        private readonly MedicineRepositoryInterface $medicines,
        private readonly InventoryService $inventory,
    ) {}

    public function find(int $id): Medicine
    {
        /** @var Medicine $medicine */
        $medicine = $this->medicines->findOrFail($id);

        return $medicine;
    }

    /**
     * POS lookup: medicine attributes plus its sellable quantity.
     *
     * @return array<string, mixed>|null
     */
    public function lookup(string $barcode): ?array
    {
        $medicine = $this->medicines->findByBarcode($barcode);

        if (! $medicine) {
            return null;
        }

        $sellableQty = $this->inventory->availableQuantity($medicine);

        $batches = $medicine->purchasedItems()
            ->whereColumn('qty', '>', 'sold_qty')
            ->where(function ($query) {
                $query->whereNull('exp_date')->orWhereDate('exp_date', '>=', today());
            })
            ->orderByRaw('CASE WHEN exp_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('exp_date')
            ->orderBy('id')
            ->get(['id', 'qty', 'sold_qty', 'mfd_date', 'exp_date'])
            ->map(fn ($b) => [
                'id' => $b->id,
                'batch_no' => 'B'.str_pad((string) $b->id, 5, '0', STR_PAD_LEFT),
                'available_qty' => $b->qty - $b->sold_qty,
                'exp_date' => $b->exp_date?->format('Y-m-d'),
                'mfd_date' => $b->mfd_date?->format('Y-m-d'),
            ]);

        $units = collect([
            [
                'id' => 0,
                'unit_name' => $medicine->base_unit ?: 'Piece',
                'conversion_factor' => 1,
                'selling_price' => (float) $medicine->selling_price,
                'barcode' => $medicine->medicine_barcode,
                'is_base' => true,
            ],
        ]);

        foreach ($medicine->units as $packUnit) {
            $units->push([
                'id' => $packUnit->id,
                'unit_name' => $packUnit->unit_name,
                'conversion_factor' => (int) $packUnit->conversion_factor,
                'selling_price' => (float) $packUnit->selling_price,
                'barcode' => $packUnit->barcode,
                'is_base' => false,
            ]);
        }

        $matchedUnit = $units->firstWhere('barcode', $barcode) ?? $units->first();

        return array_merge($medicine->toArray(), [
            'base_unit' => $medicine->base_unit ?: 'Piece',
            'qty' => $sellableQty,
            'available_qty' => $sellableQty,
            'batches' => $batches->values()->all(),
            'fefo_batch' => $batches->first(),
            'packaging_units' => $units->values()->all(),
            'default_unit' => $matchedUnit,
        ]);
    }

    /**
     * Lightweight medicine options for select inputs.
     */
    public function options(): Collection
    {
        return $this->medicines->all(['id', 'name']);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->medicines->paginateFiltered($filters);
    }

    public function findForShow(int $id): Medicine
    {
        /** @var Medicine $medicine */
        $medicine = $this->medicines->query()
            ->with([
                'category',
                'units',
                'purchasedItems' => function ($query) {
                    $query->orderByRaw('CASE WHEN exp_date IS NULL THEN 1 ELSE 0 END, exp_date DESC');
                },
            ])
            ->findOrFail($id);

        return $medicine;
    }

    public function findForEdit(int $id): Medicine
    {
        /** @var Medicine $medicine */
        $medicine = $this->medicines->query()->with(['purchasedItems', 'units'])->findOrFail($id);

        return $medicine;
    }

    /**
     * Create a medicine together with its first purchase batch.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?UploadedFile $image = null): Medicine
    {
        return DB::transaction(function () use ($data, $image) {
            /** @var Medicine $medicine */
            $medicine = $this->medicines->create([
                'name' => $data['name'],
                'category_id' => $data['category_id'],
                'description' => $data['description'],
                'selling_price' => $data['selling_price'],
                'base_unit' => $data['base_unit'] ?? 'Piece',
                'qty' => $data['qty'],
                'stock_limit' => $data['stock_limit'],
                'medicine_barcode' => ! empty($data['medicine_barcode']) ? trim($data['medicine_barcode']) : $this->generateBarcode(),
                'image' => $image?->store('medicines', 'public') ?? '',
                'status' => $data['status'] ?? 'available',
            ]);

            // Save packaging units
            if (! empty($data['packaging_units']) && is_array($data['packaging_units'])) {
                foreach ($data['packaging_units'] as $u) {
                    if (! empty($u['unit_name']) && ! empty($u['conversion_factor']) && isset($u['selling_price'])) {
                        $medicine->units()->create([
                            'unit_name' => $u['unit_name'],
                            'conversion_factor' => (int) $u['conversion_factor'],
                            'selling_price' => (float) $u['selling_price'],
                            'barcode' => ! empty($u['barcode']) ? $u['barcode'] : null,
                        ]);
                    }
                }
            }

            $batch = PurchasedItem::create([
                'medicine_id' => $medicine->id,
                'qty' => $data['qty'],
                'unit_price' => $data['purchase_price'],
                'description' => $data['description'],
                'mfd_date' => $data['mfd_date'],
                'exp_date' => $data['exp_date'],
            ]);

            $this->inventory->recordPurchase(
                $medicine,
                $batch,
                (int) $data['qty'],
                auth()->id(),
            );

            return $medicine;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Medicine $medicine, array $data, ?UploadedFile $image = null): Medicine
    {
        return DB::transaction(function () use ($medicine, $data, $image) {
            $filePath = $medicine->image;

            if ($image) {
                $filePath = $image->store('medicines', 'public');

                if ($medicine->image) {
                    Storage::disk('public')->delete($medicine->image);
                }
            }

            $updatePayload = [
                'name' => $data['name'],
                'category_id' => $data['category_id'],
                'description' => $data['description'],
                'selling_price' => $data['selling_price'],
                'base_unit' => $data['base_unit'] ?? ($medicine->base_unit ?: 'Piece'),
                'stock_limit' => $data['stock_limit'],
                'image' => $filePath,
                'status' => $data['status'] ?? 'available',
            ];

            if (array_key_exists('medicine_barcode', $data) && ! empty($data['medicine_barcode'])) {
                $updatePayload['medicine_barcode'] = trim($data['medicine_barcode']);
            }

            /** @var Medicine $medicine */
            $medicine = $this->medicines->update($medicine, $updatePayload);

            // Sync packaging units
            if (isset($data['packaging_units']) && is_array($data['packaging_units'])) {
                $medicine->units()->delete();
                foreach ($data['packaging_units'] as $u) {
                    if (! empty($u['unit_name']) && ! empty($u['conversion_factor']) && isset($u['selling_price'])) {
                        $medicine->units()->create([
                            'unit_name' => $u['unit_name'],
                            'conversion_factor' => (int) $u['conversion_factor'],
                            'selling_price' => (float) $u['selling_price'],
                            'barcode' => ! empty($u['barcode']) ? $u['barcode'] : null,
                        ]);
                    }
                }
            }

            return $medicine;
        });
    }

    /**
     * Restock a medicine by creating a new purchase batch.
     *
     * @param  array<string, mixed>  $data
     */
    public function addQuantity(Medicine $medicine, array $data): Medicine
    {
        return DB::transaction(function () use ($medicine, $data) {
            $medicine->qty += (int) $data['qty'];
            $medicine->save();

            $batch = PurchasedItem::create([
                'medicine_id' => $medicine->id,
                'qty' => $data['qty'],
                'unit_price' => $data['unit_price'],
                'description' => $data['description'] ?? null,
                'mfd_date' => $data['mfd_date'],
                'exp_date' => $data['exp_date'],
            ]);

            $this->inventory->recordPurchase(
                $medicine,
                $batch,
                (int) $data['qty'],
                auth()->id(),
            );

            return $medicine;
        });
    }

    public function delete(Medicine $medicine): bool
    {
        return $this->medicines->delete($medicine);
    }

    /**
     * Generate a short, unique medicine barcode.
     */
    private function generateBarcode(): string
    {
        do {
            $barcode = 'MED'.rand(100000, 999999);
        } while ($this->medicines->barcodeExists($barcode));

        return $barcode;
    }
}
