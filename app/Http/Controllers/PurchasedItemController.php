<?php

namespace App\Http\Controllers;

use App\Services\PurchasedItem\PurchasedItemService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PurchasedItemController extends Controller
{
    public function __construct(
        private readonly PurchasedItemService $purchasedItems,
    ) {}

    public function expiryWatchlist(Request $request)
    {
        $filter = (string) $request->input('filter', '30_days');
        $search = $request->input('search');

        $data = $this->purchasedItems->getExpiryWatchlist($filter, $search);

        return Inertia::render('inventory/Expiry', $data);
    }

    public function recordWaste(Request $request, int $id)
    {
        $validated = $request->validate([
            'quantity' => 'required|integer|min:1',
            'reason' => 'required|string|in:expired,damaged,broken,lost,recall',
            'note' => 'nullable|string|max:500',
        ]);

        try {
            $this->purchasedItems->recordWaste(
                $id,
                (int) $validated['quantity'],
                $validated['reason'],
                $validated['note'] ?? null,
            );

            return back()->with('success', 'Batch stock written off as waste successfully.');
        } catch (\InvalidArgumentException $e) {
            return back()->withErrors(['quantity' => $e->getMessage()]);
        }
    }

    public function update(Request $request, $id)
    {
        $data = $request->validate([
            'qty' => 'required|numeric|min:0',
            'sold_qty' => 'required|numeric|min:0',
            'available_qty' => 'required|numeric|min:0',
            'unit_price' => 'required|numeric|min:0',
            'mfd_date' => 'required|date',
            'exp_date' => 'required|date',
        ]);

        $this->purchasedItems->update((int) $id, $data);

        return back()->with('success', 'Purchased Item updated successfully!');
    }
}
