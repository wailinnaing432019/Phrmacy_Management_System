import { Head } from '@inertiajs/react';
import { Printer, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Props = {
    is_admin?: boolean;
    shift: {
        id: number;
        uuid?: string;
        shift_number: string;
        status: 'open' | 'closed';
        opened_at: string;
        closed_at: string;
        cashier_name: string;
        cashier_email: string | null;
        starting_cash: number;
        expected_cash: number;
        actual_cash: number;
        difference: number;
        opening_notes: string | null;
        closing_notes: string | null;
        metrics: {
            total_sales: number;
            transaction_count: number;
            cash_sales: number;
            digital_sales: number;
            cash_in: number;
            cash_out: number;
            starting_cash: number;
            expected_cash: number;
            payments_breakdown: Array<{
                name: string;
                code: string;
                amount: number;
                count: number;
            }>;
        };
        movements: Array<{
            type: 'cash_in' | 'cash_out';
            amount: number;
            reason: string;
            created_at: string;
        }>;
    };
    site: {
        name: string;
        address: string;
        phone: string;
        email: string;
    };
};

export default function ZReport({ is_admin = false, shift, site }: Props) {
    const [paperSize, setPaperSize] = useState<'a4' | '80mm'>(is_admin ? 'a4' : '80mm');
    const hasAutoPrinted = useRef(false);

    useEffect(() => {
        if (!hasAutoPrinted.current) {
            hasAutoPrinted.current = true;
            const timer = setTimeout(() => {
                window.print();
            }, 350);
            return () => clearTimeout(timer);
        }
    }, []);

    const printNow = () => {
        window.print();
    };

    const isBalanced = shift.difference === 0;
    const isOver = shift.difference > 0;
    const isShort = shift.difference < 0;

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-900 py-8 px-4 flex flex-col items-center">
            <Head title={`${paperSize === 'a4' ? 'Shift Audit Report' : 'Z-Report'} #${shift.shift_number}`} />

            {/* Embedded Print Stylesheet dynamically switching between A4 and 80mm thermal */}
            {paperSize === 'a4' ? (
                <style>{`
                    @media print {
                        @page {
                            size: A4 portrait;
                            margin: 12mm !important;
                        }
                        html, body {
                            width: 100% !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background: #ffffff !important;
                            color: #111827 !important;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }
                        .no-print {
                            display: none !important;
                        }
                        .a4-shift-report {
                            width: 100% !important;
                            max-width: 100% !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            box-shadow: none !important;
                            border: none !important;
                            border-radius: 0 !important;
                            background: #ffffff !important;
                        }
                    }
                `}</style>
            ) : (
                <style>{`
                    @media print {
                        @page {
                            size: 80mm auto;
                            margin: 0mm !important;
                        }
                        html, body {
                            width: 80mm !important;
                            max-width: 80mm !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background: #ffffff !important;
                            color: #000000 !important;
                            font-family: 'Courier New', Courier, monospace, ui-monospace !important;
                            font-size: 11px !important;
                            line-height: 1.25 !important;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }
                        .no-print {
                            display: none !important;
                        }
                        .pos-thermal-receipt {
                            width: 76mm !important;
                            max-width: 76mm !important;
                            margin: 0 auto !important;
                            padding: 4mm 2mm 8mm 2mm !important;
                            box-shadow: none !important;
                            border: none !important;
                            border-radius: 0 !important;
                            background: #ffffff !important;
                        }
                    }
                `}</style>
            )}

            {/* Top Action Bar (Excluded during print) */}
            <div
                className={`no-print w-full mb-4 flex flex-wrap items-center justify-between gap-2 ${
                    paperSize === 'a4' ? 'max-w-[210mm]' : 'max-w-sm'
                }`}
            >
                <button
                    type="button"
                    onClick={() => window.close()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 shadow-xs cursor-pointer"
                >
                    <X className="size-3.5" />
                    Close
                </button>

                <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-xs">
                        <button
                            type="button"
                            onClick={() => setPaperSize('a4')}
                            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                                paperSize === 'a4'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                            }`}
                        >
                            A4 Report
                        </button>
                        <button
                            type="button"
                            onClick={() => setPaperSize('80mm')}
                            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                                paperSize === '80mm'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                            }`}
                        >
                            80mm Thermal
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={printNow}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 shadow-sm shadow-primary/20 cursor-pointer"
                    >
                        <Printer className="size-3.5" />
                        {paperSize === 'a4' ? 'Print A4 Report' : 'Print 80mm Z-Report'}
                    </button>
                </div>
            </div>

            {paperSize === 'a4' ? (
                /* A4 Shift Reconciliation & Cashier Audit Report */
                <div className="a4-shift-report w-full max-w-[210mm] bg-white text-slate-900 p-8 sm:p-10 rounded-2xl shadow-lg border border-slate-200 space-y-6 text-sm">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-slate-900 pb-4">
                        <div>
                            <h1 className="text-2xl font-black tracking-tight text-slate-900">{site.name}</h1>
                            <p className="text-xs text-slate-600 mt-0.5">{site.address}</p>
                            <p className="text-xs text-slate-600">
                                Tel: {site.phone} &bull; Email: {site.email}
                            </p>
                        </div>
                        <div className="sm:text-right">
                            <div className="text-xs font-bold uppercase tracking-widest text-purple-700">
                                Cashier Shift Z-Report (A4)
                            </div>
                            <div className="text-lg font-mono font-black text-slate-900 mt-0.5">
                                {shift.shift_number}
                            </div>
                            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-slate-100 text-slate-800 border border-slate-300">
                                Status: {shift.status}
                            </span>
                        </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs">
                        <div>
                            <span className="text-slate-500 uppercase font-semibold text-[10px] block">Cashier Name</span>
                            <span className="font-bold text-slate-900">{shift.cashier_name}</span>
                            {shift.cashier_email && (
                                <span className="text-[11px] text-slate-500 block">{shift.cashier_email}</span>
                            )}
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase font-semibold text-[10px] block">Opened At</span>
                            <span className="font-mono font-semibold text-slate-900">{shift.opened_at}</span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase font-semibold text-[10px] block">Closed At</span>
                            <span className="font-mono font-semibold text-slate-900">{shift.closed_at}</span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase font-semibold text-[10px] block">Total Transactions</span>
                            <span className="font-mono font-bold text-slate-900">{shift.metrics.transaction_count} bills</span>
                        </div>
                    </div>

                    {/* 4 KPI Summary Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-xl border border-slate-200 p-3.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                Opening Float
                            </span>
                            <div className="text-lg font-black font-mono text-slate-900 mt-1">
                                {shift.starting_cash.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-3.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                Total Shift Revenue
                            </span>
                            <div className="text-lg font-black font-mono text-purple-700 mt-1">
                                {shift.metrics.total_sales.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-3.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                Expected Cash
                            </span>
                            <div className="text-lg font-black font-mono text-slate-900 mt-1">
                                {shift.expected_cash.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-3.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                Discrepancy
                            </span>
                            <div
                                className={`text-lg font-black font-mono mt-1 ${
                                    isBalanced ? 'text-emerald-700' : isOver ? 'text-amber-600' : 'text-rose-700'
                                }`}
                            >
                                {isBalanced && '0 MMK'}
                                {isOver && `+${shift.difference.toLocaleString()} MMK`}
                                {isShort && `${shift.difference.toLocaleString()} MMK`}
                            </div>
                            <span className="text-[10px] font-semibold text-slate-500">
                                {isBalanced ? 'Balanced' : isOver ? 'Cash Over' : 'Cash Short'}
                            </span>
                        </div>
                    </div>

                    {/* Two-Column Tables: Drawer Cash Reconciliation & Payment Channels */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="rounded-xl border border-slate-200 overflow-hidden">
                            <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">
                                Drawer Cash Reconciliation
                            </div>
                            <table className="w-full text-xs">
                                <tbody className="divide-y divide-slate-200">
                                    <tr>
                                        <td className="px-4 py-2.5 text-slate-600">Opening Cash Float</td>
                                        <td className="px-4 py-2.5 text-right font-mono font-semibold">
                                            {shift.starting_cash.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-4 py-2.5 text-slate-600">(+) Cash Sales Collected</td>
                                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-700">
                                            +{shift.metrics.cash_sales.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-4 py-2.5 text-slate-600">(+) Drawer Cash In</td>
                                        <td className="px-4 py-2.5 text-right font-mono font-semibold">
                                            +{shift.metrics.cash_in.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-4 py-2.5 text-slate-600">(-) Drawer Cash Out</td>
                                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-amber-700">
                                            -{shift.metrics.cash_out.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                    <tr className="bg-slate-50 font-bold">
                                        <td className="px-4 py-2.5 text-slate-900">Expected Cash in Drawer</td>
                                        <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                                            {shift.expected_cash.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                    <tr className="bg-slate-50 font-bold">
                                        <td className="px-4 py-2.5 text-slate-900">Actual Counted Physical Cash</td>
                                        <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                                            {shift.actual_cash.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                    <tr className="font-black">
                                        <td className="px-4 py-2.5 text-slate-900">Variance / Discrepancy</td>
                                        <td
                                            className={`px-4 py-2.5 text-right font-mono ${
                                                isBalanced ? 'text-emerald-700' : isOver ? 'text-amber-600' : 'text-rose-700'
                                            }`}
                                        >
                                            {isBalanced && '0 MMK (BALANCED)'}
                                            {isOver && `+${shift.difference.toLocaleString()} MMK (OVER)`}
                                            {isShort && `${shift.difference.toLocaleString()} MMK (SHORT)`}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                            <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">
                                Revenue by Payment Channel
                            </div>
                            <table className="w-full text-xs flex-1">
                                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-2 text-left">Payment Method</th>
                                        <th className="px-4 py-2 text-center">Bills</th>
                                        <th className="px-4 py-2 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {shift.metrics.payments_breakdown.length === 0 ? (
                                        <tr>
                                            <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                                                No sales recorded in this shift.
                                            </td>
                                        </tr>
                                    ) : (
                                        shift.metrics.payments_breakdown.map((pm, i) => (
                                            <tr key={i}>
                                                <td className="px-4 py-2.5 font-semibold text-slate-800">{pm.name}</td>
                                                <td className="px-4 py-2.5 text-center font-mono text-slate-600">{pm.count}</td>
                                                <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                                                    {pm.amount.toLocaleString()} MMK
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                                <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-black">
                                    <tr>
                                        <td className="px-4 py-2.5 text-slate-900">TOTAL REVENUE</td>
                                        <td className="px-4 py-2.5 text-center font-mono">{shift.metrics.transaction_count}</td>
                                        <td className="px-4 py-2.5 text-right font-mono text-purple-700">
                                            {shift.metrics.total_sales.toLocaleString()} MMK
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    {/* Cash Movements Table (if any) */}
                    {shift.movements.length > 0 && (
                        <div className="rounded-xl border border-slate-200 overflow-hidden">
                            <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">
                                Drawer Cash In / Cash Out Log
                            </div>
                            <table className="w-full text-xs">
                                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-2 text-left">Time</th>
                                        <th className="px-4 py-2 text-left">Type</th>
                                        <th className="px-4 py-2 text-left">Reason</th>
                                        <th className="px-4 py-2 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {shift.movements.map((m, idx) => (
                                        <tr key={idx}>
                                            <td className="px-4 py-2 font-mono text-slate-600">{m.created_at}</td>
                                            <td className="px-4 py-2 font-bold">
                                                {m.type === 'cash_in' ? (
                                                    <span className="text-emerald-700">Cash In</span>
                                                ) : (
                                                    <span className="text-amber-700">Cash Out</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2 text-slate-700">{m.reason}</td>
                                            <td className="px-4 py-2 text-right font-mono font-bold">
                                                {m.type === 'cash_in' ? '+' : '-'}
                                                {m.amount.toLocaleString()} MMK
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Notes */}
                    {(shift.opening_notes || shift.closing_notes) && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                            {shift.opening_notes && (
                                <div>
                                    <span className="font-bold text-slate-800">Opening Note:</span>{' '}
                                    <span className="text-slate-600">{shift.opening_notes}</span>
                                </div>
                            )}
                            {shift.closing_notes && (
                                <div>
                                    <span className="font-bold text-slate-800">Closing Note:</span>{' '}
                                    <span className="text-slate-600">{shift.closing_notes}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Signatures & Footer */}
                    <div className="pt-8 grid grid-cols-2 gap-12 text-xs">
                        <div>
                            <div className="border-b border-slate-400 h-10" />
                            <p className="mt-1.5 font-semibold text-slate-700">Cashier Signature ({shift.cashier_name})</p>
                        </div>
                        <div>
                            <div className="border-b border-slate-400 h-10" />
                            <p className="mt-1.5 font-semibold text-slate-700">Manager / Admin Verification</p>
                        </div>
                    </div>

                    <div className="border-t border-slate-200 pt-3 flex justify-between text-[11px] text-slate-500">
                        <span>Generated by {site.name}</span>
                        <span>Printed: {new Date().toLocaleString()}</span>
                    </div>
                </div>
            ) : (
                /* Thermal 80mm Slip Body */
                <div className="pos-thermal-receipt w-[320px] bg-white text-black p-4 rounded-xl shadow-lg border border-slate-200 font-mono text-xs leading-tight">
                    {/* Pharmacy Header */}
                    <div className="text-center pb-2">
                        <h1 className="text-base font-black tracking-wider uppercase">{site.name}</h1>
                        <p className="text-[10px] text-gray-600 mt-0.5">{site.address}</p>
                        <p className="text-[10px] text-gray-600">Tel: {site.phone}</p>
                    </div>

                    <div className="border-t-2 border-dashed border-black my-2" />

                    {/* Z-Report Title Banner */}
                    <div className="text-center py-1">
                        <div className="text-sm font-black tracking-widest uppercase">*** Z-REPORT ***</div>
                        <div className="text-[11px] font-bold">DAILY SHIFT CLOSING SLIP</div>
                        <div className="text-[10px] mt-0.5">
                            Status: <strong>{shift.status.toUpperCase()}</strong>
                        </div>
                    </div>

                    <div className="border-t border-dashed border-black my-2" />

                    {/* Shift Info */}
                    <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                            <span>SHIFT NO:</span>
                            <span className="font-bold">{shift.shift_number}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>CASHIER:</span>
                            <span className="font-bold">{shift.cashier_name}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>OPENED:</span>
                            <span>{shift.opened_at}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>CLOSED:</span>
                            <span>{shift.closed_at}</span>
                        </div>
                    </div>

                    <div className="border-t-2 border-dashed border-black my-2" />

                    {/* DRAWER CASH RECONCILIATION */}
                    <div className="text-xs font-black uppercase tracking-wider mb-1">
                        [ DRAWER RECONCILIATION ]
                    </div>
                    <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                            <span>Opening Float:</span>
                            <span>{shift.starting_cash.toLocaleString()} MMK</span>
                        </div>
                        <div className="flex justify-between font-bold">
                            <span>(+) Cash Sales:</span>
                            <span>+{shift.metrics.cash_sales.toLocaleString()} MMK</span>
                        </div>

                        {shift.metrics.cash_in > 0 && (
                            <div className="flex justify-between text-gray-700">
                                <span>(+) Cash In:</span>
                                <span>+{shift.metrics.cash_in.toLocaleString()} MMK</span>
                            </div>
                        )}

                        {shift.metrics.cash_out > 0 && (
                            <div className="flex justify-between text-gray-700">
                                <span>(-) Cash Out:</span>
                                <span>-{shift.metrics.cash_out.toLocaleString()} MMK</span>
                            </div>
                        )}

                        <div className="border-t border-dotted border-black my-1" />

                        <div className="flex justify-between font-bold text-xs">
                            <span>EXPECTED CASH:</span>
                            <span>{shift.expected_cash.toLocaleString()} MMK</span>
                        </div>
                        <div className="flex justify-between font-bold text-xs">
                            <span>COUNTED CASH:</span>
                            <span>{shift.actual_cash.toLocaleString()} MMK</span>
                        </div>

                        <div className="border-t border-dashed border-black my-1" />

                        {/* Discrepancy Highlight */}
                        <div className="flex justify-between text-xs font-black py-0.5">
                            <span>DISCREPANCY:</span>
                            <span>
                                {isBalanced && '0 MMK (BALANCED)'}
                                {isOver && `+${shift.difference.toLocaleString()} MMK (OVER)`}
                                {isShort && `${shift.difference.toLocaleString()} MMK (SHORT)`}
                            </span>
                        </div>
                    </div>

                    <div className="border-t-2 border-dashed border-black my-2" />

                    {/* SALES & PAYMENT BREAKDOWN */}
                    <div className="text-xs font-black uppercase tracking-wider mb-1">
                        [ REVENUE BREAKDOWN ]
                    </div>
                    <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                            <span>Total Bills:</span>
                            <span className="font-bold">{shift.metrics.transaction_count} Transactions</span>
                        </div>

                        <div className="border-t border-dotted border-black my-1" />

                        {shift.metrics.payments_breakdown.map((pm, i) => (
                            <div key={i} className="flex justify-between">
                                <span>{pm.name} ({pm.count}):</span>
                                <span className="font-bold">{pm.amount.toLocaleString()} MMK</span>
                            </div>
                        ))}

                        <div className="border-t border-dashed border-black my-1" />

                        <div className="flex justify-between font-black text-xs py-0.5">
                            <span>TOTAL REVENUE:</span>
                            <span>{shift.metrics.total_sales.toLocaleString()} MMK</span>
                        </div>
                    </div>

                    {/* Notes if present */}
                    {(shift.opening_notes || shift.closing_notes) && (
                        <>
                            <div className="border-t border-dashed border-black my-2" />
                            <div className="text-[10px] space-y-0.5 text-gray-700">
                                {shift.opening_notes && <div>* Open Note: {shift.opening_notes}</div>}
                                {shift.closing_notes && <div>* Close Note: {shift.closing_notes}</div>}
                            </div>
                        </>
                    )}

                    <div className="border-t-2 border-dashed border-black my-3" />

                    {/* Signatures */}
                    <div className="pt-2 pb-1 space-y-6 text-[10px]">
                        <div className="flex justify-between items-end">
                            <span className="text-gray-600">Cashier Signature:</span>
                            <span className="border-b border-black w-32 inline-block"></span>
                        </div>
                        <div className="flex justify-between items-end">
                            <span className="text-gray-600">Manager Signature:</span>
                            <span className="border-b border-black w-32 inline-block"></span>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="text-center pt-3 text-[9px] text-gray-500">
                        <div>Printed: {new Date().toLocaleString()}</div>
                        <div className="font-bold tracking-widest mt-0.5">--- END OF Z-REPORT ---</div>
                    </div>
                </div>
            )}
        </div>
    );
}
