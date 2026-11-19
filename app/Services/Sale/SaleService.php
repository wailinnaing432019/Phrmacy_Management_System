<?php

namespace App\Services\Sale;

use App\Models\CashierShift;
use App\Models\Medicine;
use App\Models\Order;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockMovement;
use App\Repositories\Order\OrderRepositoryInterface;
use App\Repositories\Sale\SaleRepositoryInterface;
use App\Services\InventoryService;
use App\Services\SequenceService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleService
{
    public function __construct(
        private readonly SaleRepositoryInterface $sales,
        private readonly OrderRepositoryInterface $orders,
        private readonly InventoryService $inventory,
        private readonly SequenceService $sequences,
    ) {}

    /**
     * Sales report rows for the shop or online source.
     *
     * @param  array<string, mixed>  $filters
     */
    public function report(string $source, array $filters): LengthAwarePaginator
    {
        $paginator = $source === 'online'
            ? $this->orders->paginateForReport($filters)
            : $this->sales->paginateForReport($filters);

        return $paginator->appends($filters);
    }

    /**
     * Rows used by the PDF/CSV export.
     *
     * @param  array<string, mixed>  $filters
     */
    public function exportData(string $source, array $filters): Collection
    {
        return $source === 'online'
            ? $this->orders->exportQuery($filters)
            : $this->sales->exportQuery($filters);
    }

    /**
     * Complete a point-of-sale sale, deducting stock FEFO.
     *
     * @param  array<string, mixed>  $validated
     */
    public function complete(array $validated): Sale
    {
        return DB::transaction(function () use ($validated) {
            // A cart may contain items with different packaging units; group by medicine and unit.
            $lines = collect($validated['cart'])
                ->groupBy(fn ($item) => ($item['id'] ?? 0).'-'.($item['unit_id'] ?? 0))
                ->map(fn ($rows) => [
                    'id' => (int) $rows->first()['id'],
                    'unit_id' => (int) ($rows->first()['unit_id'] ?? 0),
                    'quantity' => (int) $rows->sum('quantity'),
                ])
                ->values();

            $payments = $validated['payments'] ?? [];
            $isSplit = count($payments) > 1;

            if ($isSplit) {
                $methodNames = collect($payments)->pluck('payment_method_name')->unique()->implode(' + ');
                $primaryMethod = "SPLIT ({$methodNames})";
                $primaryRef = collect($payments)->pluck('transaction_ref')->filter()->implode(', ');
            } else {
                $first = ! empty($payments) ? $payments[0] : null;
                $primaryMethod = $first['payment_method_name'] ?? ($validated['payment_method'] ?? 'Cash');
                $primaryRef = $first['transaction_ref'] ?? ($validated['payment_ref'] ?? null);
            }

            $activeShift = CashierShift::query()
                ->where('user_id', auth()->id())
                ->where('status', 'open')
                ->first();

            $sale = Sale::create([
                'invoice_no' => $this->sequences->invoiceNumber(),
                'total' => 0,
                'sale_by' => auth()->id(),
                'cashier_shift_id' => $activeShift?->id,
                'received_amount' => $validated['received'],
                'refund_amount' => 0,
                'payment_method' => strtoupper($primaryMethod),
                'payment_ref' => $primaryRef,
            ]);

            $total = 0.0;

            foreach ($lines as $line) {
                $medicine = Medicine::query()->with('units')->lockForUpdate()->findOrFail($line['id']);

                if ($medicine->status === 'not_available') {
                    throw ValidationException::withMessages([
                        'cart' => "{$medicine->name} is not available for sale.",
                    ]);
                }

                $packUnit = $line['unit_id'] > 0
                    ? $medicine->units->firstWhere('id', $line['unit_id'])
                    : null;

                $conversion = $packUnit ? (int) $packUnit->conversion_factor : 1;
                $unitPrice = $packUnit ? (float) $packUnit->selling_price : (float) $medicine->selling_price;
                $unitName = $packUnit ? $packUnit->unit_name : ($medicine->base_unit ?: 'Piece');

                $baseQuantityToDeduct = $line['quantity'] * $conversion;

                // Prices always come from the database, never from the request.
                $allocations = $this->inventory->deduct(
                    $medicine,
                    $baseQuantityToDeduct,
                    StockMovement::TYPE_SALE,
                    $sale,
                    auth()->id(),
                );

                $lineSubtotal = round($line['quantity'] * $unitPrice, 2);
                $total += $lineSubtotal;

                $primaryBatchId = $allocations[0]['purchased_item_id'] ?? null;

                SaleItem::create([
                    'sale_id' => $sale->id,
                    'medicine_id' => $medicine->id,
                    'purchased_item_id' => $primaryBatchId,
                    'quantity' => $line['quantity'],
                    'unit_name' => $unitName,
                    'conversion_factor' => $conversion,
                    'unit_price' => $unitPrice,
                    'subtotal' => $lineSubtotal,
                ]);
            }

            $received = round((float) $validated['received'], 2);

            if ($received < $total) {
                throw ValidationException::withMessages([
                    'received' => "Received amount ({$received}) is less than the total ({$total}).",
                ]);
            }

            $sale->update([
                'total' => $total,
                'refund_amount' => round($received - $total, 2),
            ]);

            // Record payment details in sale_payments
            if (! empty($payments)) {
                foreach ($payments as $p) {
                    $sale->payments()->create([
                        'payment_method_id' => $p['payment_method_id'] ?? null,
                        'payment_method_code' => strtolower($p['payment_method_code']),
                        'payment_method_name' => $p['payment_method_name'],
                        'amount' => (float) $p['amount'],
                        'transaction_ref' => $p['transaction_ref'] ?? null,
                    ]);
                }
            } else {
                $sale->payments()->create([
                    'payment_method_code' => strtolower($primaryMethod),
                    'payment_method_name' => ucfirst($primaryMethod),
                    'amount' => $total,
                    'transaction_ref' => $primaryRef,
                ]);
            }

            return $sale;
        });
    }

    /**
     * Load a shop sale or online order for the detail page.
     */
    public function findForShow(string $source, int $id): Sale|Order
    {
        return $source === 'online'
            ? $this->orders->findWithItemsAndCustomer($id)
            : $this->sales->findWithItems($id);
    }

    /**
     * Today's sales for one cashier.
     *
     * @param  array<string, mixed>  $filters
     */
    public function cashierSales(int $userId, array $filters): LengthAwarePaginator
    {
        return $this->sales->paginateForCashier($userId, $filters)->appends($filters);
    }

    public function findForCashier(int $id): Sale
    {
        return $this->sales->findWithItems($id);
    }
}
