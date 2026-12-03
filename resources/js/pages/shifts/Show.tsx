import AppLayout from '@/layouts/app-layout';
import CashierMenu from '@/layouts/cashier-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowDownLeft,
    ArrowLeft,
    ArrowUpRight,
    Check,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    FileText,
    LoaderCircle,
    LogOut,
    Printer,
    Receipt,
    Wallet,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

type ShiftDetails = {
    id: number;
    uuid?: string;
    shift_number: string;
    status: 'open' | 'closed';
    opened_at: string;
    closed_at: string | null;
    cashier_name: string;
    cashier_email: string | null;
    starting_cash: number;
    expected_cash: number;
    actual_cash: number | null;
    difference: number | null;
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
        id: number;
        type: 'cash_in' | 'cash_out';
        amount: number;
        reason: string;
        created_at: string;
    }>;
    sales: Array<{
        id: number;
        invoice_no: string;
        total: number;
        received_amount: number;
        refund_amount: number;
        payment_method: string;
        created_at: string;
        payments: Array<{
            name: string;
            amount: number;
            transaction_ref: string | null;
        }>;
    }>;
};

type Props = {
    shift: ShiftDetails;
    is_admin: boolean;
};

export default function Show({ shift, is_admin }: Props) {
    const shiftKey = shift.uuid || shift.id;
    const zReportUrl = is_admin
        ? `/shifts/${shiftKey}/z-report`
        : `/cashier/shifts/${shiftKey}/z-report`;
    const backUrl = is_admin ? '/shifts' : '/cashier/shifts';

    const fromLogout =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('close') === '1';

    const [showCloseShiftModal, setShowCloseShiftModal] = useState(
        () => fromLogout && shift.status === 'open',
    );
    const [actualCash, setActualCash] = useState<number>(shift.expected_cash);
    const [closingNotes, setClosingNotes] = useState('');
    const [isClosingShift, setIsClosingShift] = useState(false);
    const [justClosedFromLogout, setJustClosedFromLogout] = useState(false);

    const handleCloseShift = (andPrint: boolean) => {
        if (shift.status !== 'open') return;
        setIsClosingShift(true);

        router.post(
            `/cashier/shifts/${shiftKey}/close`,
            {
                actual_cash: actualCash,
                closing_notes: closingNotes,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Shift closed successfully.');
                    setShowCloseShiftModal(false);
                    if (fromLogout) {
                        setJustClosedFromLogout(true);
                    }
                    if (andPrint) {
                        window.open(zReportUrl, '_blank');
                    }
                },
                onError: (errs) => {
                    const msg = Object.values(errs)[0] || 'Failed to close shift';
                    toast.error(String(msg));
                },
                onFinish: () => setIsClosingShift(false),
            },
        );
    };

    const handleLogoutNow = () => {
        router.post(
            route('logout'),
            {},
            {
                onFinish: () => {
                    window.location.href = '/login';
                },
            },
        );
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Cashier Shifts', href: '/shifts' },
        { title: shift.shift_number, href: is_admin ? `/shifts/${shiftKey}` : `/cashier/shifts/${shiftKey}` },
    ];

    const content = (
        <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
                <div className="flex items-center gap-3">
                    <Link href={backUrl}>
                        <Button
                            variant="outline"
                            size="icon"
                            className="size-9 rounded-xl text-muted-foreground hover:text-foreground"
                        >
                            <ArrowLeft className="size-4" />
                        </Button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono">
                                {shift.shift_number}
                            </h1>
                            {shift.status === 'open' ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                    <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                                    Active Open
                                </span>
                            ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/60">
                                    Closed Shift
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Cashier: <strong className="text-foreground">{shift.cashier_name}</strong> &bull; Opened:{' '}
                            {shift.opened_at}
                            {shift.closed_at ? ` &bull; Closed: ${shift.closed_at}` : ''}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {shift.status === 'open' && (
                        <Button
                            type="button"
                            onClick={() => {
                                setActualCash(shift.expected_cash);
                                setShowCloseShiftModal(true);
                            }}
                            className="rounded-xl font-bold bg-destructive text-white hover:bg-destructive/90 shadow-xs gap-1.5 cursor-pointer"
                        >
                            <Clock className="size-4" />
                            Close Shift
                        </Button>
                    )}

                    {shift.status === 'closed' && justClosedFromLogout && !is_admin && (
                        <Button
                            type="button"
                            onClick={handleLogoutNow}
                            className="rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs gap-1.5 cursor-pointer"
                        >
                            <LogOut className="size-4" />
                            Log Out Now
                        </Button>
                    )}

                    <Button
                        type="button"
                        variant={shift.status === 'open' ? 'outline' : 'default'}
                        onClick={() => window.open(zReportUrl, '_blank')}
                        className="rounded-xl font-bold shadow-xs gap-1.5 cursor-pointer"
                    >
                        <Printer className="size-4" />
                        {is_admin ? 'Print A4 Shift Report' : 'Print 80mm Z-Report'}
                    </Button>
                </div>
            </div>

            {/* 4 Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Starting Float */}
                <Card className="rounded-2xl border-border/80 shadow-xs">
                    <CardContent className="p-4 space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Opening Float
                        </span>
                        <div className="text-xl font-black font-mono text-foreground">
                            {shift.starting_cash.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">Cashier starting drawer cash</p>
                    </CardContent>
                </Card>

                {/* 2. Total Revenue */}
                <Card className="rounded-2xl border-border/80 shadow-xs">
                    <CardContent className="p-4 space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Total Shift Sales
                        </span>
                        <div className="text-xl font-black font-mono text-primary">
                            {shift.metrics.total_sales.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            {shift.metrics.transaction_count} sale transactions
                        </p>
                    </CardContent>
                </Card>

                {/* 3. Cash in Drawer */}
                <Card className="rounded-2xl border-border/80 shadow-xs">
                    <CardContent className="p-4 space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Expected Cash Drawer
                        </span>
                        <div className="text-xl font-black font-mono text-foreground">
                            {shift.expected_cash.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            Float + Cash Sales ({shift.metrics.cash_sales.toLocaleString()}) + In/Out
                        </p>
                    </CardContent>
                </Card>

                {/* 4. Discrepancy */}
                <Card className="rounded-2xl border-border/80 shadow-xs">
                    <CardContent className="p-4 space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Drawer Reconciliation
                        </span>
                        {shift.difference === null ? (
                            <div className="text-xl font-bold font-mono text-muted-foreground">
                                Shift In Progress
                            </div>
                        ) : shift.difference === 0 ? (
                            <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                                <CheckCircle2 className="size-5" />
                                Balanced
                            </div>
                        ) : shift.difference > 0 ? (
                            <div className="text-xl font-black font-mono text-amber-500 flex items-center gap-1.5">
                                <AlertCircle className="size-5" />
                                +{shift.difference.toLocaleString()} MMK (Over)
                            </div>
                        ) : (
                            <div className="text-xl font-black font-mono text-destructive flex items-center gap-1.5">
                                <XCircle className="size-5" />
                                {shift.difference.toLocaleString()} MMK (Short)
                            </div>
                        )}
                        <p className="text-[11px] text-muted-foreground">
                            {shift.actual_cash !== null
                                ? `Actual Counted: ${shift.actual_cash.toLocaleString()} MMK`
                                : 'Awaiting drawer count at shift close'}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Notes Section (if any) */}
            {(shift.opening_notes || shift.closing_notes) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {shift.opening_notes && (
                        <div className="rounded-xl border border-border/70 p-3 bg-muted/20 text-xs space-y-1">
                            <span className="font-bold text-foreground block">Opening Notes:</span>
                            <p className="text-muted-foreground">{shift.opening_notes}</p>
                        </div>
                    )}
                    {shift.closing_notes && (
                        <div className="rounded-xl border border-border/70 p-3 bg-muted/20 text-xs space-y-1">
                            <span className="font-bold text-foreground block">Closing Notes:</span>
                            <p className="text-muted-foreground">{shift.closing_notes}</p>
                        </div>
                    )}
                </div>
            )}

            {/* Main Details Grid: Left (Breakdown & Movements), Right (Sales Invoices) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Left Column: Breakdown & Drawer Adjustments (1 Col) */}
                <div className="space-y-6">
                    {/* Payment Breakdown Card */}
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardHeader className="pb-3 border-b border-border/60">
                            <div className="flex items-center gap-2">
                                <CreditCard className="size-4 text-primary" />
                                <CardTitle className="text-base font-bold">Payment Methods Breakdown</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/30">
                                        <TableHead>Method</TableHead>
                                        <TableHead className="text-center">Bills</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {shift.metrics.payments_breakdown.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center text-xs text-muted-foreground py-6">
                                                No payments collected yet.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        shift.metrics.payments_breakdown.map((pm, idx) => (
                                            <TableRow key={idx}>
                                                <TableCell className="font-semibold text-xs text-foreground">
                                                    {pm.name}
                                                </TableCell>
                                                <TableCell className="text-center font-mono text-xs text-muted-foreground">
                                                    {pm.count}
                                                </TableCell>
                                                <TableCell className="text-right font-mono font-bold text-xs text-primary">
                                                    {pm.amount.toLocaleString()} MMK
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    {/* Drawer Adjustments (Movements) */}
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardHeader className="pb-3 border-b border-border/60">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Wallet className="size-4 text-primary" />
                                    <CardTitle className="text-base font-bold">Drawer Cash Adjustments</CardTitle>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    In: +{shift.metrics.cash_in.toLocaleString()} | Out: -{shift.metrics.cash_out.toLocaleString()}
                                </span>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/30">
                                        <TableHead>Type</TableHead>
                                        <TableHead>Reason</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {shift.movements.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center text-xs text-muted-foreground py-6">
                                                No cash float adjustments recorded.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        shift.movements.map((m) => (
                                            <TableRow key={m.id}>
                                                <TableCell>
                                                    {m.type === 'cash_in' ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                                                            <ArrowDownLeft className="size-3" />
                                                            Cash In
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500">
                                                            <ArrowUpRight className="size-3" />
                                                            Cash Out
                                                        </span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    <div>{m.reason}</div>
                                                    <span className="text-[10px]">{m.created_at}</span>
                                                </TableCell>
                                                <TableCell className="text-right font-mono font-bold text-xs">
                                                    {m.type === 'cash_in' ? '+' : '-'}
                                                    {m.amount.toLocaleString()} MMK
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Shift Sales Invoices (2 Cols) */}
                <div className="lg:col-span-2 space-y-4">
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardHeader className="pb-3 border-b border-border/60">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Receipt className="size-4 text-primary" />
                                    <CardTitle className="text-base font-bold">
                                        Sales Transactions ({shift.sales.length})
                                    </CardTitle>
                                </div>
                                <span className="text-xs font-mono font-bold text-primary">
                                    Total: {shift.metrics.total_sales.toLocaleString()} MMK
                                </span>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30">
                                            <TableHead className="w-36">Invoice No</TableHead>
                                            <TableHead>Time</TableHead>
                                            <TableHead>Payment</TableHead>
                                            <TableHead className="text-right">Total Bill</TableHead>
                                            <TableHead className="text-center w-20">Slip</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {shift.sales.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground text-sm">
                                                    No sales recorded in this shift yet.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            shift.sales.map((sale) => (
                                                <TableRow key={sale.id} className="hover:bg-muted/10 transition-colors">
                                                    <TableCell className="font-mono font-bold text-xs text-primary">
                                                        {sale.invoice_no}
                                                    </TableCell>

                                                    <TableCell className="text-xs text-muted-foreground">
                                                        {sale.created_at}
                                                    </TableCell>

                                                    <TableCell>
                                                        <div className="text-xs font-semibold text-foreground">
                                                            {sale.payment_method}
                                                        </div>
                                                        {sale.payments.length > 1 && (
                                                            <div className="text-[10px] text-muted-foreground space-y-0.5 mt-0.5">
                                                                {sale.payments.map((p, i) => (
                                                                    <div key={i}>
                                                                        &bull; {p.name}: {p.amount.toLocaleString()} MMK
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="text-right font-mono font-bold text-xs text-primary">
                                                        {sale.total.toLocaleString()} MMK
                                                    </TableCell>

                                                    <TableCell className="text-center">
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            onClick={() => window.open(`/pos/invoice/${sale.id}`, '_blank')}
                                                            className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
                                                            title="Print Sale Slip"
                                                        >
                                                            <Printer className="size-3.5" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Close Shift & Daily Reconciliation Modal */}
            <Dialog open={showCloseShiftModal} onOpenChange={setShowCloseShiftModal}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <div className="flex items-center gap-2">
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <Clock className="size-5" />
                            </div>
                            <div>
                                <DialogTitle className="text-base font-bold">
                                    Close Shift &amp; Daily Reconciliation
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Count physical cash in drawer to reconcile with system records.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="space-y-4 py-1">
                        {/* Summary Grid */}
                        <div className="grid grid-cols-2 gap-2 text-xs bg-muted/20 p-3 rounded-xl border border-border/70">
                            <div>
                                <span className="text-muted-foreground text-[11px] block">Shift Number:</span>
                                <span className="font-mono font-bold text-foreground">{shift.shift_number}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground text-[11px] block">Total Shift Revenue:</span>
                                <span className="font-mono font-bold text-primary">
                                    {shift.metrics.total_sales.toLocaleString()} MMK ({shift.metrics.transaction_count} bills)
                                </span>
                            </div>
                            <div className="border-t border-border/50 pt-1.5 mt-1">
                                <span className="text-muted-foreground text-[11px] block">Opening Float:</span>
                                <span className="font-mono font-bold text-foreground">
                                    {shift.starting_cash.toLocaleString()} MMK
                                </span>
                            </div>
                            <div className="border-t border-border/50 pt-1.5 mt-1">
                                <span className="text-muted-foreground text-[11px] block">Cash Sales In:</span>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                    +{shift.metrics.cash_sales.toLocaleString()} MMK
                                </span>
                            </div>
                        </div>

                        {/* Expected Cash in Drawer */}
                        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 flex items-center justify-between">
                            <div>
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                                    Expected Cash in Drawer
                                </span>
                                <p className="text-[11px] text-muted-foreground">Float + Cash Sales + Adjustments</p>
                            </div>
                            <div className="text-xl font-black font-mono text-primary">
                                {shift.expected_cash.toLocaleString()} <span className="text-xs font-normal">MMK</span>
                            </div>
                        </div>

                        {/* Physical Counted Cash Input */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="shift-actual-cash" className="text-xs font-bold text-foreground">
                                    Actual Counted Physical Cash (MMK)
                                </Label>
                                <button
                                    type="button"
                                    onClick={() => setActualCash(shift.expected_cash)}
                                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                                >
                                    Auto-Match Expected
                                </button>
                            </div>
                            <Input
                                id="shift-actual-cash"
                                type="number"
                                min={0}
                                value={actualCash || ''}
                                onChange={(e) => setActualCash(parseFloat(e.target.value) || 0)}
                                placeholder="0"
                                className="h-11 rounded-xl text-lg font-mono font-bold text-right"
                            />
                        </div>

                        {/* Discrepancy Live Feedback */}
                        {actualCash >= 0 && (
                            <div
                                className={`rounded-xl border p-3 flex items-center justify-between ${
                                    actualCash === shift.expected_cash
                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                        : actualCash > shift.expected_cash
                                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                        : 'border-destructive/30 bg-destructive/10 text-destructive'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    {actualCash === shift.expected_cash ? (
                                        <CheckCircle2 className="size-4 text-emerald-600" />
                                    ) : actualCash > shift.expected_cash ? (
                                        <AlertCircle className="size-4 text-amber-600" />
                                    ) : (
                                        <XCircle className="size-4 text-destructive" />
                                    )}
                                    <span className="text-xs font-bold">
                                        {actualCash === shift.expected_cash
                                            ? 'Drawer Balanced'
                                            : actualCash > shift.expected_cash
                                            ? 'Cash Over'
                                            : 'Cash Short'}
                                    </span>
                                </div>
                                <div className="font-mono font-black text-sm">
                                    {actualCash === shift.expected_cash
                                        ? '0 MMK'
                                        : actualCash > shift.expected_cash
                                        ? `+${(actualCash - shift.expected_cash).toLocaleString()} MMK`
                                        : `-${(shift.expected_cash - actualCash).toLocaleString()} MMK`}
                                </div>
                            </div>
                        )}

                        {/* Closing Notes */}
                        <div className="space-y-1.5">
                            <Label htmlFor="shift-closing-notes" className="text-xs font-semibold text-foreground">
                                Closing Remarks / Reason for Discrepancy (Optional)
                            </Label>
                            <Input
                                id="shift-closing-notes"
                                type="text"
                                value={closingNotes}
                                onChange={(e) => setClosingNotes(e.target.value)}
                                placeholder="E.g. Handed over drawer to Evening Shift Cashier..."
                                className="h-9 text-xs rounded-xl"
                            />
                        </div>
                    </div>

                    <DialogFooter className="flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowCloseShiftModal(false)}
                            className="rounded-xl text-xs cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isClosingShift || actualCash < 0}
                            onClick={() => handleCloseShift(true)}
                            className="rounded-xl font-bold text-xs gap-1.5 cursor-pointer"
                        >
                            <Printer className="size-3.5" />
                            Close &amp; Print Z-Report
                        </Button>
                        <Button
                            type="button"
                            disabled={isClosingShift || actualCash < 0}
                            onClick={() => handleCloseShift(false)}
                            className="rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs gap-1.5 cursor-pointer"
                        >
                            {isClosingShift ? (
                                <>
                                    <LoaderCircle className="size-3.5 animate-spin" />
                                    Closing...
                                </>
                            ) : (
                                <>
                                    <Check className="size-3.5" />
                                    Close Shift
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );

    if (is_admin) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title={`Shift Details - ${shift.shift_number}`} />
                {content}
            </AppLayout>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Head title={`Shift Details - ${shift.shift_number}`} />
            <CashierMenu />
            <div className="flex-1 w-full">{content}</div>
        </div>
    );
}
