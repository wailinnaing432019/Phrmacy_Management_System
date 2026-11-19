import { Head } from '@inertiajs/react';
import { ArrowLeft, Printer, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

type Props = {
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

export default function ZReport({ shift, site }: Props) {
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
            <Head title={`Z-Report #${shift.shift_number}`} />

            {/* Embedded Print Stylesheet strictly for 80mm roll paper */}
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

            {/* Top Action Bar (Excluded during print) */}
            <div className="no-print w-full max-w-sm mb-4 flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={() => window.close()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 shadow-xs cursor-pointer"
                >
                    <X className="size-3.5" />
                    Close
                </button>
                <button
                    type="button"
                    onClick={printNow}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 shadow-sm shadow-primary/20 cursor-pointer"
                >
                    <Printer className="size-3.5" />
                    Print 80mm Z-Report
                </button>
            </div>

            {/* Thermal Slip Body */}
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
        </div>
    );
}
