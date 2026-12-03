<?php

namespace App\Http\Controllers;

use App\Http\Resources\Sale\SaleListResource;
use App\Http\Resources\Sale\SaleShowResource;
use App\Models\Sale;
use App\Services\Dashboard\DashboardService;
use App\Services\Sale\SaleService;
use Inertia\Inertia;

class CashierController extends Controller
{
    public function __construct(
        private readonly SaleService $sales,
        private readonly DashboardService $dashboard,
    ) {}

    public function index()
    {
        if (auth()->user()?->role !== 'cashier') {
            abort(403, 'Admins cannot access the POS terminal. Management access only.');
        }

        $paymentMethods = \App\Models\PaymentMethod::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'code' => $p->code,
                'type' => $p->type,
                'account_name' => $p->account_name,
                'account_number' => $p->account_number,
                'qr_image' => $p->qr_image ? '/storage/'.ltrim($p->qr_image, '/') : null,
                'instructions' => $p->instructions,
            ]);

        $activeShift = \App\Models\CashierShift::query()
            ->where('user_id', auth()->id())
            ->where('status', 'open')
            ->first();

        $quickChangeItems = \App\Models\Medicine::query()
            ->where('status', 'available')
            ->inStock()
            ->whereIn('selling_price', [100, 200, 300, 400, 500])
            ->orderBy('selling_price')
            ->get(['id', 'name', 'selling_price', 'medicine_barcode', 'base_unit'])
            ->map(fn ($m) => [
                'id' => $m->id,
                'name' => $m->name,
                'selling_price' => (float) $m->selling_price,
                'barcode' => $m->medicine_barcode ?: (string) $m->id,
                'base_unit' => $m->base_unit ?: 'Piece',
            ])
            ->values();

        return Inertia::render('cashier/Pos', [
            'payment_methods' => $paymentMethods,
            'quick_change_items' => $quickChangeItems,
            'active_shift' => $activeShift ? [
                'id' => $activeShift->id,
                'uuid' => $activeShift->uuid,
                'shift_number' => $activeShift->shift_number,
                'status' => $activeShift->status,
                'starting_cash' => (float) $activeShift->starting_cash,
                'opened_at' => $activeShift->opened_at?->format('Y-m-d H:i:s'),
                'metrics' => $activeShift->getLiveMetrics(),
            ] : null,
        ]);
    }

    public function dashboard()
    {
        return Inertia::render('cashier/Dashboard', $this->dashboard->metrics());
    }

    public function sale()
    {
        $filters = request()->only(['col', 'dir', 'search', 'month', 'year', 'start_date', 'end_date']);

        $sales = $this->sales->cashierSales((int) auth()->id(), $filters)
            ->through(fn (Sale $sale) => (new SaleListResource($sale))->resolve());

        return Inertia::render('cashier/Sale', [
            'sales' => $sales,
            'filters' => request()->only(['search', 'month', 'year', 'start_date', 'end_date']),
        ]);
    }

    public function show(Sale $sale)
    {
        abort_unless((int) $sale->sale_by === (int) auth()->id(), 403);

        $sale = $this->sales->findForCashier($sale->id);

        return Inertia::render('cashier/SaleShow', [
            'sale' => (new SaleShowResource($sale))->resolve(),
        ]);
    }
}
