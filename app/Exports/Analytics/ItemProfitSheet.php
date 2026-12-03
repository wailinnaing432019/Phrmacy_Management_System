<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class ItemProfitSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Item Profit & Loss';
    }

    public function array(): array
    {
        $items = $this->data['item_rows'];
        $count = count($items);

        $rows = [
            ['MEDICINE-BY-MEDICINE PROFIT & LOSS (FILTER BY CATEGORY OR PROFITABILITY)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Medicines',
                '',
                $this->subtotalSumFormula('E', $count),
                $this->subtotalSumFormula('F', $count),
                '=IF(E3>0,I3/E3,0)',
                '=IF(E3>0,J3/E3,0)',
                $this->subtotalSumFormula('I', $count),
                $this->subtotalSumFormula('J', $count),
                $this->subtotalSumFormula('K', $count),
                '=IF(I3>0,K3/I3,0)',
                '=IF(K3>0,"Profitable",IF(K3<0,"Loss","Break-Even"))',
            ],
            [
                'Medicine Name',
                'Category',
                'Barcode',
                'Base Unit',
                'Qty Sold (Base)',
                'Current Stock',
                'Avg Sell Price (MMK)',
                'Avg Buy Cost (MMK)',
                'Net Revenue (MMK)',
                'Total Cost (MMK)',
                'Profit / (Loss) (MMK)',
                'Margin %',
                'Profitability',
            ],
        ];

        $rowNum = 5;
        foreach ($items as $item) {
            $rows[] = [
                $item['name'],
                $item['category'],
                $item['barcode'],
                $item['base_unit'],
                $item['qty_sold'],
                $item['current_stock'],
                "=IF(E{$rowNum}>0,I{$rowNum}/E{$rowNum},0)",
                "=IF(E{$rowNum}>0,J{$rowNum}/E{$rowNum},0)",
                round((float) $item['net_revenue'], 2),
                round((float) $item['total_cost'], 2),
                "=I{$rowNum}-J{$rowNum}",
                "=IF(I{$rowNum}>0,K{$rowNum}/I{$rowNum},0)",
                "=IF(K{$rowNum}>0,\"Profitable\",IF(K{$rowNum}<0,\"Loss\",\"Break-Even\"))",
            ];
            $rowNum++;
        }

        return $rows;
    }

    public function registerEvents(): array
    {
        $count = count($this->data['item_rows']);

        return [
            AfterSheet::class => function (AfterSheet $event) use ($count) {
                $sheet = $event->sheet->getDelegate();

                $this->styleFilteredTableSheet(
                    $sheet,
                    'M',
                    $count,
                    [
                        'E' => self::INTEGER_FORMAT,
                        'F' => self::INTEGER_FORMAT,
                        'G' => self::CURRENCY_FORMAT,
                        'H' => self::CURRENCY_FORMAT,
                        'I' => self::CURRENCY_FORMAT,
                        'J' => self::CURRENCY_FORMAT,
                        'K' => self::PROFIT_LOSS_FORMAT,
                        'L' => self::PERCENT_FORMAT,
                    ],
                    [
                        'A' => 28,
                        'B' => 18,
                        'C' => 16,
                        'D' => 12,
                        'E' => 15,
                        'F' => 14,
                        'G' => 19,
                        'H' => 18,
                        'I' => 18,
                        'J' => 18,
                        'K' => 20,
                        'L' => 13,
                        'M' => 15,
                    ],
                    ['K']
                );
            },
        ];
    }
}
