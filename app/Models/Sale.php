<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $fillable = ['invoice_no', 'total', 'refunded_total', 'sale_by', 'cashier_shift_id', 'received_amount', 'refund_amount', 'payment_method', 'payment_ref'];

    public function user()
    {
        return $this->belongsTo(User::class, 'sale_by');
    }

    public function shift()
    {
        return $this->belongsTo(CashierShift::class, 'cashier_shift_id');
    }

    public function items()
    {
        return $this->hasMany(SaleItem::class);
    }

    public function payments()
    {
        return $this->hasMany(SalePayment::class);
    }

    public function returns()
    {
        return $this->hasMany(SaleReturn::class);
    }
}
