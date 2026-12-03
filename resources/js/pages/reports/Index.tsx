import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    Download,
    Eye,
    FileSpreadsheet,
    FileText,
    Filter,
    Package,
    Pill,
    Printer,
    Receipt,
    RefreshCw,
    RotateCcw,
    TrendingDown,
    TrendingUp,
    Users,
    Wallet,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

type SummaryData = {
    gross_sales: number;
    refunds_total: number;
    net_sales: number;
    total_orders: number;
    average_order_value: number;
    items_sold_count: number;
    total_shifts: number;
    net_cash_discrepancy: number;
    returns_count: number;
    returns_amount: number;
};

type ProfitSummary = {
    pos_net_sales: number;
    online_completed_sales: number;
    total_net_revenue: number;
    total_cogs: number;
    gross_profit: number;
    gross_margin_pct: number;
    waste_loss: number;
    net_cash_discrepancy: number;
    net_profit: number;
    net_margin_pct: number;
    stock_purchased_cost: number;
};

type PaymentMethodBreakdown = {
    name: string;
    code: string;
    amount: number;
    count: number;
    percentage: number;
};

type DailyTrend = {
    date: string;
    formatted_date: string;
    day_name: string;
    invoices: number;
    gross: number;
    refunds: number;
    net: number;
};

type ShiftRow = {
    id: number;
    uuid?: string;
    shift_number: string;
    cashier_name: string;
    status: 'open' | 'closed';
    opened_at: string;
    closed_at: string | null;
    starting_cash: number;
    expected_cash: number;
    actual_cash: number | null;
    difference: number | null;
    total_sales: number;
    total_cash_sales: number;
    total_digital_sales: number;
};

type TopMedicine = {
    id: number;
    uuid?: string;
    name: string;
    barcode: string | null;
    category: string;
    current_stock: number;
    unit: string;
    sold_qty: number;
    total_revenue: number;
};

type SlowMedicine = {
    id: number;
    uuid?: string;
    name: string;
    barcode: string | null;
    category: string;
    current_stock: number;
    unit: string;
    selling_price: number;
};

type ReturnReason = {
    reason: string;
    count: number;
    amount: number;
};

type CashierOption = {
    id: number;
    name: string;
    role: string;
};

type Props = {
    summary: SummaryData;
    profit_summary?: ProfitSummary;
    payment_methods_breakdown: PaymentMethodBreakdown[];
    daily_trends: DailyTrend[];
    shifts_list: ShiftRow[];
    top_medicines: TopMedicine[];
    slow_moving_medicines: SlowMedicine[];
    returns_by_reason: ReturnReason[];
    cashiers: CashierOption[];
    filters: {
        period: string;
        start_date: string;
        end_date: string;
        cashier_id: string;
    };
};

