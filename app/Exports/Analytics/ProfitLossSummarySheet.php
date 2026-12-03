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

class ProfitLossSummarySheet implements FromArray, WithEvents, WithTitle
{
    use HasAnalyticsSheetStyling;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(private readonly array $data) {}

    public function title(): string
    {
        return 'Profit & Loss Summary';
    }

    public function array(): array
    {
        $meta = $this->data['meta'];
        $summary = $this->data['financial_summary'];
        $payments = $this->data['payment_rows'];
        $lossCount = count($this->data['loss_rows']);

        $isProfit = $summary['net_profit'] >= 0;

        $wasteFormula = $lossCount > 0
            ? '=SUMIF(\'Returns & Waste Loss\'!A5:A'.(4 + $lossCount).',"Expired / Waste Loss",\'Returns & Waste Loss\'!J5:J'.(4 + $lossCount).')'
            : 0;

        $rows = [
            // Row 1: Banner
            ['HELIXPHARMA — BUSINESS PERFORMANCE & PROFIT / LOSS SUMMARY', '', '', '', ''],
            // Row 2: Active Filter Info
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
            // Row 4–5: Top Visual KPI Highlights
            ['NET REVENUE (MONEY KEPT)', 'COST OF MEDICINES SOLD', 'GROSS PROFIT', 'NET PROFIT / (LOSS)', 'OVERALL RESULT'],
            ['=C13', '=C14', '=C15', '=C18', $isProfit ? 'PROFIT' : 'LOSS'],
            ['', '', '', '', ''],
            // Row 7–8: Section Title + Headers
            ['STEP-BY-STEP PROFIT & LOSS STATEMENT (EASY VIEW)', '', '', '', ''],
            ['Step', 'Financial Item', 'Amount (MMK)', '% of Net Revenue', 'Plain-English Meaning (Easy Guide)'],
            // Row 9..17 -> wait: let's track exact row numbers carefully!
        ];

        // Let's check exact row numbers right here:
        // Row 1: Title
        // Row 2: Filter info
        // Row 3: Blank spacer
        // Row 4: KPI Labels
        // Row 5: KPI Values (references C12, C13, C14, C17 below — let's match exact row numbers!)
        // Row 6: Blank spacer
        // Row 7: Section B Title
        // Row 8: Section B Column Headers
        // Row 9: + POS Counter Sales (Gross)
        // Row 10: + Online Orders (Completed)
        // Row 11: - Customer Refunds Given Back
        // Row 12: = Net Revenue (Actual Money Kept)
        // Row 13: - Medicine Purchase Cost (COGS)
        // Row 14: = Gross Profit (Sales Profit)
        // Row 15: - Expired / Damaged Stock Loss
        // Row 16: +/- Cashier Drawer Over / (Short)
        // Row 17: = FINAL NET PROFIT / (LOSS)
        // Row 18: Overall Verdict

        // Fix Row 5 references to match Rows 12, 13, 14, 17!
        $rows[4] = ['=C12', '=C13', '=C14', '=C17', '=IF(C17>0,"PROFIT",IF(C17<0,"LOSS","BREAK-EVEN"))'];

        $rows[] = ['1 (+)', 'Counter POS Sales (Gross)', '=\'Sales & Profit\'!H3', '=IF($C$12>0,C9/$C$12,0)', 'Total counter bills before subtracting any customer refunds.'];
        $rows[] = ['2 (+)', 'Completed Online Storefront Orders', '=\'Online Orders\'!H3', '=IF($C$12>0,C10/$C$12,0)', $meta['is_all_cashiers'] ? 'Money earned from completed online customer orders.' : 'Excluded when filtered to a single cashier.'];
        $rows[] = ['3 (-)', 'Customer Refunds Returned', '=\'Sales & Profit\'!I3', '=IF($C$12>0,C11/$C$12,0)', 'Cash or digital wallet money refunded to returning customers.'];
        $rows[] = ['4 (=)', 'NET REVENUE (Actual Money Kept)', '=C9+C10-C11', '=IF(C12>0,1,0)', 'Actual sales money kept after giving refunds back.'];
        $rows[] = ['5 (-)', 'Cost of Medicines Sold (Purchase Cost)', '=\'Sales & Profit\'!K3+\'Online Orders\'!I3', '=IF($C$12>0,C13/$C$12,0)', 'Original supplier cost for all items sold (restocked returns excluded).'];
        $rows[] = ['6 (=)', 'GROSS PROFIT (Profit From Sales)', '=C12-C13', '=IF($C$12>0,C14/$C$12,0)', 'Money earned from sales minus the purchase cost of sold medicines.'];
        $rows[] = ['7 (-)', 'Expired / Damaged Stock Loss (Waste)', $wasteFormula, '=IF($C$12>0,C15/$C$12,0)', 'Purchase value lost from expired or damaged stock write-offs.'];
        $rows[] = ['8 (+/-)', 'Cashier Drawer Over / (Short)', '=\'Shifts & Cash Drawer\'!I3', '=IF($C$12>0,C16/$C$12,0)', 'Negative (-) means cash missing in register drawer; Positive (+) means extra cash.'];
        $rows[] = ['9 (=)', 'FINAL NET PROFIT / (LOSS)', '=C14-C15+C16', '=IF($C$12>0,C17/$C$12,0)', 'True bottom-line profit or loss after product cost, waste, and drawer audit.'];
        $rows[] = ['Result', 'Business Status', '=IF(C17>0,"PROFIT — Business Made Money",IF(C17<0,"LOSS — Expenses Exceeded Margin","BREAK-EVEN"))', '', 'Green = Profitable period | Red = Loss period.'];

        // Row 19: Spacer
        $rows[] = ['', '', '', '', ''];

        // Row 20: Payment Channels Section Title
        $rows[] = ['MONEY COLLECTED BY PAYMENT CHANNEL (POS)', '', '', '', ''];
        // Row 21: Payment Table Headers
        $rows[] = ['Channel', 'Method Code', 'Transactions', 'Amount Collected (MMK)', 'Share (%)'];

        $paymentStartRow = count($rows) + 1; // 22
        if ($payments->isEmpty()) {
            $rows[] = ['No POS payments recorded in this period', '-', 0, 0, 0];
            $paymentEndRow = $paymentStartRow;
        } else {
            foreach ($payments as $p) {
                $rows[] = [
                    $p['name'],
                    $p['code'],
                    $p['count'],
                    $p['amount'],
                    $p['share_pct'],
                ];
            }
            $paymentEndRow = count($rows);
        }

        // Total row for Payments
        $rows[] = [
            'TOTAL COLLECTED',
            '',
            "=SUM(C{$paymentStartRow}:C{$paymentEndRow})",
            "=SUM(D{$paymentStartRow}:D{$paymentEndRow})",
            "=SUM(E{$paymentStartRow}:E{$paymentEndRow})",
        ];
        $paymentTotalRow = count($rows);

        // Spacer & Business Context / Restock Cashflow Note
        $rows[] = ['', '', '', '', ''];
        $rows[] = ['ADDITIONAL HELPFUL CONTEXT FOR OWNERS', '', '', '', ''];
        $rows[] = ['Metric', 'Value', 'Unit', 'Note for Non-Accountants', ''];
        $rows[] = ['Total Counter Invoices', $summary['pos_invoices_count'], 'Invoices', 'Number of POS receipts issued during the selected period.', ''];
        $rows[] = ['Completed Online Orders', $summary['online_completed_count'], 'Orders', 'Online orders marked Completed (Pending/Cancelled are excluded from Profit).', ''];
        $rows[] = ['Returns Processed', $summary['returns_count'], 'Returns', 'Total customer return slips created in this date range.', ''];
        $rows[] = ['New Stock Purchased (Restocking)', $summary['stock_purchased_cost'], 'MMK', 'Cash spent buying inventory batches in this period (an asset until sold/expired, not an immediate loss).', ''];

        return $rows;
    }

