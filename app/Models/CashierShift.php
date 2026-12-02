<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class CashierShift extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'user_id',
        'shift_number',
        'status',
        'opened_at',
        'closed_at',
        'starting_cash',
        'expected_cash',
        'actual_cash',
        'difference',
        'total_sales_amount',
        'total_cash_sales',
        'total_digital_sales',
        'total_transactions',
        'opening_notes',
        'closing_notes',
    ];

    /**
     * Bootstrap model events.
     */
    protected static function booted(): void
    {
        static::creating(function (CashierShift $shift) {
            if (empty($shift->uuid)) {
                $shift->uuid = (string) Str::uuid();
            }
        });
    }

    /**
     * Use UUID for route model binding (e.g. /cashier/shifts/{uuid} or /shifts/{uuid}).
     */
    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    /**
     * Resolve route binding accepting UUID or legacy numeric ID safely across MySQL and PostgreSQL.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        if ($field !== null) {
            if ($field === 'id' && ! ctype_digit((string) $value)) {
                return null;
            }

            if ($field === 'uuid' && ! Str::isUuid((string) $value)) {
                return null;
            }

            return $this->where($field, $value)->first();
        }

        $valueStr = (string) $value;

        if (Str::isUuid($valueStr)) {
            return $this->where('uuid', $valueStr)->first();
        }

        if (ctype_digit($valueStr)) {
            return $this->where('id', (int) $valueStr)->first();
        }

        return null;
    }

    protected $casts = [
        'opened_at' => 'datetime',
        'closed_at' => 'datetime',
        'starting_cash' => 'decimal:2',
        'expected_cash' => 'decimal:2',
        'actual_cash' => 'decimal:2',
        'difference' => 'decimal:2',
        'total_sales_amount' => 'decimal:2',
        'total_cash_sales' => 'decimal:2',
        'total_digital_sales' => 'decimal:2',
        'total_transactions' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class, 'cashier_shift_id');
    }

    public function movements(): HasMany
    {
        return $this->hasMany(CashierShiftMovement::class, 'cashier_shift_id');
    }

    /**
     * Compute live shift metrics including cash in drawer and payment breakdown.
     */
    public function getLiveMetrics(): array
    {
        $sales = $this->sales()->with('payments')->get();
        $totalSales = (float) $sales->sum('total');
        $transactionCount = $sales->count();

        $saleIds = $sales->pluck('id');

        $cashSales = (float) SalePayment::whereIn('sale_id', $saleIds)
            ->where('payment_method_code', 'cash')
            ->sum('amount');

        $digitalSales = (float) SalePayment::whereIn('sale_id', $saleIds)
            ->where('payment_method_code', '!=', 'cash')
            ->sum('amount');

        $cashIn = (float) $this->movements()->where('type', 'cash_in')->sum('amount');
        $cashOut = (float) $this->movements()->where('type', 'cash_out')->sum('amount');

        $expectedCash = (float) $this->starting_cash + $cashSales + $cashIn - $cashOut;

        $paymentsBreakdown = SalePayment::whereIn('sale_id', $saleIds)
            ->selectRaw('payment_method_name, payment_method_code, sum(amount) as total_amount, count(*) as count')
            ->groupBy('payment_method_name', 'payment_method_code')
            ->get()
            ->map(fn ($p) => [
                'name' => $p->payment_method_name,
                'code' => $p->payment_method_code,
                'amount' => (float) $p->total_amount,
                'count' => (int) $p->count,
            ]);

        return [
            'total_sales' => $totalSales,
            'transaction_count' => $transactionCount,
            'cash_sales' => $cashSales,
            'digital_sales' => $digitalSales,
            'cash_in' => $cashIn,
            'cash_out' => $cashOut,
            'starting_cash' => (float) $this->starting_cash,
            'expected_cash' => $expectedCash,
            'payments_breakdown' => $paymentsBreakdown,
        ];
    }
}
