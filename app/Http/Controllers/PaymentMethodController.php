<?php

namespace App\Http\Controllers;

use App\Models\PaymentMethod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class PaymentMethodController extends Controller
{
    /**
     * Display a listing of payment methods.
     */
    public function index()
    {
        $methods = PaymentMethod::query()
            ->orderBy('sort_order')
            ->get()
            ->map(fn (PaymentMethod $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'code' => $p->code,
                'type' => $p->type,
                'account_name' => $p->account_name,
                'account_number' => $p->account_number,
                'qr_image' => $p->qr_image ? '/storage/'.ltrim($p->qr_image, '/') : null,
                'instructions' => $p->instructions,
                'is_active' => $p->is_active,
                'sort_order' => $p->sort_order,
                'updated_at' => $p->updated_at->format('d-m-Y H:i'),
            ]);

        return Inertia::render('payment-methods/Index', [
            'paymentMethods' => $methods,
        ]);
    }

    /**
     * Store a newly created payment method in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'code' => 'required|string|max:50|alpha_dash|unique:payment_methods,code',
            'type' => 'required|string|in:cash,digital,card',
            'account_name' => 'nullable|string|max:150',
            'account_number' => 'nullable|string|max:100',
            'instructions' => 'nullable|string|max:500',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
            'qr_image' => 'nullable|image|max:2048',
        ]);

        $qrPath = null;
        if ($request->hasFile('qr_image')) {
            $qrPath = $request->file('qr_image')->store('payment_methods', 'public');
        }

        PaymentMethod::create([
            'name' => $validated['name'],
            'code' => Str::lower($validated['code']),
            'type' => $validated['type'],
            'account_name' => $validated['account_name'] ?? null,
            'account_number' => $validated['account_number'] ?? null,
            'instructions' => $validated['instructions'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'sort_order' => $validated['sort_order'] ?? 0,
            'qr_image' => $qrPath,
        ]);

        return back()->with('success', "Payment method '{$validated['name']}' created successfully.");
    }

    /**
     * Update the specified payment method.
     */
    public function update(Request $request, PaymentMethod $paymentMethod)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'code' => [
                'required',
                'string',
                'max:50',
                'alpha_dash',
                Rule::unique('payment_methods', 'code')->ignore($paymentMethod->id),
            ],
            'type' => 'required|string|in:cash,digital,card',
            'account_name' => 'nullable|string|max:150',
            'account_number' => 'nullable|string|max:100',
            'instructions' => 'nullable|string|max:500',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
            'qr_image' => 'nullable|image|max:2048',
            'remove_qr' => 'nullable|boolean',
        ]);

        $qrPath = $paymentMethod->qr_image;

        if (! empty($validated['remove_qr']) && $qrPath) {
            Storage::disk('public')->delete($qrPath);
            $qrPath = null;
        }

        if ($request->hasFile('qr_image')) {
            if ($qrPath) {
                Storage::disk('public')->delete($qrPath);
            }
            $qrPath = $request->file('qr_image')->store('payment_methods', 'public');
        }

        $paymentMethod->update([
            'name' => $validated['name'],
            'code' => Str::lower($validated['code']),
            'type' => $validated['type'],
            'account_name' => $validated['account_name'] ?? null,
            'account_number' => $validated['account_number'] ?? null,
            'instructions' => $validated['instructions'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'sort_order' => $validated['sort_order'] ?? 0,
            'qr_image' => $qrPath,
        ]);

        return back()->with('success', "Payment method '{$paymentMethod->name}' updated successfully.");
    }

    /**
     * Toggle active/inactive status.
     */
    public function toggle(PaymentMethod $paymentMethod)
    {
        if ($paymentMethod->code === 'cash' && $paymentMethod->is_active) {
            return back()->withErrors(['error' => 'Cash payment method cannot be deactivated.']);
        }

        $paymentMethod->update([
            'is_active' => ! $paymentMethod->is_active,
        ]);

        $status = $paymentMethod->is_active ? 'enabled' : 'disabled';

        return back()->with('success', "Payment method '{$paymentMethod->name}' has been {$status}.");
    }

    /**
     * Remove the specified payment method.
     */
    public function destroy(PaymentMethod $paymentMethod)
    {
        if ($paymentMethod->code === 'cash') {
            return back()->withErrors(['error' => 'Default Cash payment method cannot be deleted.']);
        }

        if ($paymentMethod->qr_image) {
            Storage::disk('public')->delete($paymentMethod->qr_image);
        }

        $paymentMethod->delete();

        return back()->with('success', 'Payment method deleted successfully.');
    }
}
