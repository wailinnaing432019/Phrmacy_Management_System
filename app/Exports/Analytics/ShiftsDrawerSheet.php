<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class ShiftsDrawerSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Shifts & Cash Drawer';
    }

    public function array(): array
    {
        $shifts = $this->data['shift_rows'];
        $count = count($shifts);

        $rows = [
            ['CASHIER SHIFTS & DRAWER AUDIT (NEGATIVE OVER/SHORT MEANS CASH MISSING)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Shifts',
                '',
                '',
                $this->subtotalSumFormula('F', $count),
                $this->subtotalSumFormula('G', $count),
                $this->subtotalSumFormula('H', $count),
                $this->subtotalSumFormula('I', $count),
                '=IF(I3=0,"Balanced",IF(I3>0,"Cash Over","Cash Short"))',
                $this->subtotalSumFormula('K', $count),
                $this->subtotalSumFormula('L', $count),
                $this->subtotalSumFormula('M', $count),
            ],
            [
                'Shift No',
                'Cashier',
                'Shift Status',
                'Opened At',
                'Closed At',
                'Starting Float (MMK)',
                'Expected Cash (MMK)',
                'Actual Counted (MMK)',
                'Cash Over / (Short) (MMK)',
                'Audit Status',
                'Total Shift Sales (MMK)',
                'Cash Sales (MMK)',
                'Digital Sales (MMK)',
            ],
        ];

        $rowNum = 5;
        foreach ($shifts as $shift) {
            $hasActual = $shift['actual_cash'] !== null;
            $rows[] = [
                $shift['shift_number'],
                $shift['cashier'],
                $shift['status'],
                $shift['opened_at'],
                $shift['closed_at'],
                $shift['starting_cash'],
                $shift['expected_cash'],
                $hasActual ? $shift['actual_cash'] : null,
                $hasActual ? "=H{$rowNum}-G{$rowNum}" : null,
                $shift['audit_status'],
                $shift['total_sales'],
                $shift['cash_sales'],
                $shift['digital_sales'],
            ];
            $rowNum++;
        }

        return $rows;
    }

    public function registerEvents(): array
    {
        $count = count($this->data['shift_rows']);

        return [
            AfterSheet::class => function (AfterSheet $event) use ($count) {
                $sheet = $event->sheet->getDelegate();

                $this->styleFilteredTableSheet(
                    $sheet,
                    'M',
                    $count,
                    [
                        'F' => self::CURRENCY_FORMAT,
                        'G' => self::CURRENCY_FORMAT,
                        'H' => self::CURRENCY_FORMAT,
                        'I' => self::PROFIT_LOSS_FORMAT,
                        'K' => self::CURRENCY_FORMAT,
                        'L' => self::CURRENCY_FORMAT,
                        'M' => self::CURRENCY_FORMAT,
                    ],
                    [
                        'A' => 18,
                        'B' => 18,
                        'C' => 13,
                        'D' => 18,
                        'E' => 18,
                        'F' => 18,
                        'G' => 18,
                        'H' => 18,
                        'I' => 22,
                        'J' => 14,
                        'K' => 20,
                        'L' => 18,
                        'M' => 18,
                    ],
                    ['I']
                );
            },
        ];
    }
}
