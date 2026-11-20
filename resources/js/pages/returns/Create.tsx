import AppLayout from '@/layouts/app-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertTriangle, ArrowLeft, RotateCcw, ShieldCheck } from 'lucide-react';
import { route } from 'ziggy-js';

interface SaleItem {
    id: number;
    medicine_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    returned_qty: number;
    returnable_qty: number;
    can_restock: boolean;
}

interface Sale {
    id: number;
    invoice_no: string;
    total: number;
    refunded_total: number;
    sale_by: string;
    created_at: string;
    items: SaleItem[];
}

type RefundMethod = 'cash' | 'card' | 'transfer' | 'other';

interface ReturnForm {
    items: {
        sale_item_id: number;
        quantity: number;
        restock: boolean;
    }[];
    refund_method: RefundMethod;
    reason: string;
    notes: string;
}

const formatMoney = (amount: number) =>
    `${new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount)} MMK`;

export default function Create({ sale }: { sale: Sale }) {
    const { data, setData, post, processing, errors } = useForm<ReturnForm>({
        items: sale.items.map((item) => ({
            sale_item_id: item.id,
            quantity: 0,
            restock: true,
        })),
        refund_method: 'cash',
        reason: '',
        notes: '',
    });

    const updateLine = (
        index: number,
        patch: Partial<ReturnForm['items'][number]>,
    ) => {
        setData(
            'items',
            data.items.map((line, i) =>
                i === index ? { ...line, ...patch } : line,
            ),
        );
    };

    const setQuantity = (index: number, raw: string, max: number) => {
        const parsed = Number.parseInt(raw, 10);
        const quantity = Number.isNaN(parsed)
            ? 0
            : Math.min(Math.max(parsed, 0), max);

        updateLine(index, { quantity });
    };

    const refundTotal = sale.items.reduce((sum, item, index) => {
        const quantity = data.items[index]?.quantity ?? 0;

        return sum + quantity * item.unit_price;
    }, 0);

    const remainingRefundable = Math.max(sale.total - (sale.refunded_total || 0), 0);
    const fullyReturned = sale.items.every((item) => item.returnable_qty === 0);
    const firstError = Object.values(errors)[0] as string | undefined;

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        post(route('returns.store', sale.id), { preserveScroll: true });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Returns', href: '/returns' },
                { title: `Return Invoice #${sale.invoice_no}` },
            ]}
        >
            <Head title={`Return items - ${sale.invoice_no}`} />

            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                            <RotateCcw className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                                Return Items &amp; Refund
                            </h1>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Invoice <span className="font-mono font-semibold text-foreground">{sale.invoice_no}</span> · Sold by <span className="text-foreground font-medium">{sale.sale_by}</span> · {sale.created_at}
                            </p>
                        </div>
                    </div>

                    <Button variant="outline" asChild className="rounded-xl text-xs cursor-pointer self-start sm:self-auto">
                        <Link href={route('returns.index')}>
                            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                            All Returns
                        </Link>
                    </Button>
                </div>

                {/* Metrics */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Original Total
                        </p>
                        <p className="mt-1 text-lg font-bold font-mono text-foreground">
                            {formatMoney(sale.total)}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Already Refunded
                        </p>
                        <p className="mt-1 text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
                            {formatMoney(sale.refunded_total || 0)}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Still Refundable
                        </p>
                        <p className="mt-1 text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {formatMoney(remainingRefundable)}
                        </p>
                    </div>
                </div>

                {firstError && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive">
                        <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                        <span>{firstError}</span>
                    </div>
                )}

                {fullyReturned && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-400">
                        Every item line on this invoice has already been fully refunded.
                    </div>
                )}

                <form onSubmit={submit} className="space-y-6">
                    {/* Items Table */}
                    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                        <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-3">
                            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Invoice Items to Return</h2>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={fullyReturned}
                                onClick={() =>
                                    setData(
                                        'items',
                                        sale.items.map((item, index) => ({
                                            ...data.items[index],
                                            quantity: item.returnable_qty,
                                        })),
                                    )
                                }
                                className="h-7 text-xs rounded-lg cursor-pointer"
                            >
                                Return All Available
                            </Button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                                    <tr>
                                        <th className="px-4 py-3">Medicine</th>
                                        <th className="px-4 py-3 text-right">Sold</th>
                                        <th className="px-4 py-3 text-right">Returned</th>
                                        <th className="px-4 py-3 text-right">Returnable</th>
                                        <th className="px-4 py-3 text-center">Return Qty</th>
                                        <th className="px-4 py-3 text-center">Restock</th>
                                        <th className="px-4 py-3 text-right">Line Refund</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {sale.items.map((item, index) => {
                                        const line = data.items[index];
                                        const disabled = item.returnable_qty === 0;

                                        return (
                                            <tr
                                                key={item.id}
                                                className="hover:bg-muted/30 transition-colors"
                                            >
                                                <td className="px-4 py-3 font-semibold text-xs text-foreground">
                                                    {item.medicine_name}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-xs text-foreground">
                                                    {item.quantity}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-xs text-amber-600 dark:text-amber-400">
                                                    {item.returned_qty || 0}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-xs font-bold text-foreground">
                                                    {item.returnable_qty}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        max={item.returnable_qty}
                                                        value={line.quantity || ''}
                                                        disabled={disabled}
                                                        onChange={(event) =>
                                                            setQuantity(
                                                                index,
                                                                event.target.value,
                                                                item.returnable_qty,
                                                            )
                                                        }
                                                        className="w-20 mx-auto h-8 text-center font-mono text-xs rounded-lg"
                                                    />
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <Checkbox
                                                            checked={
                                                                line.restock &&
                                                                item.can_restock
                                                            }
                                                            disabled={
                                                                disabled ||
                                                                !item.can_restock
                                                            }
                                                            onCheckedChange={(checked) =>
                                                                updateLine(index, {
                                                                    restock: Boolean(checked),
                                                                })
                                                            }
                                                        />
                                                        {!item.can_restock && (
                                                            <span className="text-[10px] text-muted-foreground italic">
                                                                No batch
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-xs font-bold text-foreground">
                                                    {formatMoney(
                                                        line.quantity * item.unit_price,
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Bottom Details Grid */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Refund Details */}
                        <div className="space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                            <h2 className="text-sm font-bold text-foreground border-b border-border/60 pb-2">
                                Return Authorization
                            </h2>

                            <div className="space-y-1.5">
                                <Label htmlFor="refund_method" className="text-xs font-semibold">
                                    Refund Method
                                </Label>
                                <select
                                    id="refund_method"
                                    value={data.refund_method}
                                    onChange={(event) =>
                                        setData(
                                            'refund_method',
                                            event.target.value as RefundMethod,
                                        )
                                    }
                                    className="flex h-9 w-full rounded-xl border border-border bg-background px-3 py-1 text-xs shadow-2xs text-foreground focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary outline-none"
                                >
                                    <option value="cash" className="bg-popover text-popover-foreground">Cash Refund</option>
                                    <option value="card" className="bg-popover text-popover-foreground">Card Reverse</option>
                                    <option value="transfer" className="bg-popover text-popover-foreground">Bank Transfer / KPay</option>
                                    <option value="other" className="bg-popover text-popover-foreground">Other</option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="reason" className="text-xs font-semibold">
                                    Reason for Return
                                </Label>
                                <Input
                                    id="reason"
                                    value={data.reason}
                                    onChange={(event) =>
                                        setData('reason', event.target.value)
                                    }
                                    placeholder="e.g. Incorrect dosage, customer change of mind, doctor adjustment"
                                    className="h-9 rounded-xl text-xs"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="notes" className="text-xs font-semibold">
                                    Internal Audit Notes
                                </Label>
                                <Textarea
                                    id="notes"
                                    value={data.notes}
                                    onChange={(event) =>
                                        setData('notes', event.target.value)
                                    }
                                    placeholder="Optional internal notes for supervisor records"
                                    rows={3}
                                    className="rounded-xl text-xs"
                                />
                            </div>
                        </div>

                        {/* Refund Summary & Submit */}
                        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                            <div className="space-y-3">
                                <h2 className="text-sm font-bold text-foreground border-b border-border/60 pb-2">
                                    Refund Summary
                                </h2>

                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Selected Items Count:</span>
                                    <span className="font-mono font-semibold text-foreground">
                                        {data.items.reduce(
                                            (sum, line) => sum + (line.quantity || 0),
                                            0,
                                        )}{' '}
                                        units
                                    </span>
                                </div>

                                <div className="flex items-center justify-between border-t border-border/60 pt-3">
                                    <span className="text-sm font-bold text-foreground">
                                        Total Refund Amount:
                                    </span>
                                    <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                                        {formatMoney(refundTotal)}
                                    </span>
                                </div>

                                <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                                    Refunds strictly match original invoice price. Restocked items are returned directly to their original FEFO inventory batches.
                                </p>
                            </div>

                            <Button
                                type="submit"
                                disabled={
                                    processing ||
                                    refundTotal <= 0 ||
                                    fullyReturned
                                }
                                className="w-full rounded-xl text-xs font-bold gap-2 cursor-pointer h-10"
                            >
                                <RotateCcw className="size-4" />
                                {processing ? 'Processing Return...' : 'Process Refund & Restock'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
