import AppLayout from '@/layouts/app-layout';
import CashierMenu from '@/layouts/cashier-menu';
import { Head, Link } from '@inertiajs/react';
import React from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Legend
} from 'recharts';

interface MonthlySale {
    month: string;
    total: number;
}

interface TopMedicine {
    name: string;
    sales: number;
}

interface LowStockMedicine {
    name: string;
    medicine_id: number;
    stock: number;
}

interface DashboardProps {
    total_sales_today: number;
    total_purchases_today: number;
    total_revenue: number;
    total_cost: number;
    daily_sales: any[];
    top_medicines: TopMedicine[];
    medicine_alerts: any[];
    // low_stock_medicines: LowStockMedicine[];
    // expired_medicines: LowStockMedicine[];
    // nearExpiryMedicines: LowStockMedicine[];
}

const Dashboard: React.FC<DashboardProps> = ({
    total_sales_today,
    total_purchases_today,
    total_revenue,
    total_cost,
    daily_sales,
    top_medicines,
    // low_stock_medicines,
    // expired_medicines,
    // nearExpiryMedicines,
    medicine_alerts,
}) => {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Head title="Cashier Dashboard" />
            <CashierMenu />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6 overflow-auto">
                {/* Summary Cards */}


                {/* Charts Section */}
                <div className="grid gap-6 md:grid-cols-2">
                    {/* Monthly Sales Chart */}
                    <div className="bg-card text-card-foreground p-6 rounded-2xl shadow-xs border border-border/80 h-[400px]">
                        <h2 className="text-lg font-bold mb-4 text-foreground">Monthly Sales</h2>
                        {daily_sales.length > 0 ? (
                            <ResponsiveContainer width="100%" height="90%">
                                <LineChart data={daily_sales} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                                    <XAxis dataKey="date" tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.7 }} />
                                    <YAxis tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.7 }} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'var(--color-card, #1f2636)',
                                            color: 'var(--color-foreground, #edf0f6)',
                                            borderRadius: '0.75rem',
                                            border: '1px solid var(--color-border, #333e54)',
                                            boxShadow: '0 8px 24px -4px rgba(0,0,0,0.3)',
                                        }}
                                        labelStyle={{ color: 'var(--color-foreground, #edf0f6)', fontWeight: 'bold' }}
                                        itemStyle={{ color: 'var(--color-primary, #a855f7)' }}
                                        formatter={(value: number) => `${Number(value).toLocaleString()} MMK`}
                                    />
                                    <Line type="monotone" dataKey="total" stroke="#0d9488" activeDot={{ r: 8 }} strokeWidth={2.5} name="Daily Sales" />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                                No monthly sales data available.
                            </div>
                        )}
                    </div>

                    {/* Top Medicines Chart */}
                    <div className="bg-card text-card-foreground p-6 rounded-2xl shadow-xs border border-border/80 h-[400px]">
                        <h2 className="text-lg font-bold mb-4 text-foreground">Top 5 Medicines</h2>
                        {top_medicines.length > 0 ? (
                            <ResponsiveContainer width="100%" height="90%">
                                <BarChart data={top_medicines} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                                    <XAxis dataKey="name" tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.7 }} />
                                    <YAxis tick={{ fill: 'currentColor', fontSize: 11, opacity: 0.7 }} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'var(--color-card, #1f2636)',
                                            color: 'var(--color-foreground, #edf0f6)',
                                            borderRadius: '0.75rem',
                                            border: '1px solid var(--color-border, #333e54)',
                                            boxShadow: '0 8px 24px -4px rgba(0,0,0,0.3)',
                                        }}
                                        labelStyle={{ color: 'var(--color-foreground, #edf0f6)', fontWeight: 'bold' }}
                                        itemStyle={{ color: 'var(--color-primary, #a855f7)' }}
                                        formatter={(value: number) => `${Number(value).toLocaleString()} MMK`}
                                    />
                                    <Legend wrapperStyle={{ paddingTop: '10px' }} />
                                    <Bar dataKey="sales" fill="#0284c7" name="Sales" radius={[5, 5, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                                No top medicines data available.
                            </div>
                        )}
                    </div>
                </div>



                <div className="bg-card text-card-foreground p-6 rounded-2xl shadow-xs border border-border/80 md:col-span-2">
                    <h2 className="text-lg font-bold mb-4 text-foreground">Medicine Alerts</h2>
                    {medicine_alerts.length > 0 ? (
                        <div className="overflow-x-auto rounded-xl border border-border/70">
                            <table className="min-w-full divide-y divide-border/60">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                            Medicine Name
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                            Current Stock
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {medicine_alerts.map((item, index) => (
                                        <tr key={index}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-foreground">
                                                {item.name}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold font-mono text-foreground">
                                                {item.current_stock ?? item.stock} units
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">
                                                <div className="space-y-1">
                                                    <span
                                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                                            item.status === 'Expired' || item.status === 'Out of Stock'
                                                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                                                : item.status === 'Near Expiry'
                                                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                                                                : 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30'
                                                        }`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                    {item.detail && (
                                                        <div className="text-[11px] text-muted-foreground font-mono">
                                                            {item.detail}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-24 text-muted-foreground">
                            No medicine alerts to display.
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};
export default Dashboard;