<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MedicineUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'medicine_id',
        'unit_name',
        'conversion_factor',
        'selling_price',
        'barcode',
    ];

    protected function casts(): array
    {
        return [
            'conversion_factor' => 'integer',
            'selling_price' => 'decimal:2',
        ];
    }

    public function medicine(): BelongsTo
    {
        return $this->belongsTo(Medicine::class);
    }
}
