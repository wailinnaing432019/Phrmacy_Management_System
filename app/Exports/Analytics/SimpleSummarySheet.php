<?php

namespace App\Exports\Analytics;

use App\Exports\Analytics\Concerns\HasAnalyticsSheetStyling;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class SimpleSummarySheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Summary';
    }

    public function array(): array
    {
        $meta = $this->data['meta'];
        $summary = $this->data['financial_summary'];
        $plCount = $this->countPurchaseAndLossRows();
        $lastPlRow = 4 + $plCount;

        $wasteAndShortFormula = $plCount > 0
            ? "=SUMIF('Purchases & Losses'!A5:A{$lastPlRow},\"Expired / Waste Loss\",'Purchases & Losses'!H5:H{$lastPlRow})+SUMIF('Purchases & Losses'!A5:A{$lastPlRow},\"Cash Drawer*\",'Purchases & Losses'!H5:H{$lastPlRow})"
            : 0;

        // Exact layout:
        // Row 1: Title
        // Row 2: Filter Metadata
        // Row 3: Spacer
        // Row 4: 4 Core Hero Card Labels
        // Row 5: 4 Core Hero Card Values (Sales, Purchases, Losses, Profit/Loss, Result)
        // Row 6: Spacer
        // Row 7: Section Title
        // Row 8: Table Header
        // Row 9: 1. Gross Sales (POS + Completed Online)
        // Row 10: 2. Less: Customer Refunds
        // Row 11: 3. Net Sales (Money Kept)
        // Row 12: 4. Purchases (New Stock Bought in Period)
        // Row 13: 5. Cost of Medicines Sold (Purchase Cost)
        // Row 14: 6. Expired / Waste & Drawer Loss
        // Row 15: 7. NET PROFIT / (LOSS)
        // Row 16: Final Result

        return [
            ['HELIXPHARMA — SALES, PURCHASES, LOSS & PROFIT SUMMARY', '', '', '', ''],
            [
                sprintf(
                    'Period: %s (%s to %s)   |   Staff Filter: %s   |   Generated: %s',
                    strtoupper(str_replace('_', ' ', (string) $meta['period'])),
                    $meta['start_date'],
                    $meta['end_date'],
                    $meta['cashier_name'],
                    $meta['generated_at']
                ),
                '', '', '', '',
            ],
            ['', '', '', '', ''],
            ['TOTAL SALES (NET)', 'PURCHASES (STOCK BOUGHT)', 'TOTAL LOSS (REFUND + WASTE)', 'NET PROFIT / (LOSS)', 'RESULT'],
            ['=C11', '=C12', '=C10+C14', '=C15', '=IF(C15>0,"PROFIT",IF(C15<0,"LOSS","BREAK-EVEN"))'],
            ['', '', '', '', ''],
            ['SIMPLE BREAKDOWN (EASY VIEW)', '', '', '', ''],
            ['Step', 'Item', 'Amount (MMK)', 'Share (%)', 'Simple Meaning'],
            ['1 (+)', 'Total Gross Sales (POS + Online)', '=\'Sales & Profit\'!F3', '=IF($C$11>0,C9/$C$11,0)', 'All bills from counter sales and completed online orders.'],
            ['2 (-)', 'Customer Refunds Returned', '=\'Sales & Profit\'!G3', '=IF($C$11>0,C10/$C$11,0)', 'Money refunded back to customers on returns.'],
            ['3 (=)', 'Total Sales Kept (Net Sales)', '=C9-C10', '=IF(C11>0,1,0)', 'Actual sales money remaining after refunds.'],
            ['4 (Info)', 'Stock Purchases (New Stock Bought)', '=\'Purchases & Losses\'!G3', '', 'Money spent buying stock batches in this period (asset until sold).'],
            ['5 (-)', 'Cost of Medicines Sold', '=\'Sales & Profit\'!I3', '=IF($C$11>0,C13/$C$11,0)', 'What we originally paid suppliers for the sold items.'],
            ['6 (-)', 'Expired / Waste & Cash Short Loss', $wasteAndShortFormula, '=IF($C$11>0,C14/$C$11,0)', 'Stock written off (expired/damaged) plus any cashier cash shortage.'],
            ['7 (=)', 'NET PROFIT / (LOSS)', '=C11-C13-C14', '=IF($C$11>0,C15/$C$11,0)', 'Bottom-line profit or loss (Net Sales - Sold Cost - Waste/Short Loss).'],
            ['Status', 'Profit / Loss Result', '=IF(C15>0,"PROFIT — Making Money",IF(C15<0,"LOSS — Losing Money","BREAK-EVEN"))', '', $summary['pos_invoices_count'].' POS bills · '.$summary['online_completed_count'].' Online orders · '.$summary['returns_count'].' Returns'],
        ];
    }

    public function registerEvents(): array
    {
        $isProfit = ($this->data['financial_summary']['net_profit'] ?? 0) >= 0;

        return [
            AfterSheet::class => function (AfterSheet $event) use ($isProfit) {
                $sheet = $event->sheet->getDelegate();

                $sheet->mergeCells('A1:E1');
                $sheet->getStyle('A1:E1')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 14, 'color' => ['rgb' => 'FFFFFF']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0F172A']],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(1)->setRowHeight(30);

                $sheet->mergeCells('A2:E2');
                $sheet->getStyle('A2:E2')->applyFromArray([
                    'font' => ['italic' => true, 'size' => 10, 'color' => ['rgb' => '334155']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F1F5F9']],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(2)->setRowHeight(20);

                // Top 4 Hero Cards + Status (Rows 4-5)
                $sheet->getStyle('A4:E4')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 9, 'color' => ['rgb' => '475569']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'E2E8F0']],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CBD5E1']]],
                ]);
                $sheet->getRowDimension(4)->setRowHeight(22);

                $sheet->getStyle('A5:E5')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 13, 'color' => ['rgb' => '0F172A']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F8FAFC']],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CBD5E1']]],
                ]);
                $sheet->getStyle('A5:D5')->getNumberFormat()->setFormatCode(self::PROFIT_LOSS_FORMAT);

                $profitRgb = $isProfit ? 'DCFCE7' : 'FEE2E2';
                $profitTextRgb = $isProfit ? '166534' : '991B1B';
                $sheet->getStyle('D5:E5')->applyFromArray([
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => $profitRgb]],
                    'font' => ['bold' => true, 'size' => 13, 'color' => ['rgb' => $profitTextRgb]],
                ]);
                $sheet->getRowDimension(5)->setRowHeight(28);

                // Table Section Header (Rows 7-8)
                $sheet->mergeCells('A7:E7');
                $sheet->getStyle('A7:E7')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 11, 'color' => ['rgb' => '0F172A']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'CCFBF1']],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(7)->setRowHeight(22);

                $sheet->getStyle('A8:E8')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => 'FFFFFF']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0D9488']],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(8)->setRowHeight(24);

                // Breakdown Rows (Rows 9-16)
                $sheet->getStyle('A9:E16')->applyFromArray([
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E2E8F0']]],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                for ($r = 9; $r <= 16; $r++) {
                    $sheet->getRowDimension($r)->setRowHeight(22);
                }
                $sheet->getStyle('C9:C15')->getNumberFormat()->setFormatCode(self::PROFIT_LOSS_FORMAT);
                $sheet->getStyle('C9:C15')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $sheet->getStyle('D9:D15')->getNumberFormat()->setFormatCode(self::PERCENT_FORMAT);
                $sheet->getStyle('D9:D15')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);

                // Highlight Net Sales (Row 11) and Purchases (Row 12)
                $sheet->getStyle('A11:E11')->applyFromArray([
                    'font' => ['bold' => true],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EFF6FF']],
                ]);
                $sheet->getStyle('A12:E12')->applyFromArray([
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F8FAFC']],
                ]);

                // Final Net Profit / Loss Row (Row 15-16)
                $sheet->mergeCells('C16:D16');
                $sheet->getStyle('A15:E16')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 11, 'color' => ['rgb' => $profitTextRgb]],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => $profitRgb]],
                ]);
                $sheet->getRowDimension(15)->setRowHeight(26);

                $sheet->getColumnDimension('A')->setWidth(24);
                $sheet->getColumnDimension('B')->setWidth(36);
                $sheet->getColumnDimension('C')->setWidth(24);
                $sheet->getColumnDimension('D')->setWidth(24);
                $sheet->getColumnDimension('E')->setWidth(56);
            },
        ];
    }

    private function countPurchaseAndLossRows(): int
    {
        $count = count($this->data['purchase_rows'] ?? []) + count($this->data['loss_rows'] ?? []);
        foreach ($this->data['shift_rows'] ?? [] as $shift) {
            if ($shift['status'] === 'Closed' && $shift['difference'] !== null && abs((float) $shift['difference']) >= 0.01) {
                $count++;
            }
        }

        return $count;
    }
}
