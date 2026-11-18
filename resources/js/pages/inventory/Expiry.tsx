import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    Calendar,
    Clock,
    DollarSign,
    Filter,
    PackageX,
    Search,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Medicines', href: '/medicines' },
    { title: 'Expiry Watchlist & Waste', href: '/inventory/expiry' },
];

type BatchRow = {
    id: number;
    batch_no: string;
    medicine_id: number;
    medicine_name: string;
    medicine_barcode: string | null;
    category_name: string;
    qty: number;
    sold_qty: number;
    available_qty: number;
    unit_price: number;
    mfd_date: string | null;
    exp_date: string | null;
    days_until_expiry: number | null;
    is_expired: boolean;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type ExpiryProps = {
    batches: {
        data: BatchRow[];
        links: PaginationLink[];
        total: number;
        current_page: number;
    };
    counts: {
        expired: number;
        within_30: number;
        within_60: number;
        within_90: number;
    };
    filter: string;
    search: string | null;
};

export default function Expiry({ batches, counts, filter, search }: ExpiryProps) {
    const [searchTerm, setSearchTerm] = useState(search ?? '');
    const [selectedBatch, setSelectedBatch] = useState<BatchRow | null>(null);
    const [isWasteDialogOpen, setIsWasteDialogOpen] = useState(false);

    const wasteForm = useForm({
        quantity: 1,
        reason: 'expired',
        note: '',
    });

    const handleFilterChange = (newFilter: string) => {
        router.get(
            '/inventory/expiry',
            {
                filter: newFilter,
                search: searchTerm || undefined,
            },
            { preserveState: true },
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/inventory/expiry',
            {
                filter,
                search: searchTerm || undefined,
            },
            { preserveState: true },
        );
    };

    const openWasteDialog = (batch: BatchRow) => {
        setSelectedBatch(batch);
        wasteForm.setData({
            quantity: batch.available_qty,
            reason: batch.is_expired ? 'expired' : 'damaged',
            note: '',
        });
        setIsWasteDialogOpen(true);
    };

    const submitWaste: FormEventHandler = (e) => {
        e.preventDefault();
        if (!selectedBatch) return;

        wasteForm.post(`/purchased-items/${selectedBatch.id}/waste`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Successfully written off ${wasteForm.data.quantity} units from batch ${selectedBatch.batch_no}`);
                setIsWasteDialogOpen(false);
                setSelectedBatch(null);
            },
            onError: (errs) => {
                const msg = Object.values(errs)[0] || 'Failed to record waste write-off';
                toast.error(String(msg));
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Expiry Watchlist & Waste Management" />

            <div className="flex flex-col gap-6 p-4 sm:p-6 max-w-7xl mx-auto w-full">
                {/* Header Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                            <ShieldAlert className="size-6 text-primary" />
                            <span>Expiry Watchlist & Waste Disposal</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Track near-expiry batches, safeguard FEFO rotation, and safely write off damaged or expired stock.
                        </p>
                    </div>
                </div>

                {/* KPI Metrics Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Expired */}
                    <Card
                        className={`cursor-pointer transition-all border ${
                            filter === 'expired'
                                ? 'border-destructive bg-destructive/5 ring-2 ring-destructive/20'
                                : 'hover:border-destructive/40'
                        }`}
                        onClick={() => handleFilterChange('expired')}
                    >
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                                <span>Expired Batches</span>
                                <AlertCircle className="size-4 text-destructive" />
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                            <div className="text-2xl font-black text-destructive">{counts.expired}</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Immediate write-off required</p>
                        </CardContent>
                    </Card>

                    {/* Within 30 Days */}
                    <Card
                        className={`cursor-pointer transition-all border ${
                            filter === '30_days'
                                ? 'border-amber-500 bg-amber-500/5 ring-2 ring-amber-500/20'
                                : 'hover:border-amber-500/40'
                        }`}
                        onClick={() => handleFilterChange('30_days')}
                    >
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                                <span>Expiring ≤ 30 Days</span>
                                <Clock className="size-4 text-amber-500" />
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                            <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{counts.within_30}</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Priority FEFO dispatch</p>
                        </CardContent>
                    </Card>

                    {/* Within 60 Days */}
                    <Card
                        className={`cursor-pointer transition-all border ${
                            filter === '60_days'
                                ? 'border-yellow-500 bg-yellow-500/5 ring-2 ring-yellow-500/20'
                                : 'hover:border-yellow-500/40'
                        }`}
                        onClick={() => handleFilterChange('60_days')}
                    >
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                                <span>Expiring ≤ 60 Days</span>
                                <Calendar className="size-4 text-yellow-600" />
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                            <div className="text-2xl font-black text-yellow-600 dark:text-yellow-400">{counts.within_60}</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Monitor sales velocity</p>
                        </CardContent>
                    </Card>

                    {/* Within 90 Days */}
                    <Card
                        className={`cursor-pointer transition-all border ${
                            filter === '90_days'
                                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                : 'hover:border-primary/40'
                        }`}
                        onClick={() => handleFilterChange('90_days')}
                    >
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                                <span>Expiring ≤ 90 Days</span>
                                <AlertTriangle className="size-4 text-primary" />
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                            <div className="text-2xl font-black text-primary">{counts.within_90}</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Quarterly inventory watch</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border">
                    {/* Filter Pills */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: '30_days', label: '≤ 30 Days' },
                            { key: '60_days', label: '≤ 60 Days' },
                            { key: '90_days', label: '≤ 90 Days' },
                            { key: 'expired', label: 'Expired' },
                            { key: 'all_active', label: 'All Active Batches' },
                        ].map((tab) => (
                            <Button
                                key={tab.key}
                                type="button"
                                size="sm"
                                variant={filter === tab.key ? 'default' : 'ghost'}
                                onClick={() => handleFilterChange(tab.key)}
                                className="h-8 text-xs rounded-lg"
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </div>

                    {/* Search Input */}
                    <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                            placeholder="Search medicine name or barcode..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-9 pl-9 text-xs rounded-lg"
                        />
                    </form>
                </div>

                {/* Batches Table */}
                <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
                    <Table>
                        <TableHeader className="bg-muted/50">
                            <TableRow>
                                <TableHead className="w-28 font-mono">Batch No</TableHead>
                                <TableHead>Medicine & Category</TableHead>
                                <TableHead className="w-36">Expiry Date</TableHead>
                                <TableHead className="w-32">Status</TableHead>
                                <TableHead className="w-28 text-right">Available Qty</TableHead>
                                <TableHead className="w-32 text-right">Batch Value</TableHead>
                                <TableHead className="w-32 text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-border/60">
                            {batches.data.length > 0 ? (
                                batches.data.map((batch) => {
                                    const totalValue = batch.available_qty * batch.unit_price;

                                    return (
                                        <TableRow key={batch.id} className="hover:bg-muted/30 transition-colors">
                                            {/* Batch Number */}
                                            <TableCell className="font-mono font-bold text-xs">
                                                {batch.batch_no}
                                            </TableCell>

                                            {/* Medicine Name & Category */}
                                            <TableCell>
                                                <div className="space-y-0.5">
                                                    <span className="font-semibold text-sm text-foreground">
                                                        {batch.medicine_name}
                                                    </span>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <span className="px-1.5 py-0.2 rounded bg-muted text-[10px]">
                                                            {batch.category_name}
                                                        </span>
                                                        {batch.medicine_barcode && (
                                                            <span className="font-mono text-[10px]">
                                                                {batch.medicine_barcode}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* Expiry Date */}
                                            <TableCell className="font-mono text-xs">
                                                {batch.exp_date || 'No Expiry'}
                                            </TableCell>

                                            {/* Status Badge */}
                                            <TableCell>
                                                {batch.is_expired ? (
                                                    <Badge variant="destructive" className="text-[10px] font-semibold">
                                                        Expired
                                                    </Badge>
                                                ) : batch.days_until_expiry !== null && batch.days_until_expiry <= 30 ? (
                                                    <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[10px] font-semibold">
                                                        {batch.days_until_expiry} days left
                                                    </Badge>
                                                ) : batch.days_until_expiry !== null && batch.days_until_expiry <= 60 ? (
                                                    <Badge className="bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border border-yellow-500/30 text-[10px] font-semibold">
                                                        {batch.days_until_expiry} days left
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="text-[10px]">
                                                        {batch.days_until_expiry ? `${batch.days_until_expiry} days` : 'Healthy'}
                                                    </Badge>
                                                )}
                                            </TableCell>

                                            {/* Available Quantity */}
                                            <TableCell className="text-right font-mono font-bold text-sm">
                                                {batch.available_qty}
                                            </TableCell>

                                            {/* Batch Cost Value */}
                                            <TableCell className="text-right font-mono text-xs text-muted-foreground">
                                                {totalValue.toLocaleString()} MMK
                                            </TableCell>

                                            {/* Action: Write Off */}
                                            <TableCell className="text-right">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => openWasteDialog(batch)}
                                                    className="h-8 gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30 rounded-lg"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                    <span>Write Off</span>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-36 text-center text-muted-foreground">
                                        <div className="flex flex-col items-center justify-center gap-1">
                                            <PackageX className="size-8 text-muted-foreground/40 mb-1" />
                                            <p className="font-semibold text-sm">No batches match this filter</p>
                                            <p className="text-xs">All inventory batches are within healthy expiration dates.</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Waste Write-Off Dialog */}
            <Dialog open={isWasteDialogOpen} onOpenChange={setIsWasteDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <Trash2 className="size-5" />
                            <span>Dispose & Write Off Stock</span>
                        </DialogTitle>
                        <DialogDescription>
                            Deduct damaged, broken, or expired stock from batch{' '}
                            <strong>{selectedBatch?.batch_no}</strong> ({selectedBatch?.medicine_name}).
                            This action is permanent and records a waste ledger entry.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitWaste} className="space-y-4 pt-2">
                        {/* Quantity to write off */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="waste-qty" className="text-xs font-semibold">
                                    Quantity to Write Off
                                </Label>
                                <span className="text-[11px] text-muted-foreground">
                                    Available: <strong>{selectedBatch?.available_qty}</strong>
                                </span>
                            </div>
                            <Input
                                id="waste-qty"
                                type="number"
                                min={1}
                                max={selectedBatch?.available_qty || 1}
                                value={wasteForm.data.quantity}
                                onChange={(e) => wasteForm.setData('quantity', Number(e.target.value))}
                                className="font-mono text-sm"
                                required
                            />
                            {wasteForm.errors.quantity && (
                                <p className="text-xs text-destructive">{wasteForm.errors.quantity}</p>
                            )}
                        </div>

                        {/* Disposal Reason */}
                        <div className="space-y-1.5">
                            <Label htmlFor="waste-reason" className="text-xs font-semibold">
                                Disposal Reason
                            </Label>
                            <Select
                                value={wasteForm.data.reason}
                                onValueChange={(val) => wasteForm.setData('reason', val)}
                            >
                                <SelectTrigger id="waste-reason">
                                    <SelectValue placeholder="Select reason" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="expired">Expired (သက်တမ်းကုန်ဆုံးခြင်း)</SelectItem>
                                    <SelectItem value="damaged">Damaged Packaging (ထုပ်ပိုးပျက်စီးခြင်း)</SelectItem>
                                    <SelectItem value="broken">Broken / Spilled (ကျကွဲ၊ ပုလင်းကွဲခြင်း)</SelectItem>
                                    <SelectItem value="recall">Supplier Recall (ကုမ္ပဏီမှ ပြန်လည်သိမ်းခြင်း)</SelectItem>
                                    <SelectItem value="lost">Lost / Unaccounted (စာရင်းပျောက်ဆုံးခြင်း)</SelectItem>
                                </SelectContent>
                            </Select>
                            {wasteForm.errors.reason && (
                                <p className="text-xs text-destructive">{wasteForm.errors.reason}</p>
                            )}
                        </div>

                        {/* Note / Remarks */}
                        <div className="space-y-1.5">
                            <Label htmlFor="waste-note" className="text-xs font-semibold">
                                Notes & Authorization (Optional)
                            </Label>
                            <Textarea
                                id="waste-note"
                                placeholder="E.g., Authorized by Lead Pharmacist. Disposal witnessed by staff..."
                                value={wasteForm.data.note}
                                onChange={(e) => wasteForm.setData('note', e.target.value)}
                                rows={3}
                                className="text-xs"
                            />
                            {wasteForm.errors.note && (
                                <p className="text-xs text-destructive">{wasteForm.errors.note}</p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsWasteDialogOpen(false)}
                                disabled={wasteForm.processing}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={wasteForm.processing}
                                className="gap-1.5"
                            >
                                <Trash2 className="size-4" />
                                <span>{wasteForm.processing ? 'Processing...' : 'Confirm Write-Off'}</span>
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
