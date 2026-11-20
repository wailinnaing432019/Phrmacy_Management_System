import React from 'react';
import { Head } from '@inertiajs/react';
import { DataTable } from './data-table';
import { columns, Sale } from './columns';
import CashierMenu from '@/layouts/cashier-menu';
import { ShoppingCart } from 'lucide-react';

interface SalePagination {
    data: Sale[];
    prev_page_url?: string | null;
    next_page_url?: string | null;
    total?: number;
    current_page?: number;
}

export default function Index({
    sales,
    filters,
}: {
    sales: SalePagination;
    filters?: any;
}) {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Head title="Sale Records" />
            <CashierMenu />

            <main className="flex-1 p-4 sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
                        <div className="flex items-center gap-3">
                            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-2xs shrink-0">
                                <ShoppingCart className="size-5" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                                    Sale Records
                                </h1>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Browse, search, and audit customer checkout sales and invoice receipts.
                                </p>
                            </div>
                        </div>

                        {sales?.total !== undefined && (
                            <div className="flex items-center gap-2 self-start sm:self-auto">
                                <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/20">
                                    {sales.total} Total Invoices
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Sales Data Table */}
                    <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-xs">
                        <DataTable
                            columns={columns}
                            nextpageurl={sales.next_page_url}
                            prevpageurl={sales.prev_page_url}
                            data={sales.data || []}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}
