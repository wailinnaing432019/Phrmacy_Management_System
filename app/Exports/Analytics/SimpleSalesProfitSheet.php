<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class SimpleSalesProfitSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /** @var array<int, array<string, mixed>> */
    private array $combinedRows;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data)
    {
        $this->combinedRows = $this->buildCombinedSales();
    }

    public function title(): string
    {
        return 'Sales & Profit';
    }

    public function array(): array
    {
        $count = count($this->combinedRows);

        $rows = [
            ['ALL SALES & PROFIT (USE ROW 4 FILTER ARROWS TO FILTER BY DATE, CHANNEL, STAFF, OR PROFIT/LOSS)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Receipts',
                '',
                '',
                $this->subtotalSumFormula('F', $count),
                $this->subtotalSumFormula('G', $count),
                $this->subtotalSumFormula('H', $count),
                $this->subtotalSumFormula('I', $count),
                $this->subtotalSumFormula('J', $count),
                '=IF(J3>0,"Profit",IF(J3<0,"Loss","Break-Even"))',
            ],
            [
                'Date',
                'Receipt / Order No',
                'Channel',
                'Staff / Customer',
                'Payment',
                'Gross Sales (MMK)',
                'Refund (MMK)',
                'Net Sales (MMK)',
                'Medicine Cost (MMK)',
                'Profit / (Loss) (MMK)',
                'Status',
            ],
        ];

        $rowNum = 5;
        foreach ($this->combinedRows as $row) {
            $rows[] = [
                $row['date'],
                $row['reference'],
                $row['channel'],
                $row['party'],
                $row['payment'],
                $row['gross'],
                $row['refund'],
                "=MAX(0,F{$rowNum}-G{$rowNum})",
                $row['cost'],
                "=H{$rowNum}-I{$rowNum}",
                "=IF(J{$rowNum}>0,\"Profit\",IF(J{$rowNum}<0,\"Loss\",\"Break-Even\"))",
            ];
            $rowNum++;
        }

        return $rows;
    }

    public function registerEvents(): array
    {
        $count = count($this->combinedRows);

        return [
            AfterSheet::class => function (AfterSheet $event) use ($count) {
                $sheet = $event->sheet->getDelegate();

                $this->styleFilteredTableSheet(
                    $sheet,
                    'K',
                    $count,
                    [
                        'F' => self::CURRENCY_FORMAT,
                        'G' => self::CURRENCY_FORMAT,
                        'H' => self::CURRENCY_FORMAT,
                        'I' => self::CURRENCY_FORMAT,
                        'J' => self::PROFIT_LOSS_FORMAT,
                    ],
                    [
                        'A' => 14,
                        'B' => 20,
                        'C' => 12,
                        'D' => 22,
                        'E' => 22,
                        'F' => 18,
                        'G' => 16,
                        'H' => 18,
                        'I' => 20,
                        'J' => 20,
                        'K' => 14,
                    ],
                    ['J']
                );
            },
        ];
    }

    /**
     * Combine POS sales and completed online orders into one clean list sorted by date descending.
     *
     * @return array<int, array<string, mixed>>
     */
    private function buildCombinedSales(): array
    {
        $rows = [];

        foreach ($this->data['sales_rows'] ?? [] as $sale) {
            $rows[] = [
                'date' => $sale['date'],
                'reference' => $sale['invoice_no'],
                'channel' => 'POS',
                'party' => $sale['cashier'],
                'payment' => $sale['primary_payment'],
                'gross' => $sale['gross_sales'],
                'refund' => $sale['refunded_total'],
                'cost' => $sale['cogs'],
            ];
        }

        foreach ($this->data['order_rows'] ?? [] as $order) {
            if ($order['status'] !== 'Completed') {
                continue;
            }

            $rows[] = [
                'date' => $order['date'],
                'reference' => $order['order_no'],
                'channel' => 'Online',
                'party' => $order['customer_name'],
                'payment' => $order['payment_method'],
                'gross' => $order['order_total'],
                'refund' => 0.0,
                'cost' => $order['cogs'],
            ];
        }

        usort($rows, fn ($a, $b) => strcmp((string) $b['date'], (string) $a['date']));

        return $rows;
    }
}
