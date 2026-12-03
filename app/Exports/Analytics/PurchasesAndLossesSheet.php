<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class PurchasesAndLossesSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /** @var array<int, array<string, mixed>> */
    private array $combinedRows;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data)
    {
        $this->combinedRows = $this->buildCombinedRows();
    }

    public function title(): string
    {
        return 'Purchases & Losses';
    }

    public function array(): array
    {
        $count = count($this->combinedRows);

        $rows = [
            ['STOCK PURCHASES & LOSSES (FILTER BY TYPE: PURCHASE, REFUND, EXPIRED/WASTE, OR CASH SHORT)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Records',
                '',
                '',
                $this->subtotalSumFormula('F', $count),
                $this->subtotalSumFormula('G', $count),
                $this->subtotalSumFormula('H', $count),
            ],
            [
                'Type',
                'Date',
                'Reference',
                'Medicine / Details',
                'Staff',
                'Qty',
                'Purchase Value (MMK)',
                'Loss Amount (MMK)',
            ],
        ];

        foreach ($this->combinedRows as $row) {
            $rows[] = [
                $row['type'],
                $row['date'],
                $row['reference'],
                $row['details'],
                $row['staff'],
                $row['qty'],
                $row['purchase_cost'],
                $row['loss_amount'],
            ];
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
                    'H',
                    $count,
                    [
                        'F' => self::INTEGER_FORMAT,
                        'G' => self::CURRENCY_FORMAT,
                        'H' => self::PROFIT_LOSS_FORMAT,
                    ],
                    [
                        'A' => 24,
                        'B' => 13,
                        'C' => 18,
                        'D' => 36,
                        'E' => 18,
                        'F' => 10,
                        'G' => 22,
                        'H' => 20,
                    ],
                    ['H']
                );
            },
        ];
    }

    /**
     * Combine stock purchases, refunds, waste write-offs, and shift cash over/short.
     *
     * @return array<int, array<string, mixed>>
     */
    private function buildCombinedRows(): array
    {
        $rows = [];

        foreach ($this->data['purchase_rows'] ?? [] as $purchase) {
            $rows[] = $purchase;
        }

        foreach ($this->data['loss_rows'] ?? [] as $loss) {
            $isReturn = $loss['record_type'] === 'Customer Return';
            $rows[] = [
                'type' => $isReturn ? 'Customer Refund' : 'Expired / Waste Loss',
                'date' => $loss['date'],
                'reference' => $loss['reference'],
                'details' => $loss['subject'].($loss['reason'] ? " ({$loss['reason']})" : ''),
                'staff' => $loss['staff'],
                'qty' => $loss['qty'],
                'purchase_cost' => 0.0,
                'loss_amount' => $isReturn ? $loss['refund_paid'] : $loss['waste_cost'],
            ];
        }

        foreach ($this->data['shift_rows'] ?? [] as $shift) {
            if ($shift['status'] !== 'Closed' || $shift['difference'] === null) {
                continue;
            }
            $diff = (float) $shift['difference'];
            if (abs($diff) < 0.01) {
                continue;
            }

            $rows[] = [
                'type' => $diff < 0 ? 'Cash Drawer Short' : 'Cash Drawer Over',
                'date' => substr((string) ($shift['closed_at'] ?: $shift['opened_at']), 0, 10),
                'reference' => $shift['shift_number'],
                'details' => $diff < 0 ? 'Cashier drawer cash shortage' : 'Extra cash in drawer (reduces loss)',
                'staff' => $shift['cashier'],
                'qty' => 0,
                'purchase_cost' => 0.0,
                'loss_amount' => round(-$diff, 2),
            ];
        }

        usort($rows, fn ($a, $b) => strcmp((string) $b['date'], (string) $a['date']));

        return $rows;
    }
}
