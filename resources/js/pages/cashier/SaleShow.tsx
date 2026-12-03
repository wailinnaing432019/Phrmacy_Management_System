import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, CheckCircle2, FileText, Printer, RotateCcw } from 'lucide-react';
import { route } from 'ziggy-js';

interface SaleItem {
    id: number;
    medicine_name: string;
    batch_no?: string | null;
    exp_date?: string | null;
    quantity: number;
    returned_qty: number;
    unit_price: number;
    subtotal: number;
}

interface Sale {
    id: number;
    invoice_no: string;
    total: number;
    refunded_total: number;
    created_at: string;
    sale_by: string;
    items: SaleItem[];
}

const formatMoney = (amount: number) =>
    `${new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount)} MMK`;

export default function SaleShow({ sale }: { sale: Sale }) {
    const canReturn = sale.items.some(
        (item) => item.quantity > item.returned_qty,
    );

    const netTotal = sale.total - (sale.refunded_total || 0);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Sales', href: '/cashier/sale' },
                { title: `Invoice #${sale.invoice_no}`, href: '#' },
            ]}
        >
            <Head title={`Sale #${sale.invoice_no}`} />

            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                            <FileText className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                                    Invoice {sale.invoice_no}
                                </h1>
                                {sale.refunded_total > 0 && (
                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50">
                                        Partial Refund
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Processed on <span className="text-foreground font-medium">{sale.created_at}</span> · Sold by <span className="text-foreground font-medium">{sale.sale_by}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" asChild className="rounded-xl text-xs cursor-pointer">
                            <Link href={route('cashier.sale')}>
                                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                Back to sales
                            </Link>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => window.open(`/invoice/${sale.id}`, '_blank')}
                            className="rounded-xl text-xs gap-1.5 cursor-pointer"
                        >
                            <Printer className="h-3.5 w-3.5" />
                            Print Receipt
                        </Button>

                        {canReturn && (
                            <Button asChild className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer">
                                <Link href={route('returns.create', sale.id)}>
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Return Items
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Financial Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                            Gross Total
                        </span>
                        <p className="mt-1 text-xl font-bold font-mono text-foreground">
                            {formatMoney(sale.total)}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                            Refunded Total
                        </span>
                        <p className="mt-1 text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
                            {formatMoney(sale.refunded_total || 0)}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                            Net Collected
                        </span>
                        <p className="mt-1 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {formatMoney(netTotal)}
                        </p>
                    </div>
                </div>

                {/* Items Table */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                    <div className="border-b border-border/60 px-5 py-3.5 bg-muted/30 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-foreground">Purchased Items</h2>
                        <span className="text-xs font-semibold text-muted-foreground">
                            {sale.items.length} line items
                        </span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-[11px] uppercase font-bold tracking-wider text-muted-foreground border-b border-border/60">
                                <tr>
                                    <th className="px-4 py-3">Medicine</th>
                                    <th className="px-4 py-3 text-right">Sold Qty</th>
                                    <th className="px-4 py-3 text-right">Returned</th>
                                    <th className="px-4 py-3 text-right">Unit Price</th>
                                    <th className="px-4 py-3 text-right">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sale.items.map((item) => (
                                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-foreground text-xs">{item.medicine_name}</div>
                                            {(item.batch_no || item.exp_date) && (
                                                <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                                                    {item.batch_no && <span className="mr-2">Batch: {item.batch_no}</span>}
                                                    {item.exp_date && <span>Exp: {item.exp_date}</span>}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-xs text-foreground">
                                            {item.quantity}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-xs text-amber-600 dark:text-amber-400">
                                            {item.returned_qty || 0}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                                            {formatMoney(item.unit_price)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-xs font-bold text-foreground">
                                            {formatMoney(item.subtotal)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
