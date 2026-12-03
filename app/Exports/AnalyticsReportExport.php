<?php

namespace App\Exports;

use App\Exports\Analytics\ItemProfitSheet;
use App\Exports\Analytics\OnlineOrdersSheet;
use App\Exports\Analytics\ProfitLossSummarySheet;
use App\Exports\Analytics\ReturnsWasteSheet;
use App\Exports\Analytics\SalesProfitSheet;
use App\Exports\Analytics\ShiftsDrawerSheet;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class AnalyticsReportExport implements WithMultipleSheets
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    /**
     * Build an ordered, non-accountant-friendly multi-sheet Excel analytics workbook.
     *
     * @return array<int, object>
     */
    public function sheets(): array
    {
        return [
            new ProfitLossSummarySheet($this->data),
            new SalesProfitSheet($this->data),
            new ItemProfitSheet($this->data),
            new OnlineOrdersSheet($this->data),
            new ShiftsDrawerSheet($this->data),
            new ReturnsWasteSheet($this->data),
        ];
    }
}
