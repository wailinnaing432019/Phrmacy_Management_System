<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class OnlineOrdersSheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Online Orders';
    }

    public function array(): array
    {
        $orders = $this->data['order_rows'];
        $count = count($orders);

        $rows = [
            ['ONLINE STOREFRONT ORDERS (ONLY COMPLETED ORDERS COUNT TOWARD REALIZED PROFIT)'],
            [$this->buildFilterSummaryText($this->data['meta'])],
            [
                'FILTERED TOTALS',
                $this->subtotalCountFormula('A', $count),
                'Orders',
                '',
                '',
                '',
                $this->subtotalSumFormula('G', $count),
                $this->subtotalSumFormula('H', $count),
                $this->subtotalSumFormula('I', $count),
                $this->subtotalSumFormula('J', $count),
                '=IF(J3>0,"Profit",IF(J3<0,"Loss","Break-Even"))',
            ],
            [
                'Order No',
                'Date',
                'Customer Name',
                'Phone',
                'Order Status',
                'Payment Method',
                'Order Value (MMK)',
                'Realized Revenue (MMK)',
                'Medicine Cost / COGS (MMK)',
                'Profit / (Loss) (MMK)',
                'Profit Status',
            ],
        ];

        $rowNum = 5;
        foreach ($orders as $order) {
            $rows[] = [
                $order['order_no'],
                $order['date'],
                $order['customer_name'],
                $order['phone'],
                $order['status'],
                $order['payment_method'],
                $order['order_total'],
                "=IF(E{$rowNum}=\"Completed\",G{$rowNum},0)",
                $order['cogs'],
                "=H{$rowNum}-I{$rowNum}",
                "=IF(E{$rowNum}<>\"Completed\",\"Not Counted Yet\",IF(J{$rowNum}>0,\"Profit\",IF(J{$rowNum}<0,\"Loss\",\"Break-Even\")))",
            ];
            $rowNum++;
        }

        return $rows;
    }

    public function registerEvents(): array
    {
        $count = count($this->data['order_rows']);

        return [
            AfterSheet::class => function (AfterSheet $event) use ($count) {
                $sheet = $event->sheet->getDelegate();

                $this->styleFilteredTableSheet(
                    $sheet,
                    'K',
                    $count,
                    [
                        'G' => self::CURRENCY_FORMAT,
                        'H' => self::CURRENCY_FORMAT,
                        'I' => self::CURRENCY_FORMAT,
                        'J' => self::PROFIT_LOSS_FORMAT,
                    ],
                    [
                        'A' => 20,
                        'B' => 13,
                        'C' => 22,
                        'D' => 16,
                        'E' => 15,
                        'F' => 16,
                        'G' => 18,
                        'H' => 21,
                        'I' => 22,
                        'J' => 20,
                        'K' => 18,
                    ],
                    ['J']
                );
            },
        ];
    }
}
