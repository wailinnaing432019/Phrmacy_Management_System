<?php

namespace App\Http\Resources\Sale;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Printable POS invoice shape.
 *
 * @mixin \App\Models\Sale
 */
class InvoiceSaleResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'invoice_no' => $this->invoice_no,
            'total' => (float) $this->total,
            'received_amount' => (float) $this->received_amount,
            'refund_amount' => (float) $this->refund_amount,
            'refunded_total' => (float) $this->refunded_total,
            'payment_method' => $this->payment_method,
            'payment_ref' => $this->payment_ref,
            'payments' => $this->payments->map(fn ($p) => [
                'method_name' => $p->payment_method_name,
                'method_code' => $p->payment_method_code,
                'amount' => (float) $p->amount,
                'transaction_ref' => $p->transaction_ref,
            ]),
            'cashier_name' => $this->user?->name ?? 'Staff',
            'created_at' => $this->created_at,
            'items' => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'medicine' => [
                    'name' => $item->medicine?->name ?? 'Unknown',
                ],
                'batch_no' => $item->purchasedItem ? 'B'.str_pad((string) $item->purchased_item_id, 5, '0', STR_PAD_LEFT) : null,
                'exp_date' => $item->purchasedItem?->exp_date?->format('d/m/Y'),
                'unit_name' => $item->unit_name,
                'quantity' => $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'subtotal' => (float) $item->subtotal,
            ]),
        ];
    }
}
