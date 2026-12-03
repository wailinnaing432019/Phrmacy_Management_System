import AppLayout from '@/layouts/app-layout';
import CashierMenu from '@/layouts/cashier-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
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
    ArrowRight,
    CheckCircle2,
    Clock,
    DollarSign,
    Eye,
    Filter,
    Plus,
    Printer,
    Receipt,
    RefreshCw,
    Wallet,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

type ShiftRow = {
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
    total_sales: number;
    total_transactions: number;
    total_cash_sales: number;
    total_digital_sales: number;
};

type CashierOption = {
    id: number;
    name: string;
};

type Props = {
    shifts: {
        data: ShiftRow[];
        links: any[];
        current_page: number;
        last_page: number;
        total: number;
    };
    cashiers: CashierOption[];
    filters: {
        cashier_id?: string;
        status?: string;
        date?: string;
    };
    is_admin: boolean;
    my_active_shift: {
        id: number;
        uuid?: string;
        shift_number: string;
        starting_cash: number;
        opened_at: string;
        metrics: {
            total_sales: number;
            transaction_count: number;
            cash_sales: number;
            digital_sales: number;
            cash_in: number;
            cash_out: number;
            expected_cash: number;
        };
    } | null;
};

export default function Index({ shifts, cashiers = [], filters = {}, is_admin, my_active_shift }: Props) {
    const [selectedCashier, setSelectedCashier] = useState(filters.cashier_id || 'all');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || 'all');
    const [selectedDate, setSelectedDate] = useState(filters.date || '');

    const handleFilter = () => {
        const query: Record<string, string> = {};
        if (selectedCashier && selectedCashier !== 'all') query.cashier_id = selectedCashier;
        if (selectedStatus && selectedStatus !== 'all') query.status = selectedStatus;
        if (selectedDate) query.date = selectedDate;

        const baseUrl = is_admin ? '/shifts' : '/cashier/shifts';
        router.get(baseUrl, query, { preserveState: true, preserveScroll: true });
    };

    const handleReset = () => {
        setSelectedCashier('all');
        setSelectedStatus('all');
        setSelectedDate('');
        const baseUrl = is_admin ? '/shifts' : '/cashier/shifts';
        router.get(baseUrl, {}, { preserveState: true, preserveScroll: true });
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Cashier Shifts', href: '/shifts' },
    ];

    const content = (
        <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-primary/10 text-primary">
                            <Clock className="size-5" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            Cashier Shifts & Day-End Audit
                        </h1>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        Track drawer opening floats, cash drawer reconciliations, and daily Z-Reports.
                    </p>
                </div>

                {!is_admin && (
                    <div className="flex items-center gap-2">
                        <Link href="/cashier/pos">
                            <Button className="rounded-xl font-bold bg-primary text-primary-foreground shadow-xs">
                                <Receipt className="size-4 mr-1.5" />
                                Open POS Terminal
                            </Button>
                        </Link>
                    </div>
                )}
            </div>

            {/* My Active Shift Banner (if exists) */}
            {my_active_shift && (
                <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                    <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                                    Active Shift In Progress
                                </span>
                                <span className="font-mono font-bold text-sm text-foreground">
                                    {my_active_shift.shift_number}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Started at {my_active_shift.opened_at} with opening float of{' '}
                                <strong className="text-foreground font-mono">
                                    {my_active_shift.starting_cash.toLocaleString()} MMK
                                </strong>
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 sm:gap-6 bg-background/80 p-3 rounded-xl border border-border/60">
                            <div>
                                <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                                    Total Sales
                                </span>
                                <span className="text-sm font-bold font-mono text-primary">
                                    {my_active_shift.metrics.total_sales.toLocaleString()} MMK
                                </span>
                                <span className="text-[10px] text-muted-foreground ml-1">
                                    ({my_active_shift.metrics.transaction_count} bills)
                                </span>
                            </div>
                            <div className="border-l border-border/60 pl-4">
                                <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                                    Expected Drawer Cash
                                </span>
                                <span className="text-sm font-bold font-mono text-foreground">
                                    {my_active_shift.metrics.expected_cash.toLocaleString()} MMK
                                </span>
                            </div>
                            <Link href={`/cashier/shifts/${my_active_shift.uuid || my_active_shift.id}`}>
                                <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs font-semibold">
                                    View Details
                                    <ArrowRight className="size-3.5 ml-1" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* Filter Bar */}
            <Card className="rounded-2xl border-border/80 shadow-xs">
                <CardContent className="p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-3">
                        {is_admin && cashiers.length > 0 && (
                            <div className="w-48">
                                <Select value={selectedCashier} onValueChange={setSelectedCashier}>
                                    <SelectTrigger className="h-9 text-xs rounded-xl">
                                        <SelectValue placeholder="All Cashiers" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Cashiers</SelectItem>
                                        {cashiers.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="w-36">
                            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                                <SelectTrigger className="h-9 text-xs rounded-xl">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="open">Open (Active)</SelectItem>
                                    <SelectItem value="closed">Closed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="w-40">
                            <Input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="h-9 text-xs rounded-xl"
                            />
                        </div>

                        <Button
                            type="button"
                            size="sm"
                            onClick={handleFilter}
                            className="h-9 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs gap-1.5"
                        >
                            <Filter className="size-3.5" />
                            Filter
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={handleReset}
                            className="h-9 rounded-xl text-xs text-muted-foreground hover:text-foreground"
                        >
                            <RefreshCw className="size-3.5 mr-1" />
                            Reset
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Shifts Table */}
            <Card className="rounded-2xl border-border/80 shadow-xs">
                <CardHeader className="pb-3 border-b border-border/60">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-bold">Shift Records ({shifts.total})</CardTitle>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/30">
                                    <TableHead className="w-36">Shift Number</TableHead>
                                    <TableHead>Cashier</TableHead>
                                    <TableHead className="w-24">Status</TableHead>
                                    <TableHead>Duration / Time</TableHead>
                                    <TableHead className="text-right">Opening Float</TableHead>
                                    <TableHead className="text-right">Total Revenue</TableHead>
                                    <TableHead className="text-right">Drawer Cash</TableHead>
                                    <TableHead className="text-right">Discrepancy</TableHead>
                                    <TableHead className="text-center w-28">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {shifts.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-32 text-center text-muted-foreground text-sm">
                                            No shift records found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    shifts.data.map((shift) => {
                                        const shiftKey = shift.uuid || shift.id;
                                        const showUrl = is_admin
                                            ? `/shifts/${shiftKey}`
                                            : `/cashier/shifts/${shiftKey}`;
                                        const zReportUrl = is_admin
                                            ? `/shifts/${shiftKey}/z-report`
                                            : `/cashier/shifts/${shiftKey}/z-report`;

                                        return (
                                            <TableRow key={shift.id} className="hover:bg-muted/10 transition-colors">
                                                <TableCell className="font-mono font-bold text-xs text-primary">
                                                    <Link href={showUrl} className="hover:underline">
                                                        {shift.shift_number}
                                                    </Link>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="font-semibold text-xs text-foreground">
                                                        {shift.cashier_name}
                                                    </div>
                                                    {shift.cashier_email && (
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {shift.cashier_email}
                                                        </div>
                                                    )}
                                                </TableCell>

                                                <TableCell>
                                                    {shift.status === 'open' ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                                            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                            Open
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground border border-border/60">
                                                            Closed
                                                        </span>
                                                    )}
                                                </TableCell>

                                                <TableCell className="text-xs text-muted-foreground">
                                                    <div>
                                                        <span className="font-semibold text-foreground">Opened:</span>{' '}
                                                        {shift.opened_at}
                                                    </div>
                                                    {shift.closed_at ? (
                                                        <div>
                                                            <span className="font-semibold text-foreground">Closed:</span>{' '}
                                                            {shift.closed_at}
                                                        </div>
                                                    ) : (
                                                        <span className="text-emerald-600 font-medium">Running...</span>
                                                    )}
                                                </TableCell>

                                                <TableCell className="text-right font-mono font-bold text-xs">
                                                    {shift.starting_cash.toLocaleString()} MMK
                                                </TableCell>

                                                <TableCell className="text-right">
                                                    <div className="font-mono font-bold text-xs text-primary">
                                                        {shift.total_sales.toLocaleString()} MMK
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        {shift.total_transactions} bills (Cash:{' '}
                                                        {shift.total_cash_sales.toLocaleString()})
                                                    </div>
                                                </TableCell>

                                                <TableCell className="text-right font-mono text-xs">
                                                    {shift.actual_cash !== null ? (
                                                        <div>
                                                            <span className="font-bold text-foreground">
                                                                {shift.actual_cash.toLocaleString()}
                                                            </span>{' '}
                                                            <span className="text-[10px] text-muted-foreground">
                                                                (Exp: {shift.expected_cash.toLocaleString()})
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted-foreground font-bold">
                                                            Exp: {shift.expected_cash.toLocaleString()}
                                                        </span>
                                                    )}
                                                </TableCell>

                                                <TableCell className="text-right">
                                                    {shift.difference === null ? (
                                                        <span className="text-xs text-muted-foreground">—</span>
                                                    ) : shift.difference === 0 ? (
                                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                                            <CheckCircle2 className="size-3" />
                                                            Balanced
                                                        </span>
                                                    ) : shift.difference > 0 ? (
                                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                                                            <AlertCircle className="size-3" />
                                                            +{shift.difference.toLocaleString()} MMK
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-destructive">
                                                            <XCircle className="size-3" />
                                                            {shift.difference.toLocaleString()} MMK
                                                        </span>
                                                    )}
                                                </TableCell>

                                                <TableCell className="text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <Link href={showUrl}>
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                                                                title="View Details"
                                                            >
                                                                <Eye className="size-4" />
                                                            </Button>
                                                        </Link>

                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            onClick={() => window.open(zReportUrl, '_blank')}
                                                            className="size-8 rounded-lg text-primary hover:bg-primary/10"
                                                            title={is_admin ? 'Print A4 Shift Report' : 'Print 80mm Z-Report'}
                                                        >
                                                            <Printer className="size-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );

    if (is_admin) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title="Cashier Shifts & Day-End Audit" />
                {content}
            </AppLayout>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Head title="Cashier Shifts & Day-End Audit" />
            <CashierMenu />
            <div className="flex-1 w-full">{content}</div>
        </div>
    );
}
