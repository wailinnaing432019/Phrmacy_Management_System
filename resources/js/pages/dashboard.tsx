import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertCircle,
    AlertOctagon,
    AlertTriangle,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    BarChart3,
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    Download,
    Eye,
    Package,
    Pill,
    Plus,
    Receipt,
    RotateCcw,
    ShieldAlert,
    ShieldCheck,
    ShoppingBag,
    TrendingDown,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface TopMedicine {
    name: string;
    category?: string;
    sold_qty?: number;
    sales: number;
}

interface MedicineAlert {
    medicine_id: number;
    name: string;
    stock: number;
    current_stock?: number;
    detail?: string;
    status: 'Expired' | 'Near Expiry' | 'Low Stock' | string;
}

interface RecentSale {
    id: number;
    invoice_no: string;
    cashier_name: string;
    payment_method: string;
    total: number;
    items_count: number;
    created_at: string;
    time_ago: string;
}

interface ActiveShift {
    id: number;
    uuid?: string;
    shift_number: string;
    cashier_name: string;
    opened_at: string;
    opened_at_date: string;
    duration: string;
    starting_cash: number;
    drawer_cash: number;
    total_sales: number;
    transaction_count: number;
}

interface PaymentChannel {
    name: string;
    code: string;
    amount: number;
    count: number;
    percentage: number;
}

interface PaymentSplit {
    cash_total: number;
    cash_percentage: number;
    digital_total: number;
    digital_percentage: number;
    total_payment: number;
    channels: PaymentChannel[];
}

interface InventoryHealth {
    expired_count: number;
    near_expiry_count: number;
    low_stock_count: number;
    out_of_stock_count: number;
}

interface DashboardProps {
    period_sales?: number;
    period_refunds?: number;
    period_net_sales?: number;
    period_orders_count?: number;
    period_items_sold?: number;
    period_purchases?: number;
    period_avg_voucher?: number;
    lifetime_revenue?: number;
    lifetime_cost?: number;

    total_sales_today?: number;
    total_purchases_today?: number;
    total_revenue?: number;
    total_cost?: number;

    active_shift?: ActiveShift | null;
    payment_split?: PaymentSplit;
    recent_sales?: RecentSale[];
    daily_sales: { day: number; date: string; day_name?: string; total: number; orders?: number }[];
    top_medicines: TopMedicine[];
    inventory_health?: InventoryHealth;
    medicine_alerts: MedicineAlert[];

    filters?: {
        period: string;
        start_date: string;
        end_date: string;
    };
}