export default function Index({
    summary,
    profit_summary,
    payment_methods_breakdown = [],
    daily_trends = [],
    shifts_list = [],
    top_medicines = [],
    slow_moving_medicines = [],
    returns_by_reason = [],
    cashiers = [],
    filters,
}: Props) {
    const [period, setPeriod] = useState<string>(filters.period || 'this_month');
    const [startDate, setStartDate] = useState<string>(filters.start_date || '');
    const [endDate, setEndDate] = useState<string>(filters.end_date || '');
    const [cashierId, setCashierId] = useState<string>(filters.cashier_id || 'all');
    const [activeTab, setActiveTab] = useState<'sales' | 'payments' | 'shifts' | 'medicines' | 'returns'>('sales');

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Reports & Analytics', href: '/reports' },
    ];

    const applyFilter = (newPeriod?: string, newCashierId?: string) => {
        const p = newPeriod ?? period;
        const c = newCashierId ?? cashierId;

        router.get(
            '/reports',
            {
                period: p,
                start_date: p === 'custom' ? startDate : undefined,
                end_date: p === 'custom' ? endDate : undefined,
                cashier_id: c,
            },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handlePeriodChange = (val: string) => {
        setPeriod(val);
        applyFilter(val, cashierId);
    };

    const handleCashierChange = (val: string) => {
        setCashierId(val);
        applyFilter(period, val);
    };

    const handleApplyCustomDates = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilter('custom', cashierId);
    };

    // Export CSV URL
    const exportUrl = `/reports/export?period=${period}&cashier_id=${cashierId}${
        period === 'custom' ? `&start_date=${startDate}&end_date=${endDate}` : ''
    }`;

    // Calculate max daily revenue for percentage bar
    const maxDailyGross = daily_trends.reduce((max, d) => Math.max(max, d.gross), 0) || 1;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pharmacy Reports & Analytics" />

            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 12mm;
                    }
                }
            `}</style>

            <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6">
                {/* Header Section */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <BarChart3 className="size-5" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                                    Reports & Financial Analytics
                                </h1>
                                <p className="text-xs sm:text-sm text-muted-foreground">
                                    Sales revenue, cashier shifts audit, and financial analytics report
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons: Export & Print */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.print()}
                            className="h-9 gap-1.5 rounded-xl font-medium text-xs cursor-pointer print:hidden"
                        >
                            <Printer className="size-3.5" />
                            Print Report
                        </Button>

                        <a href={exportUrl}>
                            <Button
                                size="sm"
                                className="h-9 gap-1.5 rounded-xl font-bold text-xs bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm cursor-pointer"
                            >
                                <FileSpreadsheet className="size-3.5" />
                                Export Excel (.xlsx)
                            </Button>
                        </a>
                    </div>
                </div>

                {/* Filter Bar */}
                <Card className="rounded-2xl border-border/80 shadow-xs print:hidden">
                    <CardContent className="p-4 sm:p-5 flex flex-col gap-4">
                        {/* Period Quick Presets */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                    { key: 'today', label: 'Today' },
                                    { key: 'yesterday', label: 'Yesterday' },
                                    { key: 'this_week', label: 'This Week' },
                                    { key: 'this_month', label: 'This Month' },
                                    { key: 'last_month', label: 'Last Month' },
                                    { key: 'custom', label: 'Custom Range' },
                                ].map((p) => (
                                    <button
                                        key={p.key}
                                        type="button"
                                        onClick={() => handlePeriodChange(p.key)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                            period === p.key
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>

                            {/* Cashier Selector */}
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <Label className="text-xs text-muted-foreground whitespace-nowrap">
                                    Cashier:
                                </Label>
                                <Select value={cashierId} onValueChange={handleCashierChange}>
                                    <SelectTrigger className="h-8 w-full sm:w-44 rounded-xl text-xs">
                                        <SelectValue placeholder="All Cashiers" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Cashiers / All Staff</SelectItem>
                                        {cashiers.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.name} ({c.role})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Custom Date Inputs (if custom is selected) */}
                        {period === 'custom' && (
                            <form
                                onSubmit={handleApplyCustomDates}
                                className="flex flex-wrap items-end gap-3 pt-3 border-t border-border/60"
                            >
                                <div className="space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">Start Date</Label>
                                    <Input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className="h-8 rounded-xl text-xs w-36"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">End Date</Label>
                                    <Input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className="h-8 rounded-xl text-xs w-36"
                                        required
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    size="sm"
                                    className="h-8 rounded-xl text-xs font-semibold cursor-pointer"
                                >
                                    Filter Range
                                </Button>
                            </form>
                        )}

                        {/* Current Active Range indicator */}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                            <Calendar className="size-3.5 text-primary" />
                            <span>
                                Reporting Period:{' '}
                                <strong className="text-foreground font-mono">
                                    {filters.start_date} ~ {filters.end_date}
                                </strong>
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Key Financial KPIs (6 Cards) */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
                    {/* Gross Sales */}
                    <Card className="rounded-2xl border-border/80 shadow-xs bg-gradient-to-br from-card to-card/60">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-semibold uppercase tracking-wider">Gross Sales</span>
                                <DollarSign className="size-4 text-primary" />
                            </div>
                            <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-foreground">
                                {summary.gross_sales.toLocaleString()}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {summary.total_orders} Invoices
                            </div>
                        </CardContent>
                    </Card>

                    {/* Net Sales */}
                    <Card className="rounded-2xl border-primary/30 shadow-xs bg-primary/5">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-primary">
                                <span className="text-[11px] font-bold uppercase tracking-wider">Net Sales</span>
                                <TrendingUp className="size-4 text-primary" />
                            </div>
                            <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-primary">
                                {summary.net_sales.toLocaleString()}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                After refunds deducted
                            </div>
                        </CardContent>
                    </Card>

                    {/* Refunds Total */}
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-semibold uppercase tracking-wider">Refunds/Returns</span>
                                <RotateCcw className="size-4 text-amber-500" />
                            </div>
                            <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-amber-600 dark:text-amber-400">
                                {summary.refunds_total.toLocaleString()}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {summary.returns_count} Returns recorded
                            </div>
                        </CardContent>
                    </Card>

                    {/* Average Order Value */}
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Voucher</span>
                                <Receipt className="size-4 text-blue-500" />
                            </div>
                            <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-foreground">
                                {Math.round(summary.average_order_value).toLocaleString()}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                Per customer invoice
                            </div>
                        </CardContent>
                    </Card>

                    {/* Items Sold */}
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-semibold uppercase tracking-wider">Units Sold</span>
                                <Package className="size-4 text-indigo-500" />
                            </div>
                            <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-foreground">
                                {summary.items_sold_count.toLocaleString()}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">Units</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                Total medicine units
                            </div>
                        </CardContent>
                    </Card>

                    {/* Shift Discrepancy */}
                    <Card
                        className={`rounded-2xl shadow-xs ${
                            summary.net_cash_discrepancy === 0
                                ? 'border-emerald-500/30 bg-emerald-500/5'
                                : summary.net_cash_discrepancy > 0
                                ? 'border-amber-500/30 bg-amber-500/5'
                                : 'border-destructive/30 bg-destructive/5'
                        }`}
                    >
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-semibold uppercase tracking-wider">Shift Over/Short</span>
                                {summary.net_cash_discrepancy === 0 ? (
                                    <CheckCircle2 className="size-4 text-emerald-500" />
                                ) : summary.net_cash_discrepancy > 0 ? (
                                    <ArrowUpRight className="size-4 text-amber-500" />
                                ) : (
                                    <ArrowDownRight className="size-4 text-destructive" />
                                )}
                            </div>
                            <div
                                className={`text-lg sm:text-xl font-black font-mono tracking-tight ${
                                    summary.net_cash_discrepancy === 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : summary.net_cash_discrepancy > 0
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-destructive'
                                }`}
                            >
                                {summary.net_cash_discrepancy > 0 ? '+' : ''}
                                {summary.net_cash_discrepancy.toLocaleString()}{' '}
                                <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {summary.total_shifts} Shifts Audit
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Simple Profit & Loss Overview (Non-Accountant Friendly) */}
                {profit_summary && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardContent className="p-4 space-y-1.5">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider">Medicine Cost (COGS)</span>
                                    <Wallet className="size-4 text-slate-500" />
                                </div>
                                <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-foreground">
                                    {Math.round(profit_summary.total_cogs).toLocaleString()}{' '}
                                    <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                    Supplier cost of medicines sold
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="rounded-2xl border-teal-500/30 bg-teal-500/5 shadow-xs">
                            <CardContent className="p-4 space-y-1.5">
                                <div className="flex items-center justify-between text-teal-700 dark:text-teal-400">
                                    <span className="text-[11px] font-bold uppercase tracking-wider">Gross Profit</span>
                                    <TrendingUp className="size-4 text-teal-600 dark:text-teal-400" />
                                </div>
                                <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-teal-700 dark:text-teal-400">
                                    {profit_summary.gross_profit > 0 ? '+' : ''}
                                    {Math.round(profit_summary.gross_profit).toLocaleString()}{' '}
                                    <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                    Margin: {profit_summary.gross_margin_pct.toFixed(1)}% (incl. {Math.round(profit_summary.online_completed_sales).toLocaleString()} MMK online)
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="rounded-2xl border-amber-500/30 bg-amber-500/5 shadow-xs">
                            <CardContent className="p-4 space-y-1.5">
                                <div className="flex items-center justify-between text-amber-700 dark:text-amber-400">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider">Expired / Waste Loss</span>
                                    <AlertCircle className="size-4 text-amber-500" />
                                </div>
                                <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-amber-600 dark:text-amber-400">
                                    {Math.round(profit_summary.waste_loss).toLocaleString()}{' '}
                                    <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                    Stock written off (expired/damaged)
                                </div>
                            </CardContent>
                        </Card>

                        <Card
                            className={`rounded-2xl shadow-xs ${
                                profit_summary.net_profit >= 0
                                    ? 'border-emerald-500/40 bg-emerald-500/10'
                                    : 'border-destructive/40 bg-destructive/10'
                            }`}
                        >
                            <CardContent className="p-4 space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <span
                                        className={`text-[11px] font-bold uppercase tracking-wider ${
                                            profit_summary.net_profit >= 0
                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                : 'text-destructive'
                                        }`}
                                    >
                                        Net Profit / (Loss)
                                    </span>
                                    <Badge
                                        variant="outline"
                                        className={`text-[10px] font-bold ${
                                            profit_summary.net_profit >= 0
                                                ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-400'
                                                : 'border-destructive/40 text-destructive'
                                        }`}
                                    >
                                        {profit_summary.net_profit >= 0 ? 'PROFIT' : 'LOSS'}
                                    </Badge>
                                </div>
                                <div
                                    className={`text-lg sm:text-xl font-black font-mono tracking-tight ${
                                        profit_summary.net_profit >= 0
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : 'text-destructive'
                                    }`}
                                >
                                    {profit_summary.net_profit > 0 ? '+' : ''}
                                    {Math.round(profit_summary.net_profit).toLocaleString()}{' '}
                                    <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                    Net margin {profit_summary.net_margin_pct.toFixed(1)}% after waste &amp; drawer audit
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Tab Navigation */}
                <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 pb-2 print:hidden">
                    {[
                        { id: 'sales', label: 'Daily Sales Performance', icon: TrendingUp },
                        { id: 'payments', label: 'Payment Channels Breakdown', icon: CreditCard },
                        { id: 'shifts', label: 'Cashier Shifts & Cash Drawer', icon: Clock },
                        { id: 'medicines', label: 'Best & Slow Moving Drugs', icon: Pill },
                        { id: 'returns', label: 'Returns & Refunds Audit', icon: RotateCcw },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    isActive
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                }`}
                            >
                                <Icon className="size-3.5" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* TAB 1: DAILY SALES PERFORMANCE */}
                {activeTab === 'sales' && (
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                            <CardTitle className="text-base font-bold flex items-center justify-between">
                                <span>Daily Sales Trends & Performance</span>
                                <Badge variant="outline" className="text-xs font-mono">
                                    {daily_trends.length} Recorded Days
                                </Badge>
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Daily breakdown of invoices, gross sales, refunds, and net revenue
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {daily_trends.length === 0 ? (
                                <div className="py-12 text-center text-xs text-muted-foreground">
                                    No sales records found for the selected period.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider font-semibold">
                                                <TableHead>Date</TableHead>
                                                <TableHead>Day</TableHead>
                                                <TableHead className="text-center">Vouchers</TableHead>
                                                <TableHead className="text-right">Gross Sales</TableHead>
                                                <TableHead className="text-right">Refunds</TableHead>
                                                <TableHead className="text-right">Net Sales</TableHead>
                                                <TableHead className="w-48">Daily Share</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {daily_trends.map((day) => {
                                                const sharePercent = Math.round((day.gross / maxDailyGross) * 100);
                                                return (
                                                    <TableRow key={day.date} className="hover:bg-muted/10">
                                                        <TableCell className="font-mono font-bold text-xs text-foreground">
                                                            {day.formatted_date}
                                                        </TableCell>
                                                        <TableCell className="text-xs text-muted-foreground">
                                                            {day.day_name}
                                                        </TableCell>
                                                        <TableCell className="text-center font-mono text-xs font-semibold">
                                                            {day.invoices}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                                                            {day.gross.toLocaleString()} MMK
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono text-xs text-amber-600 dark:text-amber-400">
                                                            {day.refunds > 0 ? `-${day.refunds.toLocaleString()} MMK` : '-'}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono font-black text-xs text-primary">
                                                            {day.net.toLocaleString()} MMK
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                                                                    <div
                                                                        className="h-full bg-primary rounded-full transition-all"
                                                                        style={{ width: `${Math.min(100, Math.max(5, sharePercent))}%` }}
                                                                    />
                                                                </div>
                                                                <span className="text-[10px] font-mono text-muted-foreground w-8 text-right">
                                                                    {sharePercent}%
                                                                </span>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* TAB 2: PAYMENT CHANNELS BREAKDOWN */}
                {activeTab === 'payments' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {payment_methods_breakdown.map((pm) => (
                                <Card key={pm.code} className="rounded-2xl border-border/80 shadow-xs">
                                    <CardContent className="p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-black text-xs">
                                                    {pm.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-xs text-foreground">{pm.name}</h3>
                                                    <span className="text-[10px] text-muted-foreground uppercase">{pm.code}</span>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="font-mono text-[11px] font-bold">
                                                {pm.percentage}%
                                            </Badge>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="text-base font-black font-mono text-foreground">
                                                {pm.amount.toLocaleString()} <span className="text-[10px] font-normal text-muted-foreground">MMK</span>
                                            </div>
                                            <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                                                <span>Transactions:</span>
                                                <strong className="text-foreground">{pm.count} orders</strong>
                                            </div>
                                        </div>

                                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                            <div
                                                className="h-full bg-primary rounded-full transition-all"
                                                style={{ width: `${pm.percentage}%` }}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Detailed Payment Breakdown Table */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                                <CardTitle className="text-base font-bold">
                                    Payment Channels Revenue Share
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Breakdown of revenue across cash and digital wallets (KPay, WavePay, Cards)
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider font-semibold">
                                            <TableHead>Payment Method</TableHead>
                                            <TableHead>Channel Code</TableHead>
                                            <TableHead className="text-center">Transactions Count</TableHead>
                                            <TableHead className="text-right">Total Revenue (MMK)</TableHead>
                                            <TableHead className="text-right">Share of Revenue</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payment_methods_breakdown.map((pm) => (
                                            <TableRow key={pm.code}>
                                                <TableCell className="font-bold text-xs text-foreground">
                                                    {pm.name}
                                                </TableCell>
                                                <TableCell className="font-mono text-xs text-muted-foreground uppercase">
                                                    {pm.code}
                                                </TableCell>
                                                <TableCell className="text-center font-mono text-xs font-semibold">
                                                    {pm.count}
                                                </TableCell>
                                                <TableCell className="text-right font-mono font-bold text-xs text-primary">
                                                    {pm.amount.toLocaleString()} MMK
                                                </TableCell>
                                                <TableCell className="text-right font-mono font-bold text-xs">
                                                    {pm.percentage}%
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* TAB 3: CASHIER SHIFTS & DRAWER RECONCILIATION */}
                {activeTab === 'shifts' && (
                    <Card className="rounded-2xl border-border/80 shadow-xs">
                        <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                    <CardTitle className="text-base font-bold">
                                        Cashier Shifts & Day-End Audit
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        Shift opening/closing times, expected cash vs actual drawer cash, and discrepancies
                                    </CardDescription>
                                </div>
                                <Link href="/shifts">
                                    <Button variant="outline" size="sm" className="h-8 rounded-xl text-xs font-semibold gap-1.5">
                                        <Clock className="size-3.5" />
                                        View Full Shifts History
                                    </Button>
                                </Link>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            {shifts_list.length === 0 ? (
                                <div className="py-12 text-center text-xs text-muted-foreground">
                                    No cashier shift records found for the selected period.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider font-semibold">
                                                <TableHead>Shift Number</TableHead>
                                                <TableHead>Cashier</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Time Opened</TableHead>
                                                <TableHead className="text-right">Starting Float</TableHead>
                                                <TableHead className="text-right">Sales Handled</TableHead>
                                                <TableHead className="text-right">Expected Cash</TableHead>
                                                <TableHead className="text-right">Actual Drawer Cash</TableHead>
                                                <TableHead className="text-right">Over / Short</TableHead>
                                                <TableHead className="text-center">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {shifts_list.map((shift) => {
                                                const shiftKey = shift.uuid || shift.id;
                                                return (
                                                    <TableRow key={shift.id} className="hover:bg-muted/10">
                                                        <TableCell className="font-mono font-bold text-xs text-primary">
                                                            {shift.shift_number}
                                                        </TableCell>
                                                        <TableCell className="font-semibold text-xs text-foreground">
                                                            {shift.cashier_name}
                                                        </TableCell>
                                                        <TableCell>
                                                            {shift.status === 'open' ? (
                                                                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-bold">
                                                                    OPEN
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="outline" className="text-muted-foreground text-[10px]">
                                                                    CLOSED
                                                                </Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                                            {shift.opened_at}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono text-xs">
                                                            {shift.starting_cash.toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                                                            {shift.total_sales.toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono text-xs">
                                                            {shift.expected_cash.toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                                                            {shift.actual_cash !== null ? shift.actual_cash.toLocaleString() : '-'}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono text-xs">
                                                            {shift.difference === null ? (
                                                                <span className="text-muted-foreground">-</span>
                                                            ) : shift.difference === 0 ? (
                                                                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                                                    Balanced (0)
                                                                </span>
                                                            ) : shift.difference > 0 ? (
                                                                <span className="text-amber-600 dark:text-amber-400 font-bold">
                                                                    +{shift.difference.toLocaleString()}
                                                                </span>
                                                            ) : (
                                                                <span className="text-destructive font-bold">
                                                                    {shift.difference.toLocaleString()}
                                                                </span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            <div className="flex items-center justify-center gap-1.5">
                                                                <Link href={`/shifts/${shiftKey}`}>
                                                                    <Button size="icon" variant="ghost" className="size-7 rounded-lg text-muted-foreground hover:text-foreground">
                                                                        <Eye className="size-3.5" />
                                                                    </Button>
                                                                </Link>
                                                                <Button
                                                                    size="icon"
                                                                    variant="ghost"
                                                                    onClick={() => window.open(`/shifts/${shiftKey}/z-report`, '_blank')}
                                                                    className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
                                                                    title="Print A4 Shift Report"
                                                                >
                                                                    <Printer className="size-3.5" />
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* TAB 4: BEST & SLOW MOVING DRUGS */}
                {activeTab === 'medicines' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Top Selling Medicines */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                                <CardTitle className="text-base font-bold flex items-center justify-between">
                                    <span>Top 10 Best-Selling Drugs</span>
                                    <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                                        Fast Velocity
                                    </Badge>
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Medicines with the highest sales volume during this period
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {top_medicines.length === 0 ? (
                                    <div className="py-8 text-center text-xs text-muted-foreground">
                                        No medicine sales recorded for this period.
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider font-semibold">
                                                <TableHead>#</TableHead>
                                                <TableHead>Medicine Name</TableHead>
                                                <TableHead>Category</TableHead>
                                                <TableHead className="text-center">Sold Qty</TableHead>
                                                <TableHead className="text-right">Revenue</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {top_medicines.map((med, idx) => (
                                                <TableRow key={med.id}>
                                                    <TableCell className="font-mono text-xs text-muted-foreground font-bold">
                                                        #{idx + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-bold text-xs text-foreground">
                                                            {med.name}
                                                        </div>
                                                        {med.barcode && (
                                                            <div className="font-mono text-[10px] text-muted-foreground">
                                                                {med.barcode}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-xs text-muted-foreground">
                                                        {med.category}
                                                    </TableCell>
                                                    <TableCell className="text-center font-mono font-bold text-xs text-primary">
                                                        {med.sold_qty} {med.unit}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                                                        {med.total_revenue.toLocaleString()} MMK
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>

                        {/* Slow-Moving / Zero Sales Medicines */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                                <CardTitle className="text-base font-bold flex items-center justify-between">
                                    <span>Slow-Moving Inventory</span>
                                    <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs">
                                        Zero Sales in Period
                                    </Badge>
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Medicines with stock on shelves but zero sales during this period
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {slow_moving_medicines.length === 0 ? (
                                    <div className="py-8 text-center text-xs text-muted-foreground">
                                        No slow-moving medicines. All stock is moving normally.
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider font-semibold">
                                                <TableHead>Medicine Name</TableHead>
                                                <TableHead>Category</TableHead>
                                                <TableHead className="text-center">Sitting Stock</TableHead>
                                                <TableHead className="text-right">Price</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {slow_moving_medicines.map((med) => (
                                                <TableRow key={med.id}>
                                                    <TableCell>
                                                        <div className="font-bold text-xs text-foreground">
                                                            {med.name}
                                                        </div>
                                                        {med.barcode && (
                                                            <div className="font-mono text-[10px] text-muted-foreground">
                                                                {med.barcode}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-xs text-muted-foreground">
                                                        {med.category}
                                                    </TableCell>
                                                    <TableCell className="text-center font-mono font-bold text-xs text-amber-600 dark:text-amber-400">
                                                        {med.current_stock} {med.unit}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono font-semibold text-xs text-foreground">
                                                        {med.selling_price.toLocaleString()} MMK
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* TAB 5: RETURNS & REFUNDS AUDIT */}
                {activeTab === 'returns' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="rounded-2xl border-border/80 shadow-xs md:col-span-1">
                            <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                                <CardTitle className="text-base font-bold">
                                    Returns Summary
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Overall returns and refunds overview
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-4 space-y-4">
                                <div className="space-y-1">
                                    <span className="text-xs text-muted-foreground block">Total Refunds:</span>
                                    <div className="text-2xl font-black font-mono text-destructive">
                                        {summary.returns_amount.toLocaleString()} MMK
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <span className="text-xs text-muted-foreground block">Return Vouchers:</span>
                                    <div className="text-lg font-bold text-foreground">
                                        {summary.returns_count} returns
                                    </div>
                                </div>
                                <Link href="/returns">
                                    <Button variant="outline" className="w-full h-9 rounded-xl text-xs font-semibold gap-1.5 mt-2">
                                        <RotateCcw className="size-3.5" />
                                        Go to Sales Returns
                                    </Button>
                                </Link>
                            </CardContent>
                        </Card>

                        <Card className="rounded-2xl border-border/80 shadow-xs md:col-span-2">
                            <CardHeader className="p-4 sm:p-5 border-b border-border/60">
                                <CardTitle className="text-base font-bold">
                                    Returns by Reason
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Breakdown by return reasons (damaged, expired, wrong dispensing, customer change of mind)
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {returns_by_reason.length === 0 ? (
                                    <div className="py-8 text-center text-xs text-muted-foreground">
                                        No returns recorded for this period.
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider font-semibold">
                                                <TableHead>Return Reason</TableHead>
                                                <TableHead className="text-center">Count</TableHead>
                                                <TableHead className="text-right">Total Refunded Amount</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {returns_by_reason.map((r) => (
                                                <TableRow key={r.reason}>
                                                    <TableCell className="font-semibold text-xs text-foreground">
                                                        {r.reason}
                                                    </TableCell>
                                                    <TableCell className="text-center font-mono text-xs font-bold">
                                                        {r.count}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono font-bold text-xs text-destructive">
                                                        {r.amount.toLocaleString()} MMK
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
