<?php

namespace App\Http\Controllers;

use App\Models\CashierShift;
use App\Models\CashierShiftMovement;
use App\Models\SiteContent;
use App\Models\User;
use App\Services\SequenceService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CashierShiftController extends Controller
{
    /**
     * Start a new cashier shift with opening cash float.
     */
    public function open(Request $request, SequenceService $sequences)
    {
        $userId = auth()->id();

        // Check if an open shift already exists for this cashier
        $existing = CashierShift::query()
            ->where('user_id', $userId)
            ->where('status', 'open')
            ->first();

        if ($existing) {
            throw ValidationException::withMessages([
                'starting_cash' => 'You already have an active open shift ('.$existing->shift_number.').',
            ]);
        }

        $validated = $request->validate([
            'starting_cash' => 'required|numeric|min:0',
            'opening_notes' => 'nullable|string|max:500',
        ]);

        $shift = CashierShift::create([
            'user_id' => $userId,
            'shift_number' => $sequences->shiftNumber(),
            'status' => 'open',
            'opened_at' => now(),
            'starting_cash' => $validated['starting_cash'],
            'expected_cash' => $validated['starting_cash'],
            'opening_notes' => $validated['opening_notes'] ?? null,
        ]);

        return back()->with('success', "Shift {$shift->shift_number} started with starting cash of ".number_format($validated['starting_cash']).' MMK.');
    }

    /**
     * Record cash in or cash out movement (float adjustment or petty cash).
     */
    public function movement(Request $request)
    {
        $userId = auth()->id();

        $activeShift = CashierShift::query()
            ->where('user_id', $userId)
            ->where('status', 'open')
            ->first();

        if (! $activeShift) {
            throw ValidationException::withMessages([
                'amount' => 'No active shift found. Please start a shift first.',
            ]);
        }

        $validated = $request->validate([
            'type' => 'required|string|in:cash_in,cash_out',
            'amount' => 'required|numeric|min:1',
            'reason' => 'required|string|max:255',
        ]);

        CashierShiftMovement::create([
            'cashier_shift_id' => $activeShift->id,
            'user_id' => $userId,
            'type' => $validated['type'],
            'amount' => $validated['amount'],
            'reason' => $validated['reason'],
        ]);

        $typeLabel = $validated['type'] === 'cash_in' ? 'Cash In' : 'Cash Out';

        return back()->with('success', "{$typeLabel} of ".number_format($validated['amount']).' MMK recorded.');
    }

    /**
     * Close the cashier shift, reconcile drawer, and compute discrepancy.
     */
    public function close(Request $request, CashierShift $shift)
    {
        // Must be the owner or admin
        if ($shift->user_id !== auth()->id() && ! auth()->user()->hasRole('admin')) {
            abort(403, 'Unauthorized.');
        }

        if ($shift->status !== 'open') {
            throw ValidationException::withMessages([
                'actual_cash' => 'This shift has already been closed.',
            ]);
        }

        $validated = $request->validate([
            'actual_cash' => 'required|numeric|min:0',
            'closing_notes' => 'nullable|string|max:500',
        ]);

        $metrics = $shift->getLiveMetrics();
        $actualCash = (float) $validated['actual_cash'];
        $expectedCash = (float) $metrics['expected_cash'];
        $difference = $actualCash - $expectedCash;

        $shift->update([
            'status' => 'closed',
            'closed_at' => now(),
            'expected_cash' => $expectedCash,
            'actual_cash' => $actualCash,
            'difference' => $difference,
            'total_sales_amount' => $metrics['total_sales'],
            'total_cash_sales' => $metrics['cash_sales'],
            'total_digital_sales' => $metrics['digital_sales'],
            'total_transactions' => $metrics['transaction_count'],
            'closing_notes' => $validated['closing_notes'] ?? null,
        ]);

        return back()->with([
            'success' => "Shift {$shift->shift_number} closed successfully.",
            'closed_shift_id' => $shift->uuid,
            'closed_shift_uuid' => $shift->uuid,
        ]);
    }

    /**
     * Display list of shifts for Admin or Cashier.
     */
    public function index(Request $request)
    {
        $isAdmin = auth()->user()->hasRole('admin');
        $query = CashierShift::query()->with(['user'])->latest('opened_at');

        if (! $isAdmin) {
            $query->where('user_id', auth()->id());
        } elseif ($request->filled('cashier_id')) {
            $query->where('user_id', $request->input('cashier_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('date')) {
            $query->whereDate('opened_at', $request->input('date'));
        }

        $shifts = $query->paginate(15)->through(function ($shift) {
            $live = $shift->status === 'open' ? $shift->getLiveMetrics() : null;

            return [
                'id' => $shift->id,
                'uuid' => $shift->uuid,
                'shift_number' => $shift->shift_number,
                'status' => $shift->status,
                'opened_at' => $shift->opened_at?->format('Y-m-d H:i:s'),
                'closed_at' => $shift->closed_at?->format('Y-m-d H:i:s'),
                'cashier_name' => $shift->user?->name ?? 'Unknown',
                'cashier_email' => $shift->user?->email,
                'starting_cash' => (float) $shift->starting_cash,
                'expected_cash' => $shift->status === 'open' ? $live['expected_cash'] : (float) $shift->expected_cash,
                'actual_cash' => $shift->actual_cash !== null ? (float) $shift->actual_cash : null,
                'difference' => $shift->difference !== null ? (float) $shift->difference : null,
                'total_sales' => $shift->status === 'open' ? $live['total_sales'] : (float) $shift->total_sales_amount,
                'total_transactions' => $shift->status === 'open' ? $live['transaction_count'] : $shift->total_transactions,
                'total_cash_sales' => $shift->status === 'open' ? $live['cash_sales'] : (float) $shift->total_cash_sales,
                'total_digital_sales' => $shift->status === 'open' ? $live['digital_sales'] : (float) $shift->total_digital_sales,
            ];
        });

        $cashiers = $isAdmin
            ? User::query()->where('role', 'cashier')->select('id', 'name')->get()
            : [];

        // Check if current user has an active shift (cashiers only, admins do not operate cashier shifts)
        $myActiveShift = (! $isAdmin)
            ? CashierShift::query()
                ->where('user_id', auth()->id())
                ->where('status', 'open')
                ->first()
            : null;

        return Inertia::render('shifts/Index', [
            'shifts' => $shifts,
            'cashiers' => $cashiers,
            'filters' => $request->only(['cashier_id', 'status', 'date']),
            'is_admin' => $isAdmin,
            'my_active_shift' => $myActiveShift ? [
                'id' => $myActiveShift->id,
                'uuid' => $myActiveShift->uuid,
                'shift_number' => $myActiveShift->shift_number,
                'starting_cash' => (float) $myActiveShift->starting_cash,
                'opened_at' => $myActiveShift->opened_at?->format('Y-m-d H:i:s'),
                'metrics' => $myActiveShift->getLiveMetrics(),
            ] : null,
        ]);
    }

    /**
     * Display details of a single shift.
     */
    public function show(CashierShift $shift)
    {
        if ($shift->user_id !== auth()->id() && ! auth()->user()->hasRole('admin')) {
            abort(403, 'Unauthorized.');
        }

        $shift->load(['user', 'movements.user', 'sales' => function ($q) {
            $q->with('payments')->latest();
        }]);

        $metrics = $shift->getLiveMetrics();

        return Inertia::render('shifts/Show', [
            'shift' => [
                'id' => $shift->id,
                'uuid' => $shift->uuid,
                'shift_number' => $shift->shift_number,
                'status' => $shift->status,
                'opened_at' => $shift->opened_at?->format('Y-m-d H:i:s'),
                'closed_at' => $shift->closed_at?->format('Y-m-d H:i:s'),
                'cashier_name' => $shift->user?->name ?? 'Unknown',
                'cashier_email' => $shift->user?->email,
                'starting_cash' => (float) $shift->starting_cash,
                'expected_cash' => $shift->status === 'open' ? $metrics['expected_cash'] : (float) $shift->expected_cash,
                'actual_cash' => $shift->actual_cash !== null ? (float) $shift->actual_cash : null,
                'difference' => $shift->difference !== null ? (float) $shift->difference : null,
                'opening_notes' => $shift->opening_notes,
                'closing_notes' => $shift->closing_notes,
                'metrics' => $metrics,
                'movements' => $shift->movements->map(fn ($m) => [
                    'id' => $m->id,
                    'type' => $m->type,
                    'amount' => (float) $m->amount,
                    'reason' => $m->reason,
                    'created_at' => $m->created_at?->format('Y-m-d H:i:s'),
                ]),
                'sales' => $shift->sales->map(fn ($s) => [
                    'id' => $s->id,
                    'invoice_no' => $s->invoice_no,
                    'total' => (float) $s->total,
                    'received_amount' => (float) $s->received_amount,
                    'refund_amount' => (float) $s->refund_amount,
                    'payment_method' => $s->payment_method,
                    'created_at' => $s->created_at?->format('Y-m-d H:i:s'),
                    'payments' => $s->payments->map(fn ($p) => [
                        'name' => $p->payment_method_name,
                        'amount' => (float) $p->amount,
                        'transaction_ref' => $p->transaction_ref,
                    ]),
                ]),
            ],
            'is_admin' => auth()->user()->hasRole('admin'),
        ]);
    }

    /**
     * Printable 80mm Z-Report (Shift Closing Slip).
     */
    public function zReport(CashierShift $shift)
    {
        if ($shift->user_id !== auth()->id() && ! auth()->user()->hasRole('admin')) {
            abort(403, 'Unauthorized.');
        }

        $shift->load(['user', 'movements']);
        $metrics = $shift->getLiveMetrics();

        $contents = SiteContent::getFormattedContents();
        $contact = $contents['contact'] ?? [];

        return Inertia::render('shifts/ZReport', [
            'is_admin' => auth()->user()->hasRole('admin'),
            'shift' => [
                'id' => $shift->id,
                'uuid' => $shift->uuid,
                'shift_number' => $shift->shift_number,
                'status' => $shift->status,
                'opened_at' => $shift->opened_at?->format('Y-m-d H:i:s'),
                'closed_at' => $shift->closed_at?->format('Y-m-d H:i:s') ?? now()->format('Y-m-d H:i:s'),
                'cashier_name' => $shift->user?->name ?? 'Unknown',
                'cashier_email' => $shift->user?->email,
                'starting_cash' => (float) $shift->starting_cash,
                'expected_cash' => $shift->status === 'open' ? $metrics['expected_cash'] : (float) $shift->expected_cash,
                'actual_cash' => $shift->actual_cash !== null ? (float) $shift->actual_cash : $metrics['expected_cash'],
                'difference' => $shift->difference !== null ? (float) $shift->difference : 0,
                'opening_notes' => $shift->opening_notes,
                'closing_notes' => $shift->closing_notes,
                'metrics' => $metrics,
                'movements' => $shift->movements->map(fn ($m) => [
                    'type' => $m->type,
                    'amount' => (float) $m->amount,
                    'reason' => $m->reason,
                    'created_at' => $m->created_at?->format('H:i'),
                ]),
            ],
            'site' => [
                'name' => config('app.name', 'HelixPharma Pharmacy'),
                'address' => $contact['address'] ?? 'No. 124, Pyay Road, Kamayut Township, Yangon',
                'phone' => $contact['hotline'] ?? '+95 9 123 456 789',
                'email' => $contact['email'] ?? 'support@helixpharma.com',
            ],
        ]);
    }
}
