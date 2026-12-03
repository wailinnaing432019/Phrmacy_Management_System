<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OrderItemStock extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_item_id',
        'purchased_item_id',
        'quantity',
    ];

    public function purchasedItem()
    {
        return $this->belongsTo(PurchasedItem::class);
    }
}
