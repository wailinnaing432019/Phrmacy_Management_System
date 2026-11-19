<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Services\Dashboard\DashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardService $dashboard,
    ) {}

    /**
     * Display the operational pharmacy dashboard.
     */
    public function index(Request $request)
    {
        return Inertia::render('dashboard', $this->dashboard->metrics($request->all()));
    }

    /**
     * Export sales data for the selected dashboard period as an Excel-friendly CSV.
     */
    public function export(Request $request): StreamedResponse
    {
        [$startDate, $endDate, $period] = $this->dashboard->resolveDateRange($request->all());

        $sales = Sale::query()
            ->with(['user', 'payments', 'items.medicine'])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->orderByDesc('created_at')
            ->get();

        $fileName = 'pharmacy_dashboard_sales_'.$startDate->format('Ymd').'_to_'.$endDate->format('Ymd').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($sales) {
            $handle = fopen('php://output', 'w');
            // Write UTF-8 BOM so Microsoft Excel renders characters and formatting cleanly
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($handle, [
                'Invoice No',
                'Date & Time',
                'Cashier',
                'Items Count',
                'Primary Payment Method',
                'All Payments Detail',
                'Gross Total (MMK)',
                'Refunded Total (MMK)',
                'Net Total (MMK)',
            ]);

            foreach ($sales as $sale) {
                $paymentDetail = $sale->payments->map(function ($p) {
                    return "{$p->payment_method_name}: ".number_format($p->amount);
                })->implode(' | ');

                $net = max(0, (float) $sale->total - (float) $sale->refunded_total);

                fputcsv($handle, [
                    $sale->invoice_no,
                    $sale->created_at?->format('Y-m-d H:i:s'),
                    $sale->user?->name ?? 'Unknown',
                    $sale->items->count(),
                    strtoupper($sale->payment_method),
                    $paymentDetail ?: strtoupper($sale->payment_method),
                    number_format($sale->total, 2, '.', ''),
                    number_format($sale->refunded_total, 2, '.', ''),
                    number_format($net, 2, '.', ''),
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }
}
