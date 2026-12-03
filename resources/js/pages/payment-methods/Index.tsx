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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Banknote,
    CreditCard,
    Edit2,
    Eye,
    Plus,
    QrCode,
    Smartphone,
    Trash2,
    UploadCloud,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Administration', href: '/dashboard' },
    { title: 'Payment Methods', href: '/payment-methods' },
];

export type PaymentMethodItem = {
    id: number;
    name: string;
    code: string;
    type: 'cash' | 'digital' | 'card';
    account_name: string | null;
    account_number: string | null;
    qr_image: string | null;
    instructions: string | null;
    is_active: boolean;
    sort_order: number;
    updated_at: string;
};

type PaymentMethodsProps = {
    paymentMethods: PaymentMethodItem[];
};

export default function Index({ paymentMethods }: PaymentMethodsProps) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<PaymentMethodItem | null>(null);
    const [previewQrModal, setPreviewQrModal] = useState<PaymentMethodItem | null>(null);
    const [qrFilePreview, setQrFilePreview] = useState<string | null>(null);

    const form = useForm<{
        name: string;
        code: string;
        type: 'cash' | 'digital' | 'card';
        account_name: string;
        account_number: string;
        instructions: string;
        is_active: boolean;
        sort_order: number;
        qr_image: File | null;
        remove_qr: boolean;
    }>({
        name: '',
        code: '',
        type: 'digital',
        account_name: '',
        account_number: '',
        instructions: '',
        is_active: true,
        sort_order: 0,
        qr_image: null,
        remove_qr: false,
    });

    const openCreateDialog = () => {
        setEditingItem(null);
        setQrFilePreview(null);
        form.reset();
        form.setData({
            name: '',
            code: '',
            type: 'digital',
            account_name: '',
            account_number: '',
            instructions: '',
            is_active: true,
            sort_order: paymentMethods.length + 1,
            qr_image: null,
            remove_qr: false,
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: PaymentMethodItem) => {
        setEditingItem(item);
        setQrFilePreview(null);
        form.setData({
            name: item.name,
            code: item.code,
            type: item.type,
            account_name: item.account_name || '',
            account_number: item.account_number || '',
            instructions: item.instructions || '',
            is_active: item.is_active,
            sort_order: item.sort_order,
            qr_image: null,
            remove_qr: false,
        });
        setIsDialogOpen(true);
    };

    const handleQrChange = (file: File | null) => {
        form.setData('qr_image', file);
        if (file) {
            setQrFilePreview(URL.createObjectURL(file));
        } else {
            setQrFilePreview(null);
        }
    };

    const submitForm: FormEventHandler = (e) => {
        e.preventDefault();

        if (editingItem) {
            form.transform((data) => ({
                ...data,
                _method: 'put',
            }));
            form.post(`/payment-methods/${editingItem.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Payment method updated successfully.');
                    setIsDialogOpen(false);
                },
                onError: (errs) => {
                    const msg = Object.values(errs)[0] || 'Validation error';
                    toast.error(String(msg));
                },
            });
        } else {
            form.transform((data) => ({
                ...data,
            }));
            form.post('/payment-methods', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Payment method created successfully.');
                    setIsDialogOpen(false);
                },
                onError: (errs) => {
                    const msg = Object.values(errs)[0] || 'Validation error';
                    toast.error(String(msg));
                },
            });
        }
    };

    const toggleStatus = (item: PaymentMethodItem) => {
        router.patch(
            `/payment-methods/${item.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Payment method status updated.`),
                onError: (errs) => toast.error(Object.values(errs)[0] as string),
            },
        );
    };

    const deleteMethod = (item: PaymentMethodItem) => {
        if (!confirm(`Are you sure you want to delete payment method '${item.name}'?`)) return;

        router.delete(`/payment-methods/${item.id}`, {
            preserveScroll: true,
            onSuccess: () => toast.success('Payment method deleted successfully.'),
            onError: (errs) => toast.error(Object.values(errs)[0] as string),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Payment Methods Management" />

            <div className="flex flex-col gap-6 p-4 sm:p-6 max-w-7xl mx-auto w-full">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                            <CreditCard className="size-6 text-primary" />
                            <span>Payment Methods & Counter QR</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Manage Cash, KBZPay, WavePay, AYA Pay, on-screen payment QRs, and counter payment options.
                        </p>
                    </div>

                    <Button onClick={openCreateDialog} className="gap-1.5 shadow-xs">
                        <Plus className="size-4" />
                        <span>Add Payment Method</span>
                    </Button>
                </div>

                {/* Grid of Payment Methods */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {paymentMethods.map((method) => {
                        const isCash = method.code === 'cash';

                        return (
                            <Card
                                key={method.id}
                                className={`rounded-2xl border transition-all ${
                                    method.is_active
                                        ? 'border-border/80 bg-card shadow-xs'
                                        : 'border-dashed border-border/60 bg-muted/20 opacity-70'
                                }`}
                            >
                                <CardHeader className="pb-3 border-b border-border/60">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div
                                                className={`flex size-10 items-center justify-center rounded-xl font-bold shadow-xs ${
                                                    method.code === 'kpay'
                                                        ? 'bg-blue-600 text-white'
                                                        : method.code === 'wavepay'
                                                        ? 'bg-yellow-400 text-yellow-950 font-black'
                                                        : method.code === 'aya_pay'
                                                        ? 'bg-red-600 text-white'
                                                        : isCash
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-primary text-primary-foreground'
                                                }`}
                                            >
                                                {isCash ? (
                                                    <Banknote className="size-5" />
                                                ) : (
                                                    <Smartphone className="size-5" />
                                                )}
                                            </div>

                                            <div>
                                                <CardTitle className="text-base font-bold text-foreground">
                                                    {method.name}
                                                </CardTitle>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    <span className="font-mono text-[10px] text-muted-foreground uppercase">
                                                        Code: {method.code}
                                                    </span>
                                                    <Badge
                                                        variant="secondary"
                                                        className="text-[9px] uppercase px-1.5 py-0"
                                                    >
                                                        {method.type}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>

                                        <Switch
                                            checked={method.is_active}
                                            onCheckedChange={() => toggleStatus(method)}
                                            disabled={isCash}
                                            title={isCash ? 'Cash cannot be deactivated' : 'Toggle active status'}
                                        />
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4 space-y-3 text-xs">
                                    {/* Account Details */}
                                    <div className="rounded-xl border bg-muted/30 p-2.5 space-y-1">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Account Name:</span>
                                            <span className="font-semibold text-foreground">
                                                {method.account_name || '—'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Account / Phone:</span>
                                            <span className="font-mono font-bold text-foreground">
                                                {method.account_number || '—'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* QR Code Status */}
                                    <div className="flex items-center justify-between py-1 border-t border-border/50">
                                        <span className="text-muted-foreground flex items-center gap-1">
                                            <QrCode className="size-3.5 text-primary" />
                                            <span>Counter QR Code:</span>
                                        </span>
                                        {method.qr_image ? (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setPreviewQrModal(method)}
                                                className="h-6 gap-1 text-[11px] text-primary hover:bg-primary/10 px-2"
                                            >
                                                <Eye className="size-3" />
                                                <span>View QR</span>
                                            </Button>
                                        ) : (
                                            <span className="text-muted-foreground italic text-[11px]">
                                                {isCash ? 'N/A' : 'Not uploaded'}
                                            </span>
                                        )}
                                    </div>

                                    {/* Instructions */}
                                    {method.instructions && (
                                        <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                                            {method.instructions}
                                        </p>
                                    )}

                                    {/* Actions */}
                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => openEditDialog(method)}
                                            className="h-8 gap-1 text-xs rounded-lg"
                                        >
                                            <Edit2 className="size-3.5" />
                                            <span>Edit</span>
                                        </Button>

                                        {!isCash && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => deleteMethod(method)}
                                                className="h-8 text-destructive hover:bg-destructive/10 text-xs rounded-lg"
                                                title="Delete payment method"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </div>

            {/* Create/Edit Payment Method Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <CreditCard className="size-5 text-primary" />
                            <span>{editingItem ? 'Edit Payment Method' : 'Add New Payment Method'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            Configure payment method details, shop account numbers, and customer-facing QR codes.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitForm} className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="pm-name" className="text-xs font-semibold">
                                    Display Name <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="pm-name"
                                    placeholder="e.g. KBZPay, WavePay, TrueMoney"
                                    value={form.data.name}
                                    onChange={(e) => {
                                        form.setData('name', e.target.value);
                                        if (!editingItem && !form.data.code) {
                                            form.setData('code', e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_'));
                                        }
                                    }}
                                    className="text-xs"
                                    required
                                />
                                {form.errors.name && <p className="text-xs text-destructive">{form.errors.name}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="pm-code" className="text-xs font-semibold">
                                    System Code / Key <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="pm-code"
                                    placeholder="e.g. kpay, wavepay"
                                    value={form.data.code}
                                    onChange={(e) => form.setData('code', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                                    className="font-mono text-xs"
                                    required
                                />
                                {form.errors.code && <p className="text-xs text-destructive">{form.errors.code}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="pm-type" className="text-xs font-semibold">
                                    Method Type
                                </Label>
                                <Select
                                    value={form.data.type}
                                    onValueChange={(val: 'cash' | 'digital' | 'card') => form.setData('type', val)}
                                >
                                    <SelectTrigger id="pm-type" className="text-xs">
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="digital">Digital Wallet (KPay, Wave)</SelectItem>
                                        <SelectItem value="cash">Cash (Physical Currency)</SelectItem>
                                        <SelectItem value="card">Bank Card (Credit/Debit)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="pm-sort" className="text-xs font-semibold">
                                    Sort Order
                                </Label>
                                <Input
                                    id="pm-sort"
                                    type="number"
                                    min={0}
                                    value={form.data.sort_order}
                                    onChange={(e) => form.setData('sort_order', parseInt(e.target.value, 10) || 0)}
                                    className="text-xs font-mono"
                                />
                            </div>
                        </div>

                        {form.data.type !== 'cash' && (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="pm-account-name" className="text-xs font-semibold">
                                            Account Holder Name
                                        </Label>
                                        <Input
                                            id="pm-account-name"
                                            placeholder="e.g. U Kyaw (HelixPharma)"
                                            value={form.data.account_name}
                                            onChange={(e) => form.setData('account_name', e.target.value)}
                                            className="text-xs"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="pm-account-number" className="text-xs font-semibold">
                                            Account / Phone Number
                                        </Label>
                                        <Input
                                            id="pm-account-number"
                                            placeholder="e.g. 09790000001"
                                            value={form.data.account_number}
                                            onChange={(e) => form.setData('account_number', e.target.value)}
                                            className="text-xs font-mono"
                                        />
                                    </div>
                                </div>

                                {/* QR Image Upload */}
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">
                                        Counter QR Code Image
                                    </Label>
                                    <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed bg-muted/20">
                                        {qrFilePreview || (editingItem?.qr_image && !form.data.remove_qr) ? (
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={qrFilePreview || (editingItem?.qr_image ? editingItem.qr_image : '')}
                                                    alt="QR Preview"
                                                    className="size-16 rounded-lg object-contain border bg-white p-1"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        handleQrChange(null);
                                                        form.setData('remove_qr', true);
                                                    }}
                                                    className="h-7 text-xs text-destructive hover:bg-destructive/10"
                                                >
                                                    Remove QR
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-3 w-full">
                                                <UploadCloud className="size-6 text-muted-foreground" />
                                                <div className="flex-1">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        id="qr-file-input"
                                                        className="hidden"
                                                        onChange={(e) => handleQrChange(e.target.files?.[0] || null)}
                                                    />
                                                    <label
                                                        htmlFor="qr-file-input"
                                                        className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                                                    >
                                                        Upload QR Code Image (PNG/JPG)
                                                    </label>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        Shown on POS screen for customers to scan.
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="pm-instructions" className="text-xs font-semibold">
                                Customer Instructions / Notes
                            </Label>
                            <Textarea
                                id="pm-instructions"
                                placeholder="E.g. Please scan and verify shop name before transferring..."
                                value={form.data.instructions}
                                onChange={(e) => form.setData('instructions', e.target.value)}
                                rows={2}
                                className="text-xs"
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsDialogOpen(false)}
                                disabled={form.processing}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Method'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* QR Preview Modal */}
            <Dialog open={!!previewQrModal} onOpenChange={() => setPreviewQrModal(null)}>
                <DialogContent className="sm:max-w-sm text-center">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold flex items-center justify-center gap-2">
                            <QrCode className="size-5 text-primary" />
                            <span>{previewQrModal?.name} Payment QR</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {previewQrModal?.account_name} — {previewQrModal?.account_number}
                        </DialogDescription>
                    </DialogHeader>

                    {previewQrModal?.qr_image && (
                        <div className="p-4 bg-white rounded-2xl border flex items-center justify-center max-w-[240px] mx-auto shadow-sm">
                            <img
                                src={previewQrModal.qr_image}
                                alt={`${previewQrModal.name} QR Code`}
                                className="w-full h-auto object-contain"
                            />
                        </div>
                    )}

                    <DialogFooter className="sm:justify-center">
                        <Button type="button" variant="outline" size="sm" onClick={() => setPreviewQrModal(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
