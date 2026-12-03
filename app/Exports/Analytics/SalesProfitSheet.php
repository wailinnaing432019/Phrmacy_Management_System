<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class SalesProfitSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Sales & Profit';
    }

    public function array(): array
    {
        $salesRows = $this->data['sales_rows'];
        $count = count($salesRows);

        $rows = [
            ['POS SALES & PER-INVOICE PROFIT / LOSS (USE ROW 4 ARROWS TO FILTER)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Invoices',
                '',
                '',
                '',
                $this->subtotalSumFormula('G', $count),
                $this->subtotalSumFormula('H', $count),
                $this->subtotalSumFormula('I', $count),
                $this->subtotalSumFormula('J', $count),
                $this->subtotalSumFormula('K', $count),
                $this->subtotalSumFormula('L', $count),
                '=IF(J3>0,L3/J3,0)',
                '=IF(L3>0,"Profit",IF(L3<0,"Loss","Break-Even"))',
            ],
            [
                'Invoice No',
                'Date',
                'Time',
                'Cashier',
                'Payment Method',
                'Payment Breakdown',
                'Line Items',
                'Gross Sales (MMK)',
                'Refunded (MMK)',
                'Net Revenue (MMK)',
                'Medicine Cost / COGS (MMK)',
                'Profit / (Loss) (MMK)',
                'Profit Margin %',
                'Profit Status',
            ],
        ];

        $rowNum = 5;
        foreach ($salesRows as $s) {
            $rows[] = [
                $s['invoice_no'],
                $s['date'],
                $s['time'],
                $s['cashier'],
                $s['primary_payment'],
                $s['payments_detail'],
                $s['items_count'],
                $s['gross_sales'],
                $s['refunded_total'],
                "=MAX(0,H{$rowNum}-I{$rowNum})",
                $s['cogs'],
                "=J{$rowNum}-K{$rowNum}",
                "=IF(J{$rowNum}>0,L{$rowNum}/J{$rowNum},0)",
                "=IF(L{$rowNum}>0,\"Profit\",IF(L{$rowNum}<0,\"Loss\",\"Break-Even\"))",
            ];
            $rowNum++;
        }

        return $rows;
    }

    public function registerEvents(): array
    {
        $count = count($this->data['sales_rows']);

        return [
            AfterSheet::class => function (AfterSheet $event) use ($count) {
                $sheet = $event->sheet->getDelegate();

                $this->styleFilteredTableSheet(
                    $sheet,
                    'N',
                    $count,
                    [
                        'G' => self::INTEGER_FORMAT,
                        'H' => self::CURRENCY_FORMAT,
                        'I' => self::CURRENCY_FORMAT,
                        'J' => self::CURRENCY_FORMAT,
                        'K' => self::CURRENCY_FORMAT,
                        'L' => self::PROFIT_LOSS_FORMAT,
                        'M' => self::PERCENT_FORMAT,
                    ],
                    [
                        'A' => 20,
                        'B' => 13,
                        'C' => 11,
                        'D' => 18,
                        'E' => 22,
                        'F' => 30,
                        'G' => 12,
                        'H' => 18,
                        'I' => 16,
                        'J' => 18,
                        'K' => 22,
                        'L' => 20,
                        'M' => 15,
                        'N' => 14,
                    ],
                    ['L']
                );
            },
        ];
    }
}
