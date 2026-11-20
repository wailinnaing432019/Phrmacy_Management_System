import AppLayout from '@/layouts/app-layout';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Barcode,
    Calendar,
    DollarSign,
    Image as ImageIcon,
    LoaderCircle,
    Package,
    Pill,
    Plus,
    Save,
    Trash2,
    UploadCloud,
    X,
} from 'lucide-react';
import { FormEventHandler, useRef, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Medicines', href: '/medicines' },
    { title: 'Create Medicine', href: '/medicines/create' },
];

type Category = {
    id: number;
    name: string;
};

type PackagingUnitRow = {
    unit_name: string;
    conversion_factor: number;
    selling_price: number;
    barcode?: string;
};

type MedicineForm = {
    name: string;
    category_id: string;
    description: string;
    base_unit: string;
    selling_price: number;
    stock_limit: string;
    qty: string;
    medicine_barcode: string;
    purchase_price: number;
    image: File | null;
    status: string;
    mfd_date: string;
    exp_date: string;
    packaging_units: PackagingUnitRow[];
};

export default function Create({ categories = [] }: { categories: Category[] }) {
    const { data, setData, post, processing, errors } = useForm<MedicineForm>({
        name: '',
        category_id: '',
        description: '',
        base_unit: 'Tablet',
        selling_price: 0,
        qty: '',
        stock_limit: '',
        medicine_barcode: '',
        purchase_price: 0,
        image: null,
        status: 'available',
        mfd_date: '',
        exp_date: '',
        packaging_units: [],
    });

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const addPackagingUnit = () => {
        setData('packaging_units', [
            ...data.packaging_units,
            { unit_name: '', conversion_factor: 10, selling_price: 0, barcode: '' },
        ]);
    };

    const updatePackagingUnit = (
        index: number,
        field: keyof PackagingUnitRow,
        value: string | number,
    ) => {
        const updated = [...data.packaging_units];
        updated[index] = { ...updated[index], [field]: value };
        setData('packaging_units', updated);
    };

    const removePackagingUnit = (index: number) => {
        setData(
            'packaging_units',
            data.packaging_units.filter((_, i) => i !== index),
        );
    };

    const handleImageChange = (file: File | null) => {
        setData('image', file);
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        } else {
            setPreviewUrl(null);
        }
    };

    const barcodeInputRef = useRef<HTMLInputElement>(null);
    const isAfterScanRef = useRef<boolean>(false);
    const lastBarcodeKeyTimeRef = useRef<number>(0);
    const fastScanCharCountRef = useRef<number>(0);
    const firstCharOfBurstRef = useRef<string>('');

    const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const now = Date.now();
        const timeDelta = now - lastBarcodeKeyTimeRef.current;
        lastBarcodeKeyTimeRef.current = now;

        // Barcode scanner completed scan (Enter key)
        if (e.key === 'Enter') {
            e.preventDefault(); // Stop accidental form submission
            isAfterScanRef.current = true;
            fastScanCharCountRef.current = 0;
            firstCharOfBurstRef.current = '';
            e.currentTarget.select();
            return;
        }

        // Single character input
        if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
            // Track rapid scanner character burst (< 45ms gap between keystrokes)
            if (timeDelta < 45) {
                fastScanCharCountRef.current += 1;
                // On the 2nd character arriving in < 45ms after a pause, a scanner burst has started!
                // If the field previously had old text before this burst, wipe it and keep only the new scan!
                if (fastScanCharCountRef.current === 2 && firstCharOfBurstRef.current) {
                    e.preventDefault();
                    setData('medicine_barcode', firstCharOfBurstRef.current + e.key);
                    return;
                }
            } else {
                fastScanCharCountRef.current = 1;
                firstCharOfBurstRef.current = e.key;
            }

            // If a previous scan finished (Enter was pressed) or text was flagged for replacement
            if (isAfterScanRef.current) {
                isAfterScanRef.current = false;
                e.preventDefault();
                setData('medicine_barcode', e.key);
                firstCharOfBurstRef.current = e.key;
                return;
            }
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('medicines.store'));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Add New Medicine" />

            <div className="mx-auto flex h-full w-full max-w-5xl flex-1 flex-col gap-6 p-4 sm:p-6">
                {/* Page Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
                    <div className="flex items-center gap-3">
                        <Link href={route('medicines.index')}>
                            <Button
                                variant="outline"
                                size="icon"
                                className="size-9 rounded-xl text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeft className="size-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                Add New Medicine
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Register pharmaceutical inventory, pricing, batch dates, and thresholds.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link href={route('medicines.index')}>
                            <Button variant="outline" className="rounded-xl px-4 text-xs font-medium">
                                Cancel
                            </Button>
                        </Link>
                        <Button
                            onClick={submit}
                            disabled={processing}
                            className="rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/30 hover:bg-primary/90"
                        >
                            {processing ? (
                                <>
                                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="mr-2 size-4" />
                                    Save Medicine
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                <form onSubmit={submit} className="grid gap-6 md:grid-cols-3">
                    {/* Left Column (2 Cols) */}
                    <div className="space-y-6 md:col-span-2">
                        {/* Basic Info Card */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="pb-3 border-b border-border/60">
                                <div className="flex items-center gap-2">
                                    <Pill className="size-4 text-primary" />
                                    <CardTitle className="text-base font-bold">General Information</CardTitle>
                                </div>
                                <CardDescription className="text-xs">
                                    Basic pharmaceutical identifiers and classification.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name" className="text-xs font-semibold">
                                        Medicine Name <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="name"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g. Paracetamol 500mg, Amoxicillin Syrup"
                                        className="rounded-xl"
                                        required
                                    />
                                    <InputError message={errors.name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="category_id" className="text-xs font-semibold">
                                        Category <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={data.category_id}
                                        onValueChange={(value) => setData('category_id', value)}
                                    >
                                        <SelectTrigger id="category_id" className="w-full rounded-xl">
                                            <SelectValue placeholder="Select medicine category" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl shadow-md">
                                            <SelectGroup>
                                                {categories.map((category) => (
                                                    <SelectItem key={category.id} value={String(category.id)}>
                                                        {category.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.category_id} />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="medicine_barcode" className="text-xs font-semibold">
                                            Manufacturer Barcode / UPC
                                        </Label>
                                        <span className="text-[11px] text-muted-foreground font-mono">Leave blank to auto-generate</span>
                                    </div>
                                    <div className="relative">
                                        <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                        <Input
                                            ref={barcodeInputRef}
                                            id="medicine_barcode"
                                            value={data.medicine_barcode}
                                            onChange={(e) => setData('medicine_barcode', e.target.value)}
                                            onKeyDown={handleBarcodeKeyDown}
                                            onFocus={(e) => {
                                                e.target.select();
                                                isAfterScanRef.current = true;
                                            }}
                                            onClick={(e) => {
                                                (e.target as HTMLInputElement).select();
                                                isAfterScanRef.current = true;
                                            }}
                                            placeholder="Scan manufacturer barcode or type barcode number"
                                            className="rounded-xl pl-9 pr-9 font-mono text-xs"
                                        />
                                        {data.medicine_barcode && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setData('medicine_barcode', '');
                                                    isAfterScanRef.current = false;
                                                    barcodeInputRef.current?.focus();
                                                }}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors cursor-pointer"
                                                title="Clear barcode"
                                            >
                                                <X className="size-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        If the medicine box has an existing barcode, scan or enter it here. If left blank, the system will auto-generate a MED barcode.
                                    </p>
                                    <InputError message={errors.medicine_barcode} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="description" className="text-xs font-semibold">
                                        Clinical Description / Usage Instructions
                                    </Label>
                                    <Textarea
                                        id="description"
                                        rows={4}
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        placeholder="Dosage, contraindications, packaging type..."
                                        className="rounded-xl resize-none"
                                    />
                                    <InputError message={errors.description} />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Pricing & Stock Card */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="pb-3 border-b border-border/60">
                                <div className="flex items-center gap-2">
                                    <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />
                                    <CardTitle className="text-base font-bold">Pricing & Stock</CardTitle>
                                </div>
                                <CardDescription className="text-xs">
                                    Unit costs, customer retail prices, and inventory safety margins.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-4 sm:grid-cols-2 pt-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="selling_price" className="text-xs font-semibold">
                                        Base Unit Selling Price (MMK) <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="selling_price"
                                        type="number"
                                        step="0.01"
                                        value={data.selling_price || ''}
                                        onChange={(e) => setData('selling_price', parseFloat(e.target.value) || 0)}
                                        placeholder="0.00"
                                        className="rounded-xl font-mono"
                                        required
                                    />
                                    <InputError message={errors.selling_price} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="base_unit" className="text-xs font-semibold">
                                        Base Unit Name (Smallest Unit) <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="base_unit"
                                        value={data.base_unit}
                                        onChange={(e) => setData('base_unit', e.target.value)}
                                        placeholder="e.g. Tablet, Capsule, Bottle, Piece"
                                        className="rounded-xl"
                                        required
                                    />
                                    <InputError message={errors.base_unit} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="purchase_price" className="text-xs font-semibold">
                                        Unit Purchase Cost (MMK)
                                    </Label>
                                    <Input
                                        id="purchase_price"
                                        type="number"
                                        step="1"
                                        value={data.purchase_price || ''}
                                        onChange={(e) => setData('purchase_price', parseInt(e.target.value, 10) || 0)}
                                        placeholder="0.00"
                                        className="rounded-xl font-mono"
                                    />
                                    <InputError message={errors.purchase_price} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="qty" className="text-xs font-semibold">
                                        Opening Stock Quantity <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="qty"
                                        type="number"
                                        value={data.qty}
                                        onChange={(e) => setData('qty', e.target.value)}
                                        placeholder="e.g. 100"
                                        className="rounded-xl font-mono"
                                        required
                                    />
                                    <InputError message={errors.qty} />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="stock_limit" className="text-xs font-semibold">
                                        Low-Stock Alert Threshold <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="stock_limit"
                                        type="number"
                                        value={data.stock_limit}
                                        onChange={(e) => setData('stock_limit', e.target.value)}
                                        placeholder="e.g. 15"
                                        className="rounded-xl font-mono"
                                        required
                                    />
                                    <InputError message={errors.stock_limit} />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Packaging & Multi-Unit Card */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="pb-3 border-b border-border/60">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Package className="size-4 text-primary" />
                                        <CardTitle className="text-base font-bold">Packaging Units (Box / Strip)</CardTitle>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addPackagingUnit}
                                        className="h-8 gap-1 text-xs"
                                    >
                                        <Plus className="size-3.5" />
                                        <span>Add Unit</span>
                                    </Button>
                                </div>
                                <CardDescription className="text-xs">
                                    Optional multi-pack options (e.g. 1 Strip = 10 {data.base_unit || 'Tablets'}, 1 Box = 100 {data.base_unit || 'Tablets'}) for POS selection.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-3">
                                {data.packaging_units.map((unit, index) => (
                                    <div key={index} className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-xl border bg-muted/30">
                                        <div className="flex-1 w-full space-y-1">
                                            <Label className="text-[11px] font-semibold">Unit Name (e.g. Strip, Box)</Label>
                                            <Input
                                                placeholder="e.g. Strip"
                                                value={unit.unit_name}
                                                onChange={(e) => updatePackagingUnit(index, 'unit_name', e.target.value)}
                                                className="h-8 text-xs rounded-lg"
                                                required
                                            />
                                        </div>
                                        <div className="w-full sm:w-36 space-y-1">
                                            <Label className="text-[11px] font-semibold">Contains ({data.base_unit || 'Units'})</Label>
                                            <Input
                                                type="number"
                                                min={2}
                                                placeholder="10"
                                                value={unit.conversion_factor || ''}
                                                onChange={(e) => updatePackagingUnit(index, 'conversion_factor', parseInt(e.target.value, 10) || 1)}
                                                className="h-8 text-xs font-mono rounded-lg"
                                                required
                                            />
                                        </div>
                                        <div className="w-full sm:w-36 space-y-1">
                                            <Label className="text-[11px] font-semibold">Selling Price (MMK)</Label>
                                            <Input
                                                type="number"
                                                placeholder="1500"
                                                value={unit.selling_price || ''}
                                                onChange={(e) => updatePackagingUnit(index, 'selling_price', parseFloat(e.target.value) || 0)}
                                                className="h-8 text-xs font-mono rounded-lg"
                                                required
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removePackagingUnit(index)}
                                            className="size-8 text-destructive hover:bg-destructive/10 shrink-0 self-end sm:self-center"
                                            title="Remove packaging unit"
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                ))}
                                {data.packaging_units.length === 0 && (
                                    <p className="text-xs text-muted-foreground italic">
                                        No extra packaging units configured. This medicine will sell exclusively by its base unit ({data.base_unit || 'Piece'}).
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column (1 Col) */}
                    <div className="space-y-6">
                        {/* Image Upload Card */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="pb-3 border-b border-border/60">
                                <div className="flex items-center gap-2">
                                    <ImageIcon className="size-4 text-sky-600 dark:text-sky-400" />
                                    <CardTitle className="text-base font-bold">Product Media</CardTitle>
                                </div>
                                <CardDescription className="text-xs">
                                    Packaging or pill image thumbnail.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-4">
                                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border/80 p-4 bg-muted/20 text-center">
                                    {previewUrl ? (
                                        <div className="space-y-3">
                                            <img
                                                src={previewUrl}
                                                alt="Preview"
                                                className="size-36 rounded-xl object-cover mx-auto border border-border shadow-xs"
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleImageChange(null)}
                                                className="rounded-lg text-xs"
                                            >
                                                Remove Image
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2 py-4">
                                            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto">
                                                <UploadCloud className="size-6" />
                                            </div>
                                            <p className="text-xs font-medium text-foreground">
                                                Select image file
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                PNG, JPG, or WebP up to 2MB
                                            </p>
                                        </div>
                                    )}

                                    <Input
                                        id="image"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleImageChange(e.target.files?.[0] || null)}
                                        disabled={processing}
                                        className="mt-3 text-xs rounded-xl"
                                    />
                                </div>
                                <InputError message={errors.image} />
                            </CardContent>
                        </Card>

                        {/* Batch Dates & Status Card */}
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="pb-3 border-b border-border/60">
                                <div className="flex items-center gap-2">
                                    <Calendar className="size-4 text-amber-600 dark:text-amber-400" />
                                    <CardTitle className="text-base font-bold">Dates & Status</CardTitle>
                                </div>
                                <CardDescription className="text-xs">
                                    Manufacturing, expiry, and sale availability.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="mfd_date" className="text-xs font-semibold">
                                        Manufacturing Date (MFD)
                                    </Label>
                                    <Input
                                        id="mfd_date"
                                        type="date"
                                        value={data.mfd_date}
                                        onChange={(e) => setData('mfd_date', e.target.value)}
                                        className="rounded-xl"
                                    />
                                    <InputError message={errors.mfd_date} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="exp_date" className="text-xs font-semibold">
                                        Expiry Date (EXP)
                                    </Label>
                                    <Input
                                        id="exp_date"
                                        type="date"
                                        value={data.exp_date}
                                        onChange={(e) => setData('exp_date', e.target.value)}
                                        className="rounded-xl"
                                    />
                                    <InputError message={errors.exp_date} />
                                </div>

                                <div className="flex items-center justify-between rounded-xl border border-border/70 p-3 bg-muted/20">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="status" className="text-xs font-semibold cursor-pointer">
                                            Available for Sale
                                        </Label>
                                        <p className="text-[11px] text-muted-foreground">
                                            Allow cashiers and customers to purchase this item.
                                        </p>
                                    </div>
                                    <Switch
                                        id="status"
                                        checked={data.status === 'available'}
                                        onCheckedChange={(checked) =>
                                            setData('status', checked ? 'available' : 'not_available')
                                        }
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
