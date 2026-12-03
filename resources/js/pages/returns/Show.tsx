import AppLayout from '@/layouts/app-layout';
import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle2, Printer, XCircle } from 'lucide-react';
import { route } from 'ziggy-js';

interface ReturnItem {
    id: number;
    medicine_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    restocked: boolean;
}

interface SaleReturn {
    id: number;
    return_no: string;
    total: number;
    refund_method: string;
    reason: string | null;
    notes: string | null;
    created_at: string;
    processed_by: string;
    sale: {
        id: number;
        invoice_no: string;
        total: number;
        refunded_total: number;
    };
    items: ReturnItem[];
}

const formatMoney = (amount: number) =>
    `${new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount)} MMK`;

export default function Show({ saleReturn }: { saleReturn: SaleReturn }) {
    const { auth } = usePage<{
        auth: { user: { role: string } };
    }>().props;

    const saleUrl =
        auth.user.role === 'cashier'
            ? route('cashier.sale.show', saleReturn.sale.id)
            : route('sales.show', saleReturn.sale.id);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Returns', href: '/returns' },
                { title: saleReturn.return_no, href: '#' },
            ]}
        >
            <Head title={`Return ${saleReturn.return_no}`} />

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 py-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">
                            Credit Note / Return Receipt
                        </h1>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {saleReturn.return_no} · {saleReturn.created_at}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild className="rounded-xl text-xs cursor-pointer">
                            <Link href={saleUrl}>
                                <ArrowLeft className="mr-2 h-3.5 w-3.5" />
                                Back to sale
                            </Link>
                        </Button>
                        <Button
                            onClick={() =>
                                window.open(
                                    route('returns.pdf', saleReturn.id),
                                    '_blank',
                                )
                            }
                            className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                        >
                            <Printer className="h-3.5 w-3.5" />
                            Print credit note
                        </Button>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                    <div className="grid gap-4 border-b border-border/60 bg-muted/40 p-4 sm:grid-cols-4">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Original invoice
                            </p>
                            <p className="font-mono font-bold text-foreground">
                                {saleReturn.sale.invoice_no}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Processed by
                            </p>
                            <p className="font-semibold text-foreground">
                                {saleReturn.processed_by}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Refund method
                            </p>
                            <p className="font-semibold capitalize text-foreground">
                                {saleReturn.refund_method}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Refunded now
                            </p>
                            <p className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">
                                {formatMoney(saleReturn.total)}
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                                <tr>
                                    <th className="px-4 py-3">Medicine</th>
                                    <th className="px-4 py-3 text-right">
                                        Qty
                                    </th>
                                    <th className="px-4 py-3 text-right">
                                        Unit price
                                    </th>
                                    <th className="px-4 py-3 text-right">
                                        Refund
                                    </th>
                                    <th className="px-4 py-3">Restocked</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {saleReturn.items.map((item) => (
                                    <tr key={item.id} className="hover:bg-muted/40 transition-colors">
                                        <td className="px-4 py-3 font-semibold text-foreground">
                                            {item.medicine_name}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-foreground">
                                            {item.quantity}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                                            {formatMoney(item.unit_price)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                                            {formatMoney(item.subtotal)}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.restocked ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Yes
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                                    <XCircle className="h-4 w-4" />
                                                    No
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-col items-end gap-1 border-t border-border/60 p-4 text-sm bg-muted/20">
                        {(() => {
                            const itemsValue = saleReturn.items.reduce(
                                (sum, item) => sum + item.subtotal,
                                0,
                            );
                            const adjustment = itemsValue - saleReturn.total;
                            return (
                                <>
                                    <div className="flex w-full max-w-xs justify-between">
                                        <span className="text-muted-foreground">
                                            Original sale total
                                        </span>
                                        <span className="font-mono">
                                            {formatMoney(saleReturn.sale.total)}
                                        </span>
                                    </div>
                                    <div className="flex w-full max-w-xs justify-between">
                                        <span className="text-muted-foreground">
                                            Total refunded on this sale
                                        </span>
                                        <span className="font-mono text-muted-foreground">
                                            {formatMoney(saleReturn.sale.refunded_total)}
                                        </span>
                                    </div>
                                    {Math.abs(adjustment) > 0.01 && (
                                        <>
                                            <div className="flex w-full max-w-xs justify-between">
                                                <span className="text-muted-foreground">
                                                    Returned items value
                                                </span>
                                                <span className="font-mono">
                                                    {formatMoney(itemsValue)}
                                                </span>
                                            </div>
                                            <div className="flex w-full max-w-xs justify-between text-amber-600 dark:text-amber-400">
                                                <span>Refund adjustment</span>
                                                <span className="font-mono">
                                                    {adjustment > 0 ? '-' : '+'}
                                                    {formatMoney(Math.abs(adjustment))}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                    <div className="flex w-full max-w-xs justify-between border-t border-border/60 pt-2 text-base font-bold">
                                        <span className="text-foreground">This return</span>
                                        <span className="font-mono text-emerald-600 dark:text-emerald-400">
                                            {formatMoney(saleReturn.total)}
                                        </span>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>

                {(saleReturn.reason || saleReturn.notes) && (
                    <div className="space-y-2 rounded-2xl border border-border/80 bg-card p-4 text-sm shadow-xs text-foreground">
                        {saleReturn.reason && (
                            <p>
                                <span className="font-bold">Reason:</span>{' '}
                                <span className="text-muted-foreground">{saleReturn.reason}</span>
                            </p>
                        )}
                        {saleReturn.notes && (
                            <p>
                                <span className="font-bold">Notes:</span>{' '}
                                <span className="text-muted-foreground">{saleReturn.notes}</span>
                            </p>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
