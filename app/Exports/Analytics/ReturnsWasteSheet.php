<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class ReturnsWasteSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Returns & Waste Loss';
    }

    public function array(): array
    {
        $lossRows = $this->data['loss_rows'];
        $count = count($lossRows);

        $rows = [
            ['CUSTOMER RETURNS & EXPIRED / WASTE LOSSES (FILTER BY RECORD TYPE OR STAFF)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Records',
                '',
                '',
                '',
                $this->subtotalSumFormula('G', $count),
                '',
                $this->subtotalSumFormula('I', $count),
                $this->subtotalSumFormula('J', $count),
                $this->subtotalSumFormula('K', $count),
            ],
            [
                'Record Type',
                'Reference No',
                'Date',
                'Medicine / Invoice',
                'Processed By',
                'Reason / Note',
                'Qty',
                'Restocked?',
                'Refund Paid Out (MMK)',
                'Unrecovered / Waste Cost (MMK)',
                'Net Profit Impact (MMK)',
            ],
        ];

        $rowNum = 5;
        foreach ($lossRows as $loss) {
            $rows[] = [
                $loss['record_type'],
                $loss['reference'],
                $loss['date'],
                $loss['subject'],
                $loss['staff'],
                $loss['reason'],
                $loss['qty'],
                $loss['restocked'],
                $loss['refund_paid'],
                $loss['waste_cost'],
                "=-(I{$rowNum}+J{$rowNum})",
            ];
            $rowNum++;
        }

        return $rows;
    }

    public function registerEvents(): array
    {
        $count = count($this->data['loss_rows']);

        return [
            AfterSheet::class => function (AfterSheet $event) use ($count) {
                $sheet = $event->sheet->getDelegate();

                $this->styleFilteredTableSheet(
                    $sheet,
                    'K',
                    $count,
                    [
                        'G' => self::INTEGER_FORMAT,
                        'I' => self::CURRENCY_FORMAT,
                        'J' => self::CURRENCY_FORMAT,
                        'K' => self::PROFIT_LOSS_FORMAT,
                    ],
                    [
                        'A' => 22,
                        'B' => 20,
                        'C' => 13,
                        'D' => 30,
                        'E' => 18,
                        'F' => 30,
                        'G' => 10,
                        'H' => 12,
                        'I' => 20,
                        'J' => 24,
                        'K' => 22,
                    ],
                    ['K']
                );
            },
        ];
    }
}
