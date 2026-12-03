<?php

namespace App\Http\Controllers;

use App\Exports\AnalyticsReportExport;
use App\Services\Dashboard\DashboardService;
use App\Services\Report\ReportAnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardService $dashboard,
        private readonly ReportAnalyticsService $analytics,
    ) {}

    /**
     * Display the operational pharmacy dashboard.
     */
    public function index(Request $request)
    {
        return Inertia::render('dashboard', $this->dashboard->metrics($request->all()));
    }

    /**
     * Export analytics workbook (.xlsx) with filters and Profit & Loss summary for the selected dashboard period.
     */
    public function export(Request $request): BinaryFileResponse
    {
        [$startDate, $endDate, $period] = $this->analytics->resolveDateRange($request);

        $data = $this->analytics->buildWorkbookData($startDate, $endDate, $period, 'all');
        $fileName = 'helixpharma_dashboard_analytics_'.$startDate->format('Ymd').'_to_'.$endDate->format('Ymd').'.xlsx';

        return Excel::download(new AnalyticsReportExport($data), $fileName);
    }
}