    public function registerEvents(): array
    {
        $summary = $this->data['financial_summary'];
        $paymentsCount = max(1, count($this->data['payment_rows']));
        $paymentStartRow = 22;
        $paymentEndRow = 21 + $paymentsCount;
        $paymentTotalRow = $paymentEndRow + 1;
        $contextHeaderRow = $paymentTotalRow + 3;
        $isProfit = $summary['net_profit'] >= 0;

        return [
            AfterSheet::class => function (AfterSheet $event) use ($paymentStartRow, $paymentTotalRow, $contextHeaderRow, $isProfit) {
                $sheet = $event->sheet->getDelegate();

                // Row 1 Banner
                $sheet->mergeCells('A1:E1');
                $sheet->getStyle('A1:E1')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 14, 'color' => ['rgb' => 'FFFFFF']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0F172A']],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER, 'horizontal' => Alignment::HORIZONTAL_LEFT],
                ]);
                $sheet->getRowDimension(1)->setRowHeight(30);

                // Row 2 Meta
                $sheet->mergeCells('A2:E2');
                $sheet->getStyle('A2:E2')->applyFromArray([
                    'font' => ['italic' => true, 'size' => 10, 'color' => ['rgb' => '334155']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F1F5F9']],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(2)->setRowHeight(20);

                // KPI Cards (Rows 4-5)
                $sheet->getStyle('A4:E4')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 9, 'color' => ['rgb' => '475569']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'E2E8F0']],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CBD5E1']]],
                ]);
                $sheet->getRowDimension(4)->setRowHeight(20);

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

