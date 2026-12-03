import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, Search } from 'lucide-react';
import { useState } from 'react';
import { route } from 'ziggy-js';

interface ReturnRow {
    id: number;
    return_no: string;
    total: number;
    refund_method: string;
    created_at: string;
    sale: {
        id: number;
        invoice_no: string;
        total: number;
    } | null;
    processor: {
        id: number;
        name: string;
    } | null;
}

interface PaginatedReturns {
    data: ReturnRow[];
    links: { url: string | null; label: string; active: boolean }[];
    from: number | null;
    to: number | null;
    total: number;
}

const formatMoney = (amount: number) =>
    `${new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount)} MMK`;

export default function Index({
    returns,
    filters,
}: {
    returns: PaginatedReturns;
    filters: { search?: string };
}) {
    const [search, setSearch] = useState(filters.search ?? '');

    const submitSearch = (event: React.FormEvent) => {
        event.preventDefault();

        router.get(
            route('returns.index'),
            { search },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Sales', href: '/sales' },
                { title: 'Returns', href: '/returns' },
            ]}
        >
            <Head title="Returns" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Returns &amp; Refunds
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                            Every refund issued against a shop sale, newest first.
                        </p>
                    </div>

                    <form
                        onSubmit={submitSearch}
                        className="flex w-full max-w-sm items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Return no. or invoice no."
                                className="pl-8 h-9 rounded-xl text-xs bg-card"
                            />
                        </div>
                        <Button type="submit" variant="outline" className="h-9 rounded-xl text-xs font-semibold cursor-pointer">
                            Search
                        </Button>
                    </form>
                </div>

                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                                <tr>
                                    <th className="px-4 py-3">Return no.</th>
                                    <th className="px-4 py-3">Invoice</th>
                                    <th className="px-4 py-3 text-right">
                                        Refunded
                                    </th>
                                    <th className="px-4 py-3">Method</th>
                                    <th className="px-4 py-3">Processed by</th>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {returns.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-12 text-center text-xs text-muted-foreground"
                                        >
                                            No returns recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    returns.data.map((saleReturn) => (
                                        <tr
                                            key={saleReturn.id}
                                            className="hover:bg-muted/40 transition-colors"
                                        >
                                            <td className="px-4 py-3 font-mono font-bold text-xs text-foreground">
                                                {saleReturn.return_no}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                                {saleReturn.sale?.invoice_no ??
                                                    '—'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-black font-mono text-xs text-emerald-600 dark:text-emerald-400">
                                                {formatMoney(
                                                    saleReturn.total,
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-xs capitalize text-foreground">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-foreground border border-border/60">
                                                    {saleReturn.refund_method}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-foreground">
                                                {saleReturn.processor?.name ??
                                                    'N/A'}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {saleReturn.created_at}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    asChild
                                                    className="h-8 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                                >
                                                    <Link
                                                        href={route(
                                                            'returns.show',
                                                            saleReturn.id,
                                                        )}
                                                    >
                                                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                                                        View
                                                    </Link>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3 text-xs text-muted-foreground bg-muted/20">
                        <span>
                            {returns.total === 0
                                ? 'No results'
                                : `Showing ${returns.from}–${returns.to} of ${returns.total}`}
                        </span>

                        <div className="flex flex-wrap items-center gap-1">
                            {returns.links.map((link, index) =>
                                link.url ? (
                                    <Link
                                        key={index}
                                        href={link.url}
                                        preserveScroll
                                        className={`rounded-lg border px-3 py-1 text-xs font-semibold transition-all ${
                                            link.active
                                                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                                : 'bg-card text-foreground border-border/80 hover:bg-muted'
                                        }`}
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ) : (
                                    <span
                                        key={index}
                                        className="rounded-lg border border-border/40 px-3 py-1 text-xs opacity-40 text-muted-foreground"
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ),
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
