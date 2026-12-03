<?php

namespace App\Exports\Analytics\Concerns;

use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

trait HasAnalyticsSheetStyling
{
    protected const CURRENCY_FORMAT = '#,##0';

    protected const PROFIT_LOSS_FORMAT = '#,##0;[Red]-#,##0;"0"';

    protected const INTEGER_FORMAT = '#,##0';

    protected const PERCENT_FORMAT = '0.0%';

    /**
     * Apply consistent banner, live SUBTOTAL totals row, AutoFilter, freeze panes,
     * zebra striping, and column formatting for tabular analytics sheets.
     *
     * Layout convention:
     * - Row 1: Report / Sheet Title
     * - Row 2: Active Filter Summary (Period, Cashier, Generated)
     * - Row 3: Live Filtered Totals (=SUBTOTAL)
     * - Row 4: Table Column Headers (AutoFilter enabled)
     * - Row 5+: Data rows
     *
     * @param  array<string, string>  $columnFormats  Map of column letter => format string
     * @param  array<int, float|int>  $customWidths  Optional explicit widths indexed by column letter
     */
    protected function styleFilteredTableSheet(
        Worksheet $sheet,
        string $lastCol,
        int $dataCount,
        array $columnFormats = [],
        array $customWidths = [],
        array $profitLossCols = [],
    ): void {
        $lastRow = $dataCount > 0 ? 4 + $dataCount : 4;

        // Title Banner (Row 1)
        $sheet->mergeCells("A1:{$lastCol}1");
        $sheet->getStyle("A1:{$lastCol}1")->applyFromArray([
            'font' => ['bold' => true, 'size' => 14, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0F172A']],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER, 'horizontal' => Alignment::HORIZONTAL_LEFT],
        ]);
        $sheet->getRowDimension(1)->setRowHeight(28);

        // Filter Meta Row (Row 2)
        $sheet->mergeCells("A2:{$lastCol}2");
        $sheet->getStyle("A2:{$lastCol}2")->applyFromArray([
            'font' => ['italic' => true, 'size' => 10, 'color' => ['rgb' => '334155']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F1F5F9']],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER, 'horizontal' => Alignment::HORIZONTAL_LEFT],
        ]);
        $sheet->getRowDimension(2)->setRowHeight(20);

        // Live Totals Row (Row 3)
        $sheet->getStyle("A3:{$lastCol}3")->applyFromArray([
            'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => '0F172A']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'DBEAFE']],
            'borders' => [
                'top' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => '93C5FD']],
                'bottom' => ['borderStyle' => Border::BORDER_MEDIUM, 'color' => ['rgb' => '3B82F6']],
            ],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
        ]);
        $sheet->getRowDimension(3)->setRowHeight(22);

        // Table Header Row (Row 4)
        $sheet->getStyle("A4:{$lastCol}4")->applyFromArray([
            'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0D9488']],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'wrapText' => true,
            ],
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => '0F766E']],
            ],
        ]);
        $sheet->getRowDimension(4)->setRowHeight(26);

        // Enable Excel AutoFilter on Header Row 4 & Freeze header + live totals row
        $sheet->setAutoFilter("A4:{$lastCol}{$lastRow}");
        $sheet->freezePane('A5');

        if ($dataCount > 0) {
            $sheet->getStyle("A5:{$lastCol}{$lastRow}")->applyFromArray([
                'borders' => [
                    'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E2E8F0']],
                ],
                'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
            ]);

            // Subtle zebra fill on even data rows
            for ($r = 5; $r <= $lastRow; $r++) {
                $sheet->getRowDimension($r)->setRowHeight(20);
                if ($r % 2 === 0) {
                    $sheet->getStyle("A{$r}:{$lastCol}{$r}")->getFill()
                        ->setFillType(Fill::FILL_SOLID)
                        ->getStartColor()->setRGB('F8FAFC');
                }
            }
        } else {
            $sheet->mergeCells("A5:{$lastCol}5");
            $sheet->setCellValue('A5', 'No records found for this filter selection.');
            $sheet->getStyle("A5:{$lastCol}5")->applyFromArray([
                'font' => ['italic' => true, 'color' => ['rgb' => '64748B']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
            ]);
            $sheet->getRowDimension(5)->setRowHeight(24);
        }

        // Number formatting for Row 3 (totals) and data rows
        foreach ($columnFormats as $col => $format) {
            $rangeEnd = max(5, $lastRow);
            $sheet->getStyle("{$col}3:{$col}{$rangeEnd}")
                ->getNumberFormat()
                ->setFormatCode($format);
            $sheet->getStyle("{$col}3:{$col}{$rangeEnd}")
                ->getAlignment()
                ->setHorizontal(Alignment::HORIZONTAL_RIGHT);
        }

        // Highlight Profit / Loss columns dynamically based on calculated values when non-formula or bold styling
        foreach ($profitLossCols as $col) {
            $sheet->getStyle("{$col}3:{$col}".max(5, $lastRow))
                ->getFont()
                ->setBold(true);
        }

        // Column widths
        foreach ($sheet->getColumnIterator() as $column) {
            $colLetter = $column->getColumnIndex();
            if (isset($customWidths[$colLetter])) {
                $sheet->getColumnDimension($colLetter)->setWidth($customWidths[$colLetter]);
            } else {
                $sheet->getColumnDimension($colLetter)->setAutoSize(true);
            }
        }
    }

    /**
     * Format the filter banner metadata string for Row 2.
     *
     * @param  array<string, mixed>  $meta
     */
    protected function buildFilterSummaryText(array $meta): string
    {
        $periodLabel = strtoupper(str_replace('_', ' ', (string) ($meta['period'] ?? 'this_month')));

        return sprintf(
            'Period: %s (%s to %s)   |   Staff Filter: %s   |   Generated: %s   |   Tip: Use filter arrows in Row 4 — Row 3 Totals update automatically!',
            $periodLabel,
            $meta['start_date'] ?? '',
            $meta['end_date'] ?? '',
            $meta['cashier_name'] ?? 'All Staff',
            $meta['generated_at'] ?? ''
        );
    }

    /**
     * Build a safe Excel SUBTOTAL(9, ...) sum formula when rows exist, or 0 when empty.
     */
    protected function subtotalSumFormula(string $col, int $dataCount): string|int
    {
        if ($dataCount <= 0) {
            return 0;
        }

        $lastRow = 4 + $dataCount;

        return "=SUBTOTAL(9,{$col}5:{$col}{$lastRow})";
    }

    /**
     * Build a safe Excel SUBTOTAL(3, ...) count formula when rows exist, or 0 when empty.
     */
    protected function subtotalCountFormula(string $col, int $dataCount): string|int
    {
        if ($dataCount <= 0) {
            return 0;
        }

        $lastRow = 4 + $dataCount;

        return "=SUBTOTAL(3,{$col}5:{$col}{$lastRow})";
    }
}