                // Section B Header (Rows 7-8)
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

                // P&L Lines (Rows 9-18)
                $sheet->getStyle('A9:E18')->applyFromArray([
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E2E8F0']]],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                for ($r = 9; $r <= 18; $r++) {
                    $sheet->getRowDimension($r)->setRowHeight(21);
                }
                $sheet->getStyle('C9:C17')->getNumberFormat()->setFormatCode(self::PROFIT_LOSS_FORMAT);
                $sheet->getStyle('C9:C17')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $sheet->getStyle('D9:D17')->getNumberFormat()->setFormatCode(self::PERCENT_FORMAT);
                $sheet->getStyle('D9:D17')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);

                // Highlight Net Revenue (Row 12) & Gross Profit (Row 14)
                $sheet->getStyle('A12:E12')->applyFromArray([
                    'font' => ['bold' => true],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EFF6FF']],
                ]);
                $sheet->getStyle('A14:E14')->applyFromArray([
                    'font' => ['bold' => true],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F0FDFA']],
                ]);

                // Final Net Profit / Loss Row (Row 17-18)
                $sheet->mergeCells('C18:D18');
                $sheet->getStyle('A17:E18')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 11, 'color' => ['rgb' => $profitTextRgb]],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => $profitRgb]],
                ]);
                $sheet->getRowDimension(17)->setRowHeight(25);

                // Payment Section (Row 20-21 + rows + total)
                $sheet->mergeCells('A20:E20');
                $sheet->getStyle('A20:E20')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 11, 'color' => ['rgb' => '0F172A']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'E0F2FE']],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(20)->setRowHeight(22);

                $sheet->getStyle('A21:E21')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => 'FFFFFF']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0284C7']],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getRowDimension(21)->setRowHeight(22);

                $sheet->getStyle("A{$paymentStartRow}:E{$paymentTotalRow}")->applyFromArray([
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E2E8F0']]],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getStyle("C{$paymentStartRow}:C{$paymentTotalRow}")->getNumberFormat()->setFormatCode(self::INTEGER_FORMAT);
                $sheet->getStyle("D{$paymentStartRow}:D{$paymentTotalRow}")->getNumberFormat()->setFormatCode(self::CURRENCY_FORMAT);
                $sheet->getStyle("E{$paymentStartRow}:E{$paymentTotalRow}")->getNumberFormat()->setFormatCode(self::PERCENT_FORMAT);
                $sheet->getStyle("C{$paymentStartRow}:E{$paymentTotalRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $sheet->getStyle("A{$paymentTotalRow}:E{$paymentTotalRow}")->applyFromArray([
                    'font' => ['bold' => true],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'DBEAFE']],
                ]);

                // Context Section
                $contextTitleRow = $contextHeaderRow - 1;
                $contextEndRow = $contextHeaderRow + 4;
                $sheet->mergeCells("A{$contextTitleRow}:E{$contextTitleRow}");
                $sheet->getStyle("A{$contextTitleRow}:E{$contextTitleRow}")->applyFromArray([
                    'font' => ['bold' => true, 'size' => 11, 'color' => ['rgb' => '0F172A']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F1F5F9']],
                ]);
                $sheet->getStyle("A{$contextHeaderRow}:E{$contextHeaderRow}")->applyFromArray([
                    'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '475569']],
                ]);
                $sheet->getStyle("A{$contextHeaderRow}:E{$contextEndRow}")->applyFromArray([
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E2E8F0']]],
                ]);
                $sheet->getStyle('B'.($contextHeaderRow + 1).":B{$contextEndRow}")->getNumberFormat()->setFormatCode(self::CURRENCY_FORMAT);
                $sheet->getStyle('B'.($contextHeaderRow + 1).":B{$contextEndRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);

                // Generous fixed column widths so labels and explanations read cleanly
                $sheet->getColumnDimension('A')->setWidth(24);
                $sheet->getColumnDimension('B')->setWidth(38);
                $sheet->getColumnDimension('C')->setWidth(22);
                $sheet->getColumnDimension('D')->setWidth(22);
                $sheet->getColumnDimension('E')->setWidth(56);
            },
        ];
    }
}
