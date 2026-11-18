<?php

namespace App\Http\Resources\Medicine;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Shape used to pre-fill the admin medicine edit form.
 *
 * @mixin \App\Models\Medicine
 */
class MedicineEditResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $availableQty = $this->purchasedItems
            ->sum(fn ($batch) => $batch->qty - $batch->sold_qty);

        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'name' => $this->name,
            'description' => $this->description,
            'selling_price' => $this->selling_price,
            'base_unit' => $this->base_unit ?: 'Piece',
            'packaging_units' => $this->units->map(fn ($u) => [
                'id' => $u->id,
                'unit_name' => $u->unit_name,
                'conversion_factor' => (int) $u->conversion_factor,
                'selling_price' => (float) $u->selling_price,
                'barcode' => $u->barcode,
            ]),
            'qty' => $availableQty,
            'stock_limit' => $this->stock_limit,
            'medicine_barcode' => $this->medicine_barcode,
            'category_id' => $this->category_id,
            'created_at' => $this->created_at->format('d-m-Y'),
            'updated_at' => $this->updated_at->format('d-m-Y'),
            'image' => $this->image,
            'status' => $this->status,
        ];
    }
}
