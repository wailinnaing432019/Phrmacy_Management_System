<?php

namespace App\Exports;

use App\Exports\Analytics\PurchasesAndLossesSheet;
use App\Exports\Analytics\SimpleSalesProfitSheet;
use App\Exports\Analytics\SimpleSummarySheet;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class AnalyticsReportExport implements WithMultipleSheets
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    /**
     * Build a clean, 3-sheet Excel report focused on Sales, Purchases, Loss & Profit.
     *
     * @return array<int, object>
     */
    public function sheets(): array
    {
        return [
            new SimpleSummarySheet($this->data),
            new SimpleSalesProfitSheet($this->data),
            new PurchasesAndLossesSheet($this->data),
        ];
    }
}