export default function Dashboard({
    period_sales = 0,
    period_refunds = 0,
    period_net_sales = 0,
    period_orders_count = 0,
    period_items_sold = 0,
    period_purchases = 0,
    period_avg_voucher = 0,
    lifetime_revenue = 0,
    lifetime_cost = 0,

    total_sales_today = 0,
    total_purchases_today = 0,
    total_revenue = 0,
    total_cost = 0,

    active_shift = null,
    payment_split = {
        cash_total: 0,
        cash_percentage: 0,
        digital_total: 0,
        digital_percentage: 0,
        total_payment: 0,
        channels: [],
    },
    recent_sales = [],
    daily_sales = [],
    top_medicines = [],
    inventory_health = {
        expired_count: 0,
        near_expiry_count: 0,
        low_stock_count: 0,
        out_of_stock_count: 0,
    },
    medicine_alerts = [],

    filters = {
        period: 'this_month',
        start_date: '',
        end_date: '',
    },
}: DashboardProps) {
    const { auth } = usePage<SharedData>().props;
    const userName = auth?.user?.name || 'Administrator';

    const [period, setPeriod] = useState<string>(filters?.period || 'this_month');
    const [startDate, setStartDate] = useState<string>(filters?.start_date || '');
    const [endDate, setEndDate] = useState<string>(filters?.end_date || '');

    const formattedToday = useMemo(() => {
        return new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    }, []);

    const applyFilter = (newPeriod?: string) => {
        const p = newPeriod ?? period;

        router.get(
            '/dashboard',
            {
                period: p,
                start_date: p === 'custom' ? startDate : undefined,
                end_date: p === 'custom' ? endDate : undefined,
            },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handlePeriodChange = (val: string) => {
        setPeriod(val);
        applyFilter(val);
    };

    const handleApplyCustomDates = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilter('custom');
    };

    const exportUrl = `/dashboard/export?period=${period}${
        period === 'custom' ? `&start_date=${startDate}&end_date=${endDate}` : ''
    }`;

    // Period KPI metrics
    const effectiveSales = period_sales || total_sales_today;
    const effectiveNetSales = period_net_sales || effectiveSales;
    const effectivePurchases = period_purchases || total_purchases_today;

    const renderAlertBadge = (status: string) => {
        switch (status) {
            case 'Expired':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400">
                        <AlertOctagon className="size-3.5" />
                        Expired
                    </span>
                );
            case 'Near Expiry':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
                        <Clock className="size-3.5" />
                        Near Expiry
                    </span>
                );
            case 'Low Stock':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-400">
                        <TrendingDown className="size-3.5" />
                        Low Stock
                    </span>
                );
            case 'Out of Stock':
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300">
                        <AlertOctagon className="size-3.5" />
                        Out of Stock
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                        {status}
                    </span>
                );
        }
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Dashboard', href: '/dashboard' }]}>
            <Head title="Pharmacy Operational Dashboard" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6 md:gap-8">
                {/* Hero Header Section */}
                <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 shadow-sm">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                    <Activity className="size-3 text-primary" />
                                    Live Pharmacy Operations
                                </span>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Calendar className="size-3.5" />
                                    <span>{formattedToday}</span>
                                </div>
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                Welcome back, {userName}
                            </h1>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                                Real-time counter status, sales telemetry, cashier drawer tracking, and inventory health.
                            </p>
                        </div>

                        {/* Quick Navigation Buttons (Management Only) */}
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href="/medicines/create"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/30 hover:bg-primary/90 transition-all cursor-pointer"
                            >
                                <Plus className="size-3.5" />
                                <span>Add Medicine</span>
                            </Link>

                            <Link
                                href="/shifts"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs hover:bg-accent transition-all cursor-pointer"
                            >
                                <Clock className="size-3.5 text-primary" />
                                <span>Cashier Shifts</span>
                            </Link>

                            <Link
                                href="/reports"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs hover:bg-accent transition-all cursor-pointer"
                            >
                                <BarChart3 className="size-3.5 text-primary" />
                                <span>Reports & Analytics</span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Filter & Export Bar (Current Month Default + Presets + Excel Export) */}
                <Card className="rounded-2xl border-border/80 shadow-xs">
                    <CardContent className="p-4 sm:p-5 flex flex-col gap-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            {/* Period Quick Presets */}
                            <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                    { key: 'today', label: 'Today' },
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

                            {/* Export to Excel / CSV */}
                            <div className="flex items-center gap-2">
                                <a href={exportUrl}>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-8 rounded-xl text-xs font-semibold gap-1.5 shadow-xs cursor-pointer border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                                    >
                                        <Download className="size-3.5" />
                                        <span>Export Excel (.xlsx)</span>
                                    </Button>
                                </a>
                            </div>
                        </div>

                        {/* Custom Date Form (Shown when custom is selected) */}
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
                                    Apply Range
                                </Button>
                            </form>
                        )}

                        <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
                            <span>
                                Active Filter Window:{' '}
                                <strong className="text-foreground font-mono">
                                    {filters.start_date || 'Current Month'} ~ {filters.end_date || 'Today'}
                                </strong>
                            </span>
                            <span className="text-[11px] text-muted-foreground hidden sm:inline">
                                Default: Current Month
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Top Row: Operational Reality (Live Shift Counter & Inventory Health Badges) */}
                <div className="grid gap-4 lg:grid-cols-3">
                    {/* 1. Live Cashier Shift Status */}
                    <Card className="rounded-2xl border-border/80 shadow-xs lg:col-span-1">
                        <CardHeader className="p-4 border-b border-border/60 pb-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                        <Clock className="size-4" />
                                    </div>
                                    <CardTitle className="text-sm font-bold">Counter & Cashier Shift</CardTitle>
                                </div>
                                {active_shift ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                        <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                                        ACTIVE
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground">
                                        NO SHIFT
                                    </span>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-3">
                            {active_shift ? (
                                <>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">On-Duty Cashier:</span>
                                        <span className="text-xs font-bold text-foreground">
                                            {active_shift.cashier_name}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">Shift Number:</span>
                                        <span className="font-mono text-xs font-bold text-primary">
                                            {active_shift.shift_number}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">Started:</span>
                                        <span className="text-xs text-muted-foreground">
                                            {active_shift.opened_at} ({active_shift.duration})
                                        </span>
                                    </div>

                                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 flex items-center justify-between">
                                        <div>
                                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                                Live Drawer Cash
                                            </span>
                                            <div className="text-base font-black font-mono text-primary">
                                                {active_shift.drawer_cash.toLocaleString()} MMK
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] text-muted-foreground block">Vouchers:</span>
                                            <span className="text-xs font-bold font-mono">
                                                {active_shift.transaction_count} bills
                                            </span>
                                        </div>
                                    </div>

                                    <Link href={`/shifts/${active_shift.uuid || active_shift.id}`} className="block">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full h-8 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
                                        >
                                            <Eye className="size-3" />
                                            Inspect Shift Drawer
                                        </Button>
                                    </Link>
                                </>
                            ) : (
                                <div className="space-y-3 py-2 text-center">
                                    <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 mx-auto">
                                        <AlertCircle className="size-5" />
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        No active cashier shift is currently running on the counter terminal.
                                    </p>
                                    <Link href="/shifts" className="block">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full h-8 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
                                        >
                                            <Clock className="size-3.5 mr-1.5" />
                                            Manage Cashier Shifts
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* 2. Pharmacy Inventory Health Triage */}
                    <Card className="rounded-2xl border-border/80 shadow-xs lg:col-span-2">
                        <CardHeader className="p-4 border-b border-border/60 pb-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600">
                                        <ShieldAlert className="size-4" />
                                    </div>
                                    <CardTitle className="text-sm font-bold">Inventory Clinical Triage</CardTitle>
                                </div>
                                <Link href="/inventory/expiry">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs font-semibold text-primary gap-1">
                                        <span>Manage Expiry</span>
                                        <ArrowRight className="size-3" />
                                    </Button>
                                </Link>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {/* Expired */}
                                <Link href="/inventory/expiry">
                                    <div className="p-3 rounded-xl border border-rose-500/25 bg-rose-500/5 hover:bg-rose-500/10 transition-colors cursor-pointer space-y-1">
                                        <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Expired Batches</span>
                                            <AlertOctagon className="size-3.5" />
                                        </div>
                                        <div className="text-xl font-black font-mono text-rose-700 dark:text-rose-400">
                                            {inventory_health.expired_count}
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">Dispose urgently</span>
                                    </div>
                                </Link>

                                {/* Near Expiry */}
                                <Link href="/inventory/expiry">
                                    <div className="p-3 rounded-xl border border-amber-500/25 bg-amber-500/5 hover:bg-amber-500/10 transition-colors cursor-pointer space-y-1">
                                        <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Near Expiry</span>
                                            <Clock className="size-3.5" />
                                        </div>
                                        <div className="text-xl font-black font-mono text-amber-700 dark:text-amber-400">
                                            {inventory_health.near_expiry_count}
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">Within 30 days</span>
                                    </div>
                                </Link>

                                {/* Low Stock */}
                                <Link href="/medicines">
                                    <div className="p-3 rounded-xl border border-orange-500/25 bg-orange-500/5 hover:bg-orange-500/10 transition-colors cursor-pointer space-y-1">
                                        <div className="flex items-center justify-between text-orange-600 dark:text-orange-400">
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Low Stock</span>
                                            <TrendingDown className="size-3.5" />
                                        </div>
                                        <div className="text-xl font-black font-mono text-orange-700 dark:text-orange-400">
                                            {inventory_health.low_stock_count}
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">Below reorder limit</span>
                                    </div>
                                </Link>

                                {/* Out of Stock */}
                                <Link href="/medicines">
                                    <div className="p-3 rounded-xl border border-slate-500/25 bg-slate-500/5 hover:bg-slate-500/10 transition-colors cursor-pointer space-y-1">
                                        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Out of Stock</span>
                                            <Package className="size-3.5" />
                                        </div>
                                        <div className="text-xl font-black font-mono text-foreground">
                                            {inventory_health.out_of_stock_count}
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">Re-order from vendor</span>
                                    </div>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Core Period Financial KPIs (4 Cards) */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Period Sales */}
                    <Card className="rounded-2xl border-border/80 shadow-xs border-t-3 border-t-primary">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-bold uppercase tracking-wider">Period Revenue</span>
                                <DollarSign className="size-4 text-primary" />
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono text-foreground">
                                {effectiveSales.toLocaleString()}{' '}
                                <span className="text-xs font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground flex justify-between">
                                <span>{period_orders_count} Invoices</span>
                                <span>Avg: {Math.round(period_avg_voucher).toLocaleString()} MMK</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Net Sales */}
                    <Card className="rounded-2xl border-border/80 shadow-xs border-t-3 border-t-emerald-500">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                                <span className="text-[11px] font-bold uppercase tracking-wider">Net Sales</span>
                                <TrendingUp className="size-4" />
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                                {effectiveNetSales.toLocaleString()}{' '}
                                <span className="text-xs font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {period_refunds > 0 ? `-${period_refunds.toLocaleString()} MMK refunds` : 'Zero returns recorded'}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Units Sold */}
                    <Card className="rounded-2xl border-border/80 shadow-xs border-t-3 border-t-indigo-500">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-bold uppercase tracking-wider">Dispensed Units</span>
                                <Pill className="size-4 text-indigo-500" />
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono text-foreground">
                                {period_items_sold.toLocaleString()}{' '}
                                <span className="text-xs font-normal text-muted-foreground">Units</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                Total medicine items sold
                            </div>
                        </CardContent>
                    </Card>

                    {/* Period Purchases */}
                    <Card className="rounded-2xl border-border/80 shadow-xs border-t-3 border-t-sky-500">
                        <CardContent className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-bold uppercase tracking-wider">Procurement Cost</span>
                                <ShoppingBag className="size-4 text-sky-500" />
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono text-foreground">
                                {effectivePurchases.toLocaleString()}{' '}
                                <span className="text-xs font-normal text-muted-foreground">MMK</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                Stock replenishment expense
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Middle Row: Charts & Payment Channel Split */}
                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Daily Sales Velocity Area Chart (2 Cols) */}
                    <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs lg:col-span-2">
                        <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
                            <div>
                                <h2 className="text-base font-bold text-foreground">Sales Velocity</h2>
                                <p className="text-xs text-muted-foreground">
                                    Daily revenue performance for the active filter window
                                </p>
                            </div>
                            <Badge variant="outline" className="text-xs font-mono">
                                {daily_sales.length} Days
                            </Badge>
                        </div>

                        <div className="h-[280px] w-full pt-2">
                            {daily_sales.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart
                                        data={daily_sales}
                                        margin={{ top: 10, right: 15, left: 0, bottom: 0 }}
                                    >
                                        <defs>
                                            <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#7700a0" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#7700a0" stopOpacity={0.0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                                        <XAxis
                                            dataKey="date"
                                            tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.6 }}
                                            tickLine={false}
                                            axisLine={{ stroke: 'currentColor', opacity: 0.15 }}
                                        />
                                        <YAxis
                                            tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.6 }}
                                            tickLine={false}
                                            axisLine={{ stroke: 'currentColor', opacity: 0.15 }}
                                            tickFormatter={(val) => `${Number(val) / 1000}k`}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--color-card, #1f2636)',
                                                borderRadius: '0.75rem',
                                                border: '1px solid var(--color-border, #333e54)',
                                                boxShadow: '0 8px 24px -4px rgba(0, 0, 0, 0.3)',
                                                padding: '8px 12px',
                                            }}
                                            labelStyle={{ fontWeight: 700, color: 'var(--color-foreground, #edf0f6)', marginBottom: 4 }}
                                            itemStyle={{ color: 'var(--color-primary, #a855f7)', fontWeight: 600 }}
                                            formatter={(value: number) => [`${Number(value).toLocaleString()} MMK`, 'Revenue']}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="total"
                                            stroke="#7700a0"
                                            strokeWidth={2.5}
                                            fillOpacity={1}
                                            fill="url(#salesGradient)"
                                            activeDot={{ r: 5, fill: '#7700a0', stroke: '#fff', strokeWidth: 2 }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center text-center text-sm text-muted-foreground">
                                    <ShoppingBag className="size-8 stroke-[1.5] text-muted-foreground/40 mb-2" />
                                    <span>No daily sales recorded for this timeframe.</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Payment Channel Reality (Cash vs Digital Wallets Split) (1 Col) */}
                    <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs lg:col-span-1">
                        <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
                            <div>
                                <h2 className="text-base font-bold text-foreground">Payment Channels</h2>
                                <p className="text-xs text-muted-foreground">Cash vs Digital Wallets (KPay, Wave)</p>
                            </div>
                            <CreditCard className="size-4 text-primary" />
                        </div>

                        <div className="space-y-4 flex-1 flex flex-col justify-between">
                            {/* Cash vs Digital Ratio Progress Bar */}
                            <div className="space-y-2">
                                <div className="flex justify-between text-xs font-bold">
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                        Cash ({payment_split.cash_percentage}%)
                                    </span>
                                    <span className="text-primary">
                                        Digital ({payment_split.digital_percentage}%)
                                    </span>
                                </div>
                                <div className="h-3 w-full rounded-full bg-primary/20 overflow-hidden flex">
                                    <div
                                        className="h-full bg-emerald-500 transition-all"
                                        style={{ width: `${payment_split.cash_percentage}%` }}
                                    />
                                    <div
                                        className="h-full bg-primary transition-all"
                                        style={{ width: `${payment_split.digital_percentage}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-[11px] font-mono text-muted-foreground pt-0.5">
                                    <span>{payment_split.cash_total.toLocaleString()} MMK</span>
                                    <span>{payment_split.digital_total.toLocaleString()} MMK</span>
                                </div>
                            </div>

                            {/* Payment Channels List */}
                            <div className="space-y-2 pt-2 border-t border-border/60">
                                {payment_split.channels.length === 0 ? (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        No transactions in this period.
                                    </div>
                                ) : (
                                    payment_split.channels.map((ch) => (
                                        <div key={ch.code} className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="size-2 rounded-full bg-primary" />
                                                <span className="font-semibold text-foreground">{ch.name}</span>
                                            </div>
                                            <div className="text-right font-mono">
                                                <span className="font-bold text-foreground">{ch.amount.toLocaleString()} MMK</span>{' '}
                                                <span className="text-[10px] text-muted-foreground">({ch.percentage}%)</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Row: Live Recent Vouchers & Top Selling Medicines */}
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Live Recent Transactions Feed */}
                    <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                        <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2">
                                <Receipt className="size-4 text-primary" />
                                <div>
                                    <h2 className="text-base font-bold text-foreground">Recent Sales Activity</h2>
                                    <p className="text-xs text-muted-foreground">Latest invoices dispensed at the counter</p>
                                </div>
                            </div>
                            <Link href="/sales">
                                <Button variant="ghost" size="sm" className="h-7 text-xs font-semibold text-primary gap-1">
                                    <span>All Sales</span>
                                    <ArrowRight className="size-3" />
                                </Button>
                            </Link>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recent_sales.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    No recent sales recorded.
                                </div>
                            ) : (
                                recent_sales.map((sale) => (
                                    <div key={sale.id} className="py-2.5 flex items-center justify-between hover:bg-muted/30 px-2 rounded-xl transition-colors">
                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-xs text-primary">
                                                    {sale.invoice_no}
                                                </span>
                                                <Badge variant="outline" className="text-[10px] uppercase font-bold py-0">
                                                    {sale.payment_method}
                                                </Badge>
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                By {sale.cashier_name} &bull; {sale.time_ago} ({sale.created_at})
                                            </div>
                                        </div>
                                        <div className="text-right flex items-center gap-2.5">
                                            <span className="font-mono font-black text-sm text-foreground">
                                                {sale.total.toLocaleString()} MMK
                                            </span>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                onClick={() => window.open(`/pos/invoice/${sale.id}`, '_blank')}
                                                className="size-7 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                                            >
                                                <Eye className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Top 5 Medicines */}
                    <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                        <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2">
                                <Pill className="size-4 text-sky-600" />
                                <div>
                                    <h2 className="text-base font-bold text-foreground">Top-Selling Medicines</h2>
                                    <p className="text-xs text-muted-foreground">Highest revenue medicines in this period</p>
                                </div>
                            </div>
                            <Link href="/medicines">
                                <Button variant="ghost" size="sm" className="h-7 text-xs font-semibold text-primary gap-1">
                                    <span>Catalog</span>
                                    <ArrowRight className="size-3" />
                                </Button>
                            </Link>
                        </div>

                        <div className="divide-y divide-border/60">
                            {top_medicines.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    No medicine sales recorded for this period.
                                </div>
                            ) : (
                                top_medicines.map((med, idx) => (
                                    <div key={idx} className="py-2.5 flex items-center justify-between hover:bg-muted/30 px-2 rounded-xl transition-colors">
                                        <div className="flex items-center gap-3">
                                            <span className="font-mono text-xs font-bold text-muted-foreground">
                                                #{idx + 1}
                                            </span>
                                            <div>
                                                <div className="font-bold text-xs text-foreground">{med.name}</div>
                                                <div className="text-[11px] text-muted-foreground">
                                                    {med.category || 'General'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-mono font-bold text-xs text-primary">
                                                {med.sales.toLocaleString()} MMK
                                            </div>
                                            {med.sold_qty !== undefined && (
                                                <div className="text-[11px] text-muted-foreground">
                                                    {med.sold_qty} units sold
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Medicine Alerts Table */}
                <div className="flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <AlertTriangle className="size-4.5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-foreground">
                                    Inventory Alerts & Expiry Watchlist
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Medicines requiring urgent restock, batch rotation, or disposal
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Link
                                href="/inventory/expiry"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/20 bg-primary/5 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
                            >
                                <ShieldAlert className="size-3.5" />
                                <span>Manage Waste & Expiry</span>
                            </Link>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-semibold text-foreground">
                                <span>{medicine_alerts.length}</span>
                                <span className="text-muted-foreground">Alerts</span>
                            </span>
                        </div>
                    </div>

                    {medicine_alerts.length > 0 ? (
                        <div className="overflow-x-auto rounded-xl border border-border/70">
                            <table className="min-w-full divide-y divide-border text-sm">
                                <thead className="bg-muted/50 font-semibold text-muted-foreground text-xs uppercase tracking-wider">
                                    <tr>
                                        <th scope="col" className="px-5 py-3.5 text-left">
                                            Medicine
                                        </th>
                                        <th scope="col" className="px-5 py-3.5 text-left">
                                            Current Sellable Stock
                                        </th>
                                        <th scope="col" className="px-5 py-3.5 text-left">
                                            Alert Status &amp; Reason
                                        </th>
                                        <th scope="col" className="px-5 py-3.5 text-right">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60 bg-card">
                                    {medicine_alerts.map((item, index) => (
                                        <tr
                                            key={index}
                                            className="transition-colors hover:bg-muted/40"
                                        >
                                            <td className="px-5 py-3.5 font-medium text-foreground">
                                                <Link
                                                    href={route('medicines.show', item.medicine_id)}
                                                    className="inline-flex items-center gap-2 hover:text-primary font-semibold"
                                                >
                                                    <Pill className="size-3.5 text-primary" />
                                                    <span>{item.name}</span>
                                                </Link>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-mono font-bold ${
                                                    (item.current_stock ?? item.stock) > 0
                                                        ? 'bg-muted text-foreground'
                                                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                                                }`}>
                                                    {item.current_stock ?? item.stock} units
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="space-y-1">
                                                    <div>{renderAlertBadge(item.status)}</div>
                                                    {item.detail && (
                                                        <div className="text-[11px] text-muted-foreground font-mono">
                                                            {item.detail}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <Link
                                                    href={route('medicines.show', item.medicine_id)}
                                                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10"
                                                >
                                                    <span>Inspect</span>
                                                    <ArrowRight className="size-3" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3 border border-emerald-500/20">
                                <ShieldCheck className="size-6" />
                            </div>
                            <h3 className="text-base font-bold text-foreground">All Inventory Healthy</h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                                There are currently no expired items, near-expiry batches, or low-stock medicines in the system.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
