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
import CashierMenu from '@/layouts/cashier-menu';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowDownLeft,
    ArrowUpRight,
    Banknote,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    Eye,
    LoaderCircle,
    Lock,
    Minus,
    Pill,
    Plus,
    Printer,
    QrCode,
    Receipt,
    RotateCcw,
    ScanLine,
    Smartphone,
    Sparkles,
    Split,
    Trash2,
    Wallet,
    XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

export type ActiveShiftData = {
    id: number;
    uuid?: string;
    shift_number: string;
    status: 'open' | 'closed';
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
};

export type PaymentMethodItem = {
    id: number;
    name: string;
    code: string;
    type: 'cash' | 'digital' | 'card';
    account_name: string | null;
    account_number: string | null;
    qr_image: string | null;
    instructions: string | null;
};

type SplitPaymentLine = {
    method_id?: number;
    method_code: string;
    method_name: string;
    amount: number;
    transaction_ref: string;
};

type PackagingUnit = {
    id: number;
    unit_name: string;
    conversion_factor: number;
    selling_price: number;
    barcode?: string | null;
    is_base: boolean;
};

type BatchInfo = {
    id: number;
    batch_no: string;
    available_qty: number;
    exp_date: string | null;
    mfd_date: string | null;
};

type Medicine = {
    id: number;
    name: string;
    category: string;
    description: string;
    selling_price: number;
    base_unit?: string;
    qty: number;
    medicine_barcode: string;
    available_qty: number;
    batches?: BatchInfo[];
    fefo_batch?: BatchInfo | null;
    packaging_units?: PackagingUnit[];
    default_unit?: PackagingUnit;
};

type CartItem = {
    id: number;
    name?: string;
    selling_price?: number;
    base_unit?: string;
    quantity: number;
    qty?: number;
    available_qty?: number;
    medicine_barcode?: string;
    tempBarcode: string;
    batches?: BatchInfo[];
    fefo_batch?: BatchInfo | null;
    packaging_units?: PackagingUnit[];
    selected_unit?: PackagingUnit;
};

type QuantityInputProps = {
    value: number;
    max: number;
    disabled?: boolean;
    onCommit: (quantity: number) => number;
};

function QuantityInput({ value, max, disabled, onCommit }: QuantityInputProps) {
    const [draft, setDraft] = useState(String(value));

    useEffect(() => {
        setDraft(String(value));
    }, [value]);

    const commit = () => {
        const parsed = Number.parseInt(draft, 10);

        if (!Number.isFinite(parsed)) {
            setDraft(String(value));
            return;
        }

        setDraft(String(onCommit(parsed)));
    };

    return (
        <Input
            type="number"
            min={1}
            max={max > 0 ? max : undefined}
            value={draft}
            disabled={disabled}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
                if (event.key === 'Enter') {
                    event.currentTarget.blur();
                }
            }}
            className="h-8 w-14 text-center font-mono font-bold text-xs rounded-lg"
        />
    );
}

export type QuickChangeItem = {
    id: number;
    name: string;
    selling_price: number;
    barcode: string;
    base_unit: string;
};

export default function POS({
    payment_methods = [],
    quick_change_items = [],
    active_shift = null,
}: {
    payment_methods?: PaymentMethodItem[];
    quick_change_items?: QuickChangeItem[];
    active_shift?: ActiveShiftData | null;
}) {
    const tempId = useRef(0);
    const fastScanInputRef = useRef<HTMLInputElement>(null);

    // Shift Management States
    const [showOpenShiftModal, setShowOpenShiftModal] = useState(!active_shift);
    const [startingCash, setStartingCash] = useState<number>(50000);
    const [openingNotes, setOpeningNotes] = useState('');
    const [isOpeningShift, setIsOpeningShift] = useState(false);

    const [showMovementModal, setShowMovementModal] = useState(false);
    const [movementType, setMovementType] = useState<'cash_in' | 'cash_out'>('cash_in');
    const [movementAmount, setMovementAmount] = useState<number>(0);
    const [movementReason, setMovementReason] = useState('');
    const [isSubmittingMovement, setIsSubmittingMovement] = useState(false);

    const [showCloseShiftModal, setShowCloseShiftModal] = useState(false);
    const [actualCash, setActualCash] = useState<number>(active_shift?.metrics.expected_cash ?? 0);
    const [closingNotes, setClosingNotes] = useState('');
    const [isClosingShift, setIsClosingShift] = useState(false);

    const availableMethods: PaymentMethodItem[] = payment_methods.length > 0 ? payment_methods : [
        { id: 1, name: 'Cash', code: 'cash', type: 'cash', account_name: null, account_number: null, qr_image: null, instructions: null },
        { id: 2, name: 'KBZPay', code: 'kpay', type: 'digital', account_name: 'HelixPharma Pharmacy', account_number: '09790000001', qr_image: null, instructions: null },
        { id: 3, name: 'WavePay', code: 'wavepay', type: 'digital', account_name: 'HelixPharma Pharmacy', account_number: '09790000001', qr_image: null, instructions: null },
    ];

    const createBlankRow = (): CartItem => ({
        id: --tempId.current,
        quantity: 0,
        tempBarcode: '',
    });

    const [cart, setCart] = useState<CartItem[]>(() => [createBlankRow()]);
    const cartRef = useRef(cart);
    const [fastScanCode, setFastScanCode] = useState('');
    const [processing, setProcessing] = useState(false);
    const [receivedAmount, setReceivedAmount] = useState<number>(0);

    // Payment Methods & On-Screen QR / Split Payment
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethodItem>(
        () => availableMethods.find((m) => m.code === 'cash') || availableMethods[0],
    );
    const [transactionRef, setTransactionRef] = useState('');
    const [showQrModal, setShowQrModal] = useState(false);
    const [qrSplitIndex, setQrSplitIndex] = useState<number | null>(null);

    // Split Payment States
    const [isSplit, setIsSplit] = useState(false);
    const [splitPayments, setSplitPayments] = useState<SplitPaymentLine[]>([
        { method_code: 'cash', method_name: 'Cash', amount: 0, transaction_ref: '' },
        { method_code: 'kpay', method_name: 'KBZPay', amount: 0, transaction_ref: '' },
    ]);

    const commitCart = (next: CartItem[]) => {
        cartRef.current = next;
        setCart(next);
    };

    const withBlankRow = (items: CartItem[]): CartItem[] => {
        const products = items.filter((item) => item.name);
        const blank = items.find((item) => !item.name) ?? createBlankRow();

        return [...products, blank];
    };

    const totalAmount = cart.reduce((sum, item) => sum + (item.selling_price || 0) * (item.quantity || 0), 0);
    const splitTotalPaid = splitPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const splitRemaining = Math.max(0, totalAmount - splitTotalPaid);

    const effectiveReceived = isSplit ? splitTotalPaid : receivedAmount;
    const refundAmount = effectiveReceived > 0 ? effectiveReceived - totalAmount : 0;

    const addToCartByBarcode = async (barcode: string) => {
        const code = barcode.trim();
        if (!code) return;

        try {
            const response = await fetch(`/cashier/pos/lookup/${encodeURIComponent(code)}`);

            if (!response.ok) throw new Error();

            const medicine = (await response.json()) as Medicine;
            const available = Math.max(0, Number(medicine.available_qty ?? medicine.qty ?? 0));
            const current = cartRef.current;
            const existing = current.find((item) => item.name && item.id === medicine.id);

            if (existing) {
                if (existing.quantity >= available) {
                    if (available < 1) {
                        commitCart(withBlankRow(current.filter((item) => item.id !== medicine.id)));
                        toast.error(`${medicine.name} is out of stock`);
                        return;
                    }

                    commitCart(current.map((item) => (item.id === medicine.id ? { ...item, quantity: available, available_qty: available } : item)));
                    toast.error(`Only ${available} in stock`);
                    return;
                }

                commitCart(
                    current.map((item) => (item.id === medicine.id ? { ...item, quantity: item.quantity + 1, available_qty: available } : item)),
                );
                toast.success(`+1 ${medicine.name}`);
                return;
            }

            if (available < 1) {
                toast.error(`${medicine.name} is out of stock`);
                return;
            }

            const defaultUnit: PackagingUnit = medicine.default_unit || medicine.packaging_units?.[0] || {
                id: 0,
                unit_name: medicine.base_unit || 'Piece',
                conversion_factor: 1,
                selling_price: medicine.selling_price,
                is_base: true,
            };

            const productRows = current.filter((item) => item.name);

            commitCart([
                ...productRows,
                {
                    ...medicine,
                    available_qty: available,
                    qty: available,
                    quantity: 1,
                    tempBarcode: '',
                    selling_price: defaultUnit.selling_price,
                    selected_unit: defaultUnit,
                    packaging_units: medicine.packaging_units || [defaultUnit],
                },
                createBlankRow(),
            ]);
            toast.success(`${medicine.name} added`);
        } catch {
            toast.error(`Barcode "${code}" not found`);
        }
    };

    const selectItemUnit = (id: number, unit: PackagingUnit) => {
        const current = cartRef.current;
        commitCart(
            current.map((item) =>
                item.id === id
                    ? {
                          ...item,
                          selected_unit: unit,
                          selling_price: unit.selling_price,
                      }
                    : item,
            ),
        );
    };

    const updateTempBarcode = (id: number, value: string) => {
        const current = cartRef.current;
        const rowIndex = current.findIndex((row) => row.id === id);
        const updated = current.map((row) => (row.id === id ? { ...row, tempBarcode: value } : row));

        if (rowIndex === current.length - 1 && value !== '') {
            updated.push(createBlankRow());
        }

        commitCart(updated);
    };

    const setQuantity = (id: number, requested: number): number => {
        const current = cartRef.current;
        const item = current.find((row) => row.id === id);

        if (!item?.name || !Number.isFinite(requested)) {
            return item?.quantity ?? 0;
        }

        const max = Math.max(1, Number(item.available_qty) || 1);
        const quantity = Math.min(Math.max(Math.trunc(requested), 1), max);

        if (requested > max) {
            toast.error(`Only ${max} in stock`);
        }

        commitCart(current.map((row) => (row.id === id ? { ...row, quantity } : row)));
        return quantity;
    };

    const increaseQuantity = (id: number) => {
        const item = cartRef.current.find((row) => row.id === id);
        if (!item?.name) return;
        setQuantity(id, item.quantity + 1);
    };

    const decreaseQuantity = (id: number) => {
        const current = cartRef.current;
        const item = current.find((row) => row.id === id);

        if (!item?.name) return;

        if (item.quantity <= 1) {
            commitCart(withBlankRow(current.filter((row) => row.id !== id)));
            return;
        }

        setQuantity(id, item.quantity - 1);
    };

    const removeItem = (id: number) => {
        commitCart(withBlankRow(cartRef.current.filter((row) => row.id !== id)));
    };

    const clearCart = () => {
        commitCart([createBlankRow()]);
        setReceivedAmount(0);
        setTransactionRef('');
        setIsSplit(false);
        setSplitPayments([
            { method_code: 'cash', method_name: 'Cash', amount: 0, transaction_ref: '' },
            { method_code: 'kpay', method_name: 'KBZPay', amount: 0, transaction_ref: '' },
        ]);
        fastScanInputRef.current?.focus();
    };

    const setExactAmount = () => {
        setReceivedAmount(totalAmount);
    };

    const updateSplitLine = (
        index: number,
        field: keyof SplitPaymentLine,
        value: any,
    ) => {
        const next = [...splitPayments];
        next[index] = { ...next[index], [field]: value };
        setSplitPayments(next);
    };

    const addSplitLine = () => {
        const remaining = Math.max(0, totalAmount - splitTotalPaid);
        setSplitPayments([
            ...splitPayments,
            { method_code: 'kpay', method_name: 'KBZPay', amount: remaining, transaction_ref: '' },
        ]);
    };

    const removeSplitLine = (index: number) => {
        if (splitPayments.length <= 1) return;
        setSplitPayments(splitPayments.filter((_, i) => i !== index));
    };

    const autoFillRemaining = (index: number) => {
        const othersSum = splitPayments
            .filter((_, i) => i !== index)
            .reduce((sum, p) => sum + (p.amount || 0), 0);
        const rem = Math.max(0, totalAmount - othersSum);
        updateSplitLine(index, 'amount', rem);
    };

    const handleOpenShift = () => {
        setIsOpeningShift(true);
        router.post(
            '/cashier/shifts/open',
            {
                starting_cash: startingCash,
                opening_notes: openingNotes,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Cashier shift started successfully!');
                    setShowOpenShiftModal(false);
                },
                onError: (errs) => {
                    const msg = Object.values(errs)[0] || 'Failed to start shift';
                    toast.error(String(msg));
                },
                onFinish: () => setIsOpeningShift(false),
            },
        );
    };

    const handleRecordMovement = () => {
        if (movementAmount <= 0 || !movementReason.trim()) {
            toast.error('Please enter valid amount and reason.');
            return;
        }

        setIsSubmittingMovement(true);
        router.post(
            '/cashier/shifts/movement',
            {
                type: movementType,
                amount: movementAmount,
                reason: movementReason,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Drawer adjustment recorded.');
                    setShowMovementModal(false);
                    setMovementAmount(0);
                    setMovementReason('');
                },
                onError: (errs) => {
                    const msg = Object.values(errs)[0] || 'Failed to record adjustment';
                    toast.error(String(msg));
                },
                onFinish: () => setIsSubmittingMovement(false),
            },
        );
    };

    const handleCloseShift = (andPrint = false) => {
        if (!active_shift) return;

        setIsClosingShift(true);
        const shiftKey = active_shift.uuid || active_shift.id;
        router.post(
            `/cashier/shifts/${shiftKey}/close`,
            {
                actual_cash: actualCash,
                closing_notes: closingNotes,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        andPrint
                            ? 'Shift closed successfully! Opening Z-Report...'
                            : 'Shift closed successfully!',
                    );
                    setShowCloseShiftModal(false);
                    if (andPrint) {
                        window.open(`/cashier/shifts/${shiftKey}/z-report`, '_blank');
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

    const completeSale = () => {
        if (!active_shift) {
            toast.error('No active cashier shift! Please open a shift before completing sales.');
            setShowOpenShiftModal(true);
            return;
        }

        const currentCart = cartRef.current;
        const finalCart = currentCart.filter((item) => item.name && Number.isFinite(item.quantity) && item.quantity > 0);
        const currentTotal = currentCart.reduce((sum, item) => sum + (item.selling_price || 0) * (item.quantity || 0), 0);

        if (finalCart.length === 0) {
            toast.warning('Cart is empty. Please scan or enter medicines.');
            return;
        }

        const finalReceived = isSplit ? splitTotalPaid : receivedAmount;

        if (finalReceived < currentTotal) {
            toast.error(`Received amount (${finalReceived.toLocaleString()} MMK) is less than total amount (${currentTotal.toLocaleString()} MMK)!`);
            return;
        }

        const payloadPayments = isSplit
            ? splitPayments
                  .filter((p) => p.amount > 0)
                  .map((p) => {
                      const matched = availableMethods.find((m) => m.code === p.method_code);
                      return {
                          payment_method_id: matched?.id,
                          payment_method_code: p.method_code,
                          payment_method_name: p.method_name,
                          amount: p.amount,
                          transaction_ref: p.transaction_ref || null,
                      };
                  })
            : [
                  {
                      payment_method_id: selectedMethod.id,
                      payment_method_code: selectedMethod.code,
                      payment_method_name: selectedMethod.name,
                      amount: currentTotal,
                      transaction_ref: transactionRef || null,
                  },
              ];

        setProcessing(true);

        router.post(
            '/cashier/pos/complete-sale',
            {
                cart: finalCart.map((item) => ({
                    id: item.id,
                    quantity: item.quantity,
                    unit_id: item.selected_unit?.id ?? 0,
                })),
                total: currentTotal,
                received: finalReceived,
                refund: Math.max(0, finalReceived - currentTotal),
                payment_method: isSplit ? 'SPLIT' : selectedMethod.name,
                payment_ref: isSplit ? null : transactionRef || null,
                payments: payloadPayments,
            },
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const props = page.props as {
                        sale_id?: number;
                        flash?: { sale_id?: number };
                    };
                    const saleId = props.sale_id ?? props.flash?.sale_id;

                    toast.success('Sale completed successfully!');
                    commitCart([createBlankRow()]);
                    setReceivedAmount(0);
                    setTransactionRef('');
                    setIsSplit(false);
                    setSplitPayments([
                        { method_code: 'cash', method_name: 'Cash', amount: 0, transaction_ref: '' },
                        { method_code: 'kpay', method_name: 'KBZPay', amount: 0, transaction_ref: '' },
                    ]);

                    if (saleId) {
                        window.open(`/cashier/pos/invoice/${saleId}`, '_blank');
                    }

                    fastScanInputRef.current?.focus();
                },
                onError: (errors) => {
                    const message = Object.values(errors as Record<string, string>).find(Boolean) ?? 'Sale failed!';
                    toast.error(message);
                },
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Head title="Cashier POS Terminal" />
            <CashierMenu />

            <div className="flex-1 w-full p-4 sm:p-6 space-y-4">
                {/* Active Shift or No Shift Banner */}
                {active_shift ? (
                    <div className="rounded-2xl border border-border/80 bg-card p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                                Shift: {active_shift.shift_number}
                            </span>
                            <span className="text-xs text-muted-foreground hidden sm:inline">
                                Opened: <strong className="text-foreground">{active_shift.opened_at}</strong>
                            </span>
                            <span className="text-xs text-muted-foreground hidden lg:inline">
                                &bull; Opening Float: <strong className="text-foreground font-mono">{active_shift.starting_cash.toLocaleString()} MMK</strong>
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            {/* Live Drawer & Sales badges */}
                            <div className="flex items-center gap-3 bg-muted/30 px-3 py-1 rounded-xl border border-border/60 text-xs">
                                <div>
                                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Drawer Cash:</span>
                                    <span className="font-mono font-bold text-foreground">
                                        {active_shift.metrics.expected_cash.toLocaleString()} MMK
                                    </span>
                                </div>
                                <div className="border-l border-border/60 pl-3">
                                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Shift Sales:</span>
                                    <span className="font-mono font-bold text-primary">
                                        {active_shift.metrics.total_sales.toLocaleString()} MMK ({active_shift.metrics.transaction_count})
                                    </span>
                                </div>
                            </div>

                            {/* Shift Action Buttons */}
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setShowMovementModal(true)}
                                className="h-8 rounded-lg text-xs font-bold gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                                title="Add change or record petty cash expense"
                            >
                                <Wallet className="size-3.5" />
                                Cash In/Out
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    setActualCash(active_shift.metrics.expected_cash);
                                    setShowCloseShiftModal(true);
                                }}
                                className="h-8 rounded-lg text-xs font-bold gap-1 text-destructive hover:bg-destructive/10 hover:border-destructive/40 cursor-pointer"
                                title="End shift, count drawer, and print Z-Report"
                            >
                                <Clock className="size-3.5" />
                                Close Shift
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                <AlertCircle className="size-5" />
                            </div>
                            <div>
                                <div className="font-bold text-xs sm:text-sm text-foreground">
                                    No Active Cashier Shift
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Please open a shift with starting float before completing sales.
                                </p>
                            </div>
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => setShowOpenShiftModal(true)}
                            className="rounded-xl font-bold bg-amber-500 text-white hover:bg-amber-600 shadow-xs text-xs gap-1.5 cursor-pointer"
                        >
                            <Clock className="size-3.5" />
                            Start Shift
                        </Button>
                    </div>
                )}

                {/* Fast Scan Bar (Master Input for physical gun and manual typing) */}
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3 sm:p-4 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                            <ScanLine className="size-5" />
                        </div>

                        <div className="relative flex-1 w-full">
                            <Input
                                ref={fastScanInputRef}
                                placeholder="⚡ Scan barcode with scanner gun or type medicine code (Press Enter)..."
                                value={fastScanCode}
                                onChange={(e) => setFastScanCode(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        const code = fastScanCode.trim();
                                        if (code.length > 0) {
                                            e.preventDefault();
                                            void addToCartByBarcode(code);
                                            setFastScanCode('');
                                        }
                                    }
                                }}
                                className="h-11 w-full text-sm font-mono px-3 rounded-xl border-primary/30 bg-background focus-visible:ring-primary"
                                autoFocus
                            />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => commitCart([...cartRef.current, createBlankRow()])}
                                className="h-11 rounded-xl gap-1 text-xs font-semibold"
                            >
                                <Plus className="size-4" />
                                <span>Add Row</span>
                            </Button>

                            {cart.some((item) => item.name) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={clearCart}
                                    className="h-11 rounded-xl text-xs text-muted-foreground hover:text-destructive"
                                >
                                    Clear Cart
                                </Button>
                            )}
                        </div>
                    </div>

                    {quick_change_items.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-primary/15 flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Small-Change Items:
                            </span>
                            {quick_change_items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => void addToCartByBarcode(item.barcode)}
                                    title={`${item.name} (${item.barcode})`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-background px-2.5 py-1 text-xs font-semibold text-foreground hover:border-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                >
                                    <Plus className="size-3 text-primary" />
                                    <span className="max-w-[140px] truncate">{item.name}</span>
                                    <span className="font-mono font-bold text-primary">
                                        {item.selling_price.toLocaleString()} MMK
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Main POS Grid: Left Table, Right Summary Checkout */}
                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Cart Items Table (2 Columns) */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="bg-muted/50">
                                        <TableRow className="hover:bg-transparent">
                                            {/* ONE COMBINED BARCODE INPUT COLUMN */}
                                            <TableHead className="w-[240px]">
                                                Barcode / Medicine Code
                                            </TableHead>
                                            <TableHead>Medicine Name</TableHead>
                                            <TableHead className="w-32 text-center">Qty</TableHead>
                                            <TableHead className="text-right">Unit Price</TableHead>
                                            <TableHead className="text-right">Subtotal</TableHead>
                                            <TableHead className="w-14 text-center"></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="divide-y divide-border/60">
                                        {cart.map((item) => (
                                            <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                                                {/* Single Combined Barcode Input */}
                                                <TableCell>
                                                    <Input
                                                        placeholder="Scan / type code..."
                                                        value={item.name ? item.medicine_barcode || item.tempBarcode : item.tempBarcode}
                                                        onChange={(event) => updateTempBarcode(item.id, event.target.value)}
                                                        onKeyDown={(event) => {
                                                            if (event.key === 'Enter') {
                                                                const value = event.currentTarget.value.trim();
                                                                if (value.length > 0) {
                                                                    void addToCartByBarcode(value);
                                                                }
                                                            }
                                                        }}
                                                        className="h-9 font-mono text-xs rounded-xl"
                                                    />
                                                </TableCell>

                                                {/* Medicine Name & Stock */}
                                                <TableCell>
                                                    {item.name ? (
                                                        <div className="space-y-1">
                                                            <p className="font-bold text-sm text-foreground">{item.name}</p>
                                                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                                                <span className="text-muted-foreground">
                                                                    Available: <strong className="text-foreground">{item.available_qty ?? 0} {item.base_unit || 'Units'}</strong>
                                                                </span>
                                                                {item.fefo_batch && (
                                                                    <span
                                                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-mono text-[10px] font-medium border border-emerald-500/20"
                                                                        title={`Dispatched via FEFO (Earliest Expiry: ${item.fefo_batch.exp_date || 'N/A'})`}
                                                                    >
                                                                        FEFO: {item.fefo_batch.batch_no} ({item.fefo_batch.exp_date || 'No Exp'})
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Packaging Unit Switcher (e.g. [Tablet] [Strip] [Box]) */}
                                                            {item.packaging_units && item.packaging_units.length > 1 && (
                                                                <div className="flex flex-wrap items-center gap-1 pt-1">
                                                                    {item.packaging_units.map((unit) => {
                                                                        const isSelected = (item.selected_unit?.id ?? 0) === unit.id;
                                                                        return (
                                                                            <button
                                                                                key={unit.id}
                                                                                type="button"
                                                                                onClick={() => selectItemUnit(item.id, unit)}
                                                                                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all border ${
                                                                                    isSelected
                                                                                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                                                                        : 'bg-muted/70 text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                                                                                }`}
                                                                                title={`${unit.unit_name}: ${unit.conversion_factor}x base units (${Number(unit.selling_price).toLocaleString()} MMK)`}
                                                                            >
                                                                                {unit.unit_name}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground italic">— Empty row —</span>
                                                    )}
                                                </TableCell>

                                                {/* Quantity Controls */}
                                                <TableCell className="text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <Button
                                                            size="icon"
                                                            variant="outline"
                                                            type="button"
                                                            onClick={() => decreaseQuantity(item.id)}
                                                            disabled={!item.name}
                                                            className="size-7 rounded-lg"
                                                        >
                                                            <Minus className="size-3" />
                                                        </Button>
                                                        <QuantityInput
                                                            value={item.quantity || 0}
                                                            max={item.available_qty ?? 0}
                                                            disabled={!item.name}
                                                            onCommit={(quantity) => setQuantity(item.id, quantity)}
                                                        />
                                                        <Button
                                                            size="icon"
                                                            variant="outline"
                                                            type="button"
                                                            onClick={() => increaseQuantity(item.id)}
                                                            disabled={!item.name}
                                                            className="size-7 rounded-lg"
                                                        >
                                                            <Plus className="size-3" />
                                                        </Button>
                                                    </div>
                                                </TableCell>

                                                {/* Unit Price */}
                                                <TableCell className="text-right font-mono text-xs">
                                                    {item.selling_price !== undefined ? (
                                                        <div>
                                                            <div className="font-bold text-foreground">
                                                                {Number(item.selling_price).toLocaleString()} MMK
                                                            </div>
                                                            {item.selected_unit && (
                                                                <div className="text-[10px] text-muted-foreground">
                                                                    /{item.selected_unit.unit_name}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </TableCell>

                                                {/* Subtotal */}
                                                <TableCell className="text-right font-mono font-bold text-sm text-primary">
                                                    {item.selling_price
                                                        ? `${((item.quantity || 0) * item.selling_price).toLocaleString()} MMK`
                                                        : '—'}
                                                </TableCell>

                                                {/* Remove Row */}
                                                <TableCell className="text-center">
                                                    {item.name ? (
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            type="button"
                                                            onClick={() => removeItem(item.id)}
                                                            className="size-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </Button>
                                                    ) : null}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </div>

                    {/* Right Checkout / Payment Drawer (1 Column) */}
                    <div className="space-y-4">
                        <Card className="rounded-2xl border-border/80 shadow-xs">
                            <CardHeader className="pb-3 border-b border-border/60">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Receipt className="size-4 text-primary" />
                                        <CardTitle className="text-base font-bold">Payment Summary</CardTitle>
                                    </div>
                                    {/* Toggle Split Payment */}
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={isSplit ? 'default' : 'outline'}
                                        onClick={() => {
                                            const nextSplit = !isSplit;
                                            setIsSplit(nextSplit);
                                            if (nextSplit) {
                                                const half = Math.floor(totalAmount / 2);
                                                setSplitPayments([
                                                    { method_code: 'cash', method_name: 'Cash', amount: half, transaction_ref: '' },
                                                    { method_code: 'kpay', method_name: 'KBZPay', amount: totalAmount - half, transaction_ref: '' },
                                                ]);
                                            } else {
                                                setReceivedAmount(totalAmount);
                                            }
                                        }}
                                        className={`h-7 px-2.5 text-xs font-semibold rounded-lg gap-1.5 transition-all ${
                                            isSplit ? 'bg-primary text-primary-foreground' : 'hover:border-primary/50 text-muted-foreground'
                                        }`}
                                    >
                                        <Split className="size-3.5" />
                                        {isSplit ? 'Split Active' : 'Split Pay'}
                                    </Button>
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-4 pt-4">
                                {/* Total Amount Banner */}
                                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Total Amount
                                        </span>
                                        <span className="text-[11px] font-medium text-primary">
                                            {cart.filter((i) => i.name).length} item(s)
                                        </span>
                                    </div>
                                    <div className="flex items-baseline gap-1 text-2xl font-black text-primary">
                                        <span>{totalAmount.toLocaleString()}</span>
                                        <span className="text-xs font-semibold text-muted-foreground">MMK</span>
                                    </div>
                                </div>

                                {!isSplit ? (
                                    /* Single Payment Mode */
                                    <div className="space-y-3.5">
                                        {/* Payment Methods Selection */}
                                        <div className="space-y-1.5">
                                            <Label className="text-xs font-bold text-foreground">
                                                Select Payment Method
                                            </Label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {availableMethods.map((method) => {
                                                    const isSelected = selectedMethod.code === method.code;
                                                    return (
                                                        <button
                                                            key={method.code}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedMethod(method);
                                                                if (method.type !== 'cash') {
                                                                    setReceivedAmount(totalAmount);
                                                                }
                                                            }}
                                                            className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                                                                isSelected
                                                                    ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/40 font-bold shadow-xs'
                                                                    : 'border-border/70 hover:border-border hover:bg-muted/30 text-muted-foreground'
                                                            }`}
                                                        >
                                                            {method.type === 'cash' ? (
                                                                <Banknote className="size-4 shrink-0 text-amber-500" />
                                                            ) : method.type === 'card' ? (
                                                                <CreditCard className="size-4 shrink-0 text-blue-500" />
                                                            ) : (
                                                                <Smartphone className="size-4 shrink-0 text-primary" />
                                                            )}
                                                            <span className="truncate">{method.name}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Digital Wallet Options & On-Screen QR button */}
                                        {selectedMethod.type !== 'cash' && (
                                            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                                                        <QrCode className="size-4" />
                                                        {selectedMethod.name} Fast QR
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        onClick={() => {
                                                            setQrSplitIndex(null);
                                                            setShowQrModal(true);
                                                        }}
                                                        className="h-7 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs gap-1"
                                                    >
                                                        <QrCode className="size-3.5" />
                                                        Show QR Modal
                                                    </Button>
                                                </div>

                                                {selectedMethod.account_number && (
                                                    <div className="text-[11px] text-muted-foreground bg-background/80 rounded-lg p-2 border border-border/50 space-y-0.5">
                                                        <div className="font-semibold text-foreground">
                                                            {selectedMethod.account_name || 'HelixPharma Account'}
                                                        </div>
                                                        <div className="font-mono">{selectedMethod.account_number}</div>
                                                    </div>
                                                )}

                                                {/* Transaction Ref / Last 4 Digits */}
                                                <div className="space-y-1">
                                                    <Label htmlFor="txn-ref" className="text-xs font-semibold text-foreground">
                                                        Transaction Ref / Last 4 Digits
                                                    </Label>
                                                    <Input
                                                        id="txn-ref"
                                                        type="text"
                                                        value={transactionRef}
                                                        onChange={(e) => setTransactionRef(e.target.value)}
                                                        placeholder="e.g. 7824 or Full Txn ID"
                                                        className="h-9 rounded-lg font-mono text-xs"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* Cash Received Input */}
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <Label htmlFor="received-amount" className="text-xs font-bold text-foreground">
                                                    {selectedMethod.type === 'cash' ? 'Cash Received (MMK)' : 'Amount Paid (MMK)'}
                                                </Label>
                                                <button
                                                    type="button"
                                                    onClick={setExactAmount}
                                                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                                                >
                                                    Exact Amount
                                                </button>
                                            </div>
                                            <Input
                                                id="received-amount"
                                                type="number"
                                                value={receivedAmount || ''}
                                                onChange={(event) => setReceivedAmount(parseFloat(event.target.value) || 0)}
                                                placeholder="0.00"
                                                className="h-11 rounded-xl text-lg font-mono font-bold text-right"
                                            />
                                        </div>

                                        {/* Change / Refund */}
                                        <div className="flex items-center justify-between rounded-xl border border-border/70 p-3 bg-muted/20">
                                            <span className="text-xs font-semibold text-muted-foreground">
                                                Change / Refund
                                            </span>
                                            <span
                                                className={`font-mono text-base font-bold ${
                                                    refundAmount >= 0 ? 'text-primary' : 'text-destructive'
                                                }`}
                                            >
                                                {refundAmount.toLocaleString()} MMK
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    /* Split Payment Mode */
                                    <div className="space-y-3.5">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                <Split className="size-3.5 text-primary" />
                                                Split Payment Lines
                                            </Label>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={addSplitLine}
                                                className="h-6 px-2 text-xs text-primary hover:text-primary/80 font-bold"
                                            >
                                                + Add Line
                                            </Button>
                                        </div>

                                        {/* Split Lines List */}
                                        <div className="space-y-2.5">
                                            {splitPayments.map((line, index) => {
                                                const method = availableMethods.find((m) => m.code === line.method_code);
                                                const isDigital = method?.type !== 'cash';

                                                return (
                                                    <div
                                                        key={index}
                                                        className="rounded-xl border border-border/70 p-2.5 bg-muted/10 space-y-2"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            {/* Method Select */}
                                                            <Select
                                                                value={line.method_code}
                                                                onValueChange={(val) => {
                                                                    const m = availableMethods.find((x) => x.code === val);
                                                                    updateSplitLine(index, 'method_code', val);
                                                                    updateSplitLine(index, 'method_name', m?.name || val);
                                                                }}
                                                            >
                                                                <SelectTrigger className="h-8 flex-1 text-xs rounded-lg font-medium">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {availableMethods.map((m) => (
                                                                        <SelectItem key={m.code} value={m.code} className="text-xs">
                                                                            {m.name}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>

                                                            {/* Fill Remaining Button */}
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => autoFillRemaining(index)}
                                                                title="Fill remaining balance"
                                                                className="h-8 px-2 text-[11px] font-semibold text-primary hover:bg-primary/10 rounded-lg shrink-0"
                                                            >
                                                                <Sparkles className="size-3 mr-1" />
                                                                Fill Rem
                                                            </Button>

                                                            {/* Show QR Button for Digital Methods */}
                                                            {isDigital && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => {
                                                                        setQrSplitIndex(index);
                                                                        setShowQrModal(true);
                                                                    }}
                                                                    title={`Show ${method?.name || 'Digital'} QR code`}
                                                                    className="h-8 px-2 text-[11px] font-bold text-primary border-primary/30 bg-primary/5 hover:bg-primary/15 rounded-lg shrink-0 gap-1 cursor-pointer"
                                                                >
                                                                    <QrCode className="size-3.5" />
                                                                    QR
                                                                </Button>
                                                            )}

                                                            {/* Delete Button */}
                                                            {splitPayments.length > 1 && (
                                                                <Button
                                                                    type="button"
                                                                    size="icon"
                                                                    variant="ghost"
                                                                    onClick={() => removeSplitLine(index)}
                                                                    className="size-8 text-muted-foreground hover:text-destructive shrink-0"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </Button>
                                                            )}
                                                        </div>

                                                        {/* Amount & Txn Ref */}
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div>
                                                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">
                                                                    Amount (MMK)
                                                                </Label>
                                                                <Input
                                                                    type="number"
                                                                    value={line.amount || ''}
                                                                    onChange={(e) =>
                                                                        updateSplitLine(index, 'amount', parseFloat(e.target.value) || 0)
                                                                    }
                                                                    placeholder="0"
                                                                    className="h-8 font-mono font-bold text-xs text-right rounded-lg"
                                                                />
                                                            </div>
                                                            <div>
                                                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">
                                                                    {isDigital ? 'Txn Ref / Last 4' : 'Notes'}
                                                                </Label>
                                                                <Input
                                                                    type="text"
                                                                    value={line.transaction_ref}
                                                                    onChange={(e) =>
                                                                        updateSplitLine(index, 'transaction_ref', e.target.value)
                                                                    }
                                                                    placeholder={isDigital ? 'e.g. 8492' : 'Optional'}
                                                                    className="h-8 font-mono text-xs rounded-lg"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Split Status Breakdown */}
                                        <div className="rounded-xl border border-border/70 p-3 bg-muted/20 space-y-1.5 text-xs">
                                            <div className="flex justify-between text-muted-foreground">
                                                <span>Total Bill:</span>
                                                <span className="font-mono font-bold">{totalAmount.toLocaleString()} MMK</span>
                                            </div>
                                            <div className="flex justify-between text-foreground">
                                                <span>Total Split Paid:</span>
                                                <span className="font-mono font-bold text-primary">{splitTotalPaid.toLocaleString()} MMK</span>
                                            </div>
                                            <div className="flex justify-between pt-1 border-t border-border/60">
                                                <span className="font-semibold">Remaining:</span>
                                                <span
                                                    className={`font-mono font-black ${
                                                        splitRemaining === 0 ? 'text-primary' : 'text-destructive'
                                                    }`}
                                                >
                                                    {splitRemaining === 0 ? '✓ Balanced' : `${splitRemaining.toLocaleString()} MMK`}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Complete Sale Button */}
                                <Button
                                    type="button"
                                    disabled={
                                        processing ||
                                        totalAmount <= 0 ||
                                        (isSplit ? splitRemaining > 0 : receivedAmount < totalAmount)
                                    }
                                    onClick={completeSale}
                                    className="h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground shadow-sm shadow-primary/30 hover:bg-primary/90 disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle className="mr-2 size-4 animate-spin" />
                                            Processing Sale...
                                        </>
                                    ) : (
                                        <>
                                            <Check className="mr-2 size-5" />
                                            Complete Sale & Print Slip
                                        </>
                                    )}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* On-Screen QR Code Dialog */}
                {(() => {
                    const splitLine = qrSplitIndex !== null ? splitPayments[qrSplitIndex] : null;
                    const qrMethod = splitLine
                        ? availableMethods.find((m) => m.code === splitLine.method_code) || selectedMethod
                        : selectedMethod;
                    const splitOthersSum =
                        qrSplitIndex !== null
                            ? splitPayments
                                  .filter((_, i) => i !== qrSplitIndex)
                                  .reduce((sum, p) => sum + (p.amount || 0), 0)
                            : 0;
                    const qrAmount = splitLine
                        ? splitLine.amount > 0
                            ? splitLine.amount
                            : Math.max(0, totalAmount - splitOthersSum)
                        : totalAmount;
                    const qrRefValue = splitLine ? splitLine.transaction_ref : transactionRef;

                    return (
                        <Dialog
                            open={showQrModal}
                            onOpenChange={(open) => {
                                setShowQrModal(open);
                                if (!open) {
                                    setQrSplitIndex(null);
                                }
                            }}
                        >
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                            <QrCode className="size-5" />
                                        </div>
                                        <div>
                                            <DialogTitle className="text-base font-bold">
                                                {qrMethod.name} Payment QR
                                            </DialogTitle>
                                            <DialogDescription className="text-xs">
                                                Show this QR code to customer for instant mobile scan & payment.
                                            </DialogDescription>
                                        </div>
                                    </div>
                                </DialogHeader>

                                <div className="space-y-4 py-2 text-center">
                                    {/* Exact Amount Banner */}
                                    <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-center">
                                        <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                                            {splitLine ? 'Split Line Amount to Pay' : 'Exact Amount to Pay'}
                                        </span>
                                        <div className="text-2xl font-black text-primary font-mono mt-0.5">
                                            {qrAmount.toLocaleString()} <span className="text-xs">MMK</span>
                                        </div>
                                    </div>

                                    {/* QR Code Container */}
                                    <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-border/80 shadow-inner">
                                        {qrMethod.qr_image ? (
                                            <img
                                                src={qrMethod.qr_image}
                                                alt={qrMethod.name}
                                                className="size-52 object-contain rounded-lg"
                                            />
                                        ) : (
                                            <div className="size-52 flex flex-col items-center justify-center border-2 border-dashed border-muted rounded-xl bg-muted/10 p-4 text-center">
                                                <QrCode className="size-20 text-muted-foreground/60 mb-2" />
                                                <p className="text-xs font-bold text-foreground">{qrMethod.name} Counter QR</p>
                                                <p className="text-[11px] text-muted-foreground mt-1 font-mono">
                                                    {qrMethod.account_number || 'Scan counter standing QR'}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Account Details */}
                                    <div className="bg-muted/30 rounded-xl p-3 text-left space-y-1.5 text-xs border border-border/60">
                                        {qrMethod.account_name && (
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Account Name:</span>
                                                <span className="font-bold text-foreground">{qrMethod.account_name}</span>
                                            </div>
                                        )}
                                        {qrMethod.account_number && (
                                            <div className="flex justify-between items-center">
                                                <span className="text-muted-foreground">Account No:</span>
                                                <span className="font-mono font-bold text-foreground">{qrMethod.account_number}</span>
                                            </div>
                                        )}
                                        <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                                            {qrMethod.instructions ||
                                                'Ask customer for the last 4 digits of the payment transaction slip after transfer.'}
                                        </p>
                                    </div>

                                    {/* Quick Ref Input in Modal */}
                                    <div className="text-left space-y-1">
                                        <Label htmlFor="modal-txn-ref" className="text-xs font-semibold">
                                            Enter Transaction Ref / Last 4 Digits
                                        </Label>
                                        <Input
                                            id="modal-txn-ref"
                                            type="text"
                                            value={qrRefValue}
                                            onChange={(e) => {
                                                if (qrSplitIndex !== null) {
                                                    updateSplitLine(qrSplitIndex, 'transaction_ref', e.target.value);
                                                } else {
                                                    setTransactionRef(e.target.value);
                                                }
                                            }}
                                            placeholder="e.g. 7824"
                                            className="h-9 font-mono text-xs rounded-xl"
                                        />
                                    </div>
                                </div>

                                <DialogFooter>
                                    <Button
                                        type="button"
                                        onClick={() => {
                                            if (qrSplitIndex !== null) {
                                                if (!splitPayments[qrSplitIndex]?.amount) {
                                                    updateSplitLine(qrSplitIndex, 'amount', qrAmount);
                                                }
                                            } else {
                                                setReceivedAmount(totalAmount);
                                            }
                                            setShowQrModal(false);
                                            setQrSplitIndex(null);
                                        }}
                                        className="w-full h-10 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90"
                                    >
                                        <Check className="size-4 mr-1.5" />
                                        Confirmed Payment Done
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    );
                })()}

                {/* 1. Start Shift Modal */}
                <Dialog open={showOpenShiftModal} onOpenChange={setShowOpenShiftModal}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                    <Clock className="size-5" />
                                </div>
                                <div>
                                    <DialogTitle className="text-base font-bold">
                                        Start Cashier Shift
                                    </DialogTitle>
                                    <DialogDescription className="text-xs">
                                        Enter your opening cash float to initialize drawer balance.
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        <div className="space-y-4 py-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="starting-cash" className="text-xs font-bold text-foreground">
                                    Opening Cash Float (MMK)
                                </Label>
                                <Input
                                    id="starting-cash"
                                    type="number"
                                    min={0}
                                    value={startingCash || ''}
                                    onChange={(e) => setStartingCash(parseFloat(e.target.value) || 0)}
                                    placeholder="0"
                                    className="h-11 rounded-xl text-lg font-mono font-bold text-right"
                                />
                                {/* Quick float shortcut buttons */}
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {[0, 30000, 50000, 100000].map((amt) => (
                                        <button
                                            key={amt}
                                            type="button"
                                            onClick={() => setStartingCash(amt)}
                                            className="px-2.5 py-1 rounded-lg border border-border/80 text-[11px] font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary transition-all cursor-pointer"
                                        >
                                            {amt === 0 ? 'No Float (0 MMK)' : `${amt.toLocaleString()} MMK`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="opening-notes" className="text-xs font-semibold text-foreground">
                                    Opening Notes / Remark (Optional)
                                </Label>
                                <Input
                                    id="opening-notes"
                                    type="text"
                                    value={openingNotes}
                                    onChange={(e) => setOpeningNotes(e.target.value)}
                                    placeholder="E.g. Morning Shift, Started with 50K small change..."
                                    className="h-9 text-xs rounded-xl"
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                disabled={isOpeningShift}
                                onClick={handleOpenShift}
                                className="w-full h-11 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                {isOpeningShift ? (
                                    <>
                                        <LoaderCircle className="mr-2 size-4 animate-spin" />
                                        Starting Shift...
                                    </>
                                ) : (
                                    <>
                                        <Check className="mr-2 size-4" />
                                        Open Shift & Start Terminal
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* 2. Cash In / Cash Out Modal */}
                <Dialog open={showMovementModal} onOpenChange={setShowMovementModal}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                    <Wallet className="size-5" />
                                </div>
                                <div>
                                    <DialogTitle className="text-base font-bold">
                                        Drawer Cash In / Out
                                    </DialogTitle>
                                    <DialogDescription className="text-xs">
                                        Record cash float additions or petty cash expenses during shift.
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        <div className="space-y-4 py-2">
                            {/* Type Toggle: Cash In vs Cash Out */}
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setMovementType('cash_in')}
                                    className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        movementType === 'cash_in'
                                            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30'
                                            : 'border-border/70 hover:bg-muted/30 text-muted-foreground'
                                    }`}
                                >
                                    <ArrowDownLeft className="size-4" />
                                    Cash In
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMovementType('cash_out')}
                                    className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        movementType === 'cash_out'
                                            ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30'
                                            : 'border-border/70 hover:bg-muted/30 text-muted-foreground'
                                    }`}
                                >
                                    <ArrowUpRight className="size-4" />
                                    Cash Out
                                </button>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="movement-amount" className="text-xs font-bold text-foreground">
                                    Amount (MMK)
                                </Label>
                                <Input
                                    id="movement-amount"
                                    type="number"
                                    min={1}
                                    value={movementAmount || ''}
                                    onChange={(e) => setMovementAmount(parseFloat(e.target.value) || 0)}
                                    placeholder="0"
                                    className="h-10 rounded-xl font-mono font-bold text-right text-base"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="movement-reason" className="text-xs font-semibold text-foreground">
                                    Reason
                                </Label>
                                <Input
                                    id="movement-reason"
                                    type="text"
                                    value={movementReason}
                                    onChange={(e) => setMovementReason(e.target.value)}
                                    placeholder={movementType === 'cash_in' ? 'E.g. Added 1000/5000 change bills...' : 'E.g. Petty cash for drinking water / ice...'}
                                    className="h-9 text-xs rounded-xl"
                                />
                                {/* Quick reason chips */}
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {(movementType === 'cash_in'
                                        ? ['Added change bills', 'Float from owner', 'Extra change']
                                        : ['Drinking water / Ice', 'Electricity bill / Fuel', 'Cash drop to safe']
                                    ).map((reason) => (
                                        <button
                                            key={reason}
                                            type="button"
                                            onClick={() => setMovementReason(reason)}
                                            className="px-2 py-0.5 rounded-md border border-border/70 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                                        >
                                            {reason}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowMovementModal(false)}
                                className="rounded-xl text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                disabled={isSubmittingMovement || movementAmount <= 0 || !movementReason.trim()}
                                onClick={handleRecordMovement}
                                className="rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
                            >
                                {isSubmittingMovement ? (
                                    <>
                                        <LoaderCircle className="mr-1.5 size-3.5 animate-spin" />
                                        Recording...
                                    </>
                                ) : (
                                    'Record Adjustment'
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* 3. Close Shift & Z-Report Modal */}
                <Dialog open={showCloseShiftModal} onOpenChange={setShowCloseShiftModal}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                    <Clock className="size-5" />
                                </div>
                                <div>
                                    <DialogTitle className="text-base font-bold">
                                        Close Shift & Daily Reconciliation
                                    </DialogTitle>
                                    <DialogDescription className="text-xs">
                                        Count physical cash in drawer to reconcile with system records.
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        {active_shift && (
                            <div className="space-y-4 py-1">
                                {/* Summary Grid */}
                                <div className="grid grid-cols-2 gap-2 text-xs bg-muted/20 p-3 rounded-xl border border-border/70">
                                    <div>
                                        <span className="text-muted-foreground text-[11px] block">Shift Number:</span>
                                        <span className="font-mono font-bold text-foreground">{active_shift.shift_number}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground text-[11px] block">Total Shift Revenue:</span>
                                        <span className="font-mono font-bold text-primary">
                                            {active_shift.metrics.total_sales.toLocaleString()} MMK ({active_shift.metrics.transaction_count} bills)
                                        </span>
                                    </div>
                                    <div className="border-t border-border/50 pt-1.5 mt-1">
                                        <span className="text-muted-foreground text-[11px] block">Opening Float:</span>
                                        <span className="font-mono font-bold text-foreground">
                                            {active_shift.starting_cash.toLocaleString()} MMK
                                        </span>
                                    </div>
                                    <div className="border-t border-border/50 pt-1.5 mt-1">
                                        <span className="text-muted-foreground text-[11px] block">Cash Sales In:</span>
                                        <span className="font-mono font-bold text-emerald-600">
                                            +{active_shift.metrics.cash_sales.toLocaleString()} MMK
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
                                        {active_shift.metrics.expected_cash.toLocaleString()}{' '}
                                        <span className="text-xs font-normal">MMK</span>
                                    </div>
                                </div>

                                {/* Physical Counted Cash Input */}
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="actual-cash" className="text-xs font-bold text-foreground">
                                            Actual Counted Physical Cash (MMK)
                                        </Label>
                                        <button
                                            type="button"
                                            onClick={() => setActualCash(active_shift.metrics.expected_cash)}
                                            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                                        >
                                            Auto-Match Expected
                                        </button>
                                    </div>
                                    <Input
                                        id="actual-cash"
                                        type="number"
                                        min={0}
                                        value={actualCash || ''}
                                        onChange={(e) => setActualCash(parseFloat(e.target.value) || 0)}
                                        placeholder="0"
                                        className="h-11 rounded-xl text-lg font-mono font-bold text-right"
                                    />
                                </div>

                                {/* Discrepancy Live Feedback */}
                                {actualCash > 0 && (
                                    <div
                                        className={`rounded-xl border p-3 flex items-center justify-between ${
                                            actualCash === active_shift.metrics.expected_cash
                                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                                : actualCash > active_shift.metrics.expected_cash
                                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                                : 'border-destructive/30 bg-destructive/10 text-destructive'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2">
                                            {actualCash === active_shift.metrics.expected_cash ? (
                                                <CheckCircle2 className="size-4 text-emerald-600" />
                                            ) : actualCash > active_shift.metrics.expected_cash ? (
                                                <AlertCircle className="size-4 text-amber-600" />
                                            ) : (
                                                <XCircle className="size-4 text-destructive" />
                                            )}
                                            <span className="text-xs font-bold">
                                                {actualCash === active_shift.metrics.expected_cash
                                                    ? 'Drawer Balanced'
                                                    : actualCash > active_shift.metrics.expected_cash
                                                    ? 'Cash Over'
                                                    : 'Cash Short'}
                                            </span>
                                        </div>
                                        <div className="font-mono font-black text-sm">
                                            {actualCash === active_shift.metrics.expected_cash
                                                ? '0 MMK'
                                                : actualCash > active_shift.metrics.expected_cash
                                                ? `+${(actualCash - active_shift.metrics.expected_cash).toLocaleString()} MMK`
                                                : `-${(active_shift.metrics.expected_cash - actualCash).toLocaleString()} MMK`}
                                        </div>
                                    </div>
                                )}

                                {/* Closing Notes */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="closing-notes" className="text-xs font-semibold text-foreground">
                                        Closing Remarks / Reason for Discrepancy (Optional)
                                    </Label>
                                    <Input
                                        id="closing-notes"
                                        type="text"
                                        value={closingNotes}
                                        onChange={(e) => setClosingNotes(e.target.value)}
                                        placeholder="E.g. Handed over drawer to Evening Shift Cashier..."
                                        className="h-9 text-xs rounded-xl"
                                    />
                                </div>
                            </div>
                        )}

                        <DialogFooter className="flex-wrap gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowCloseShiftModal(false)}
                                className="rounded-xl text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isClosingShift || actualCash < 0}
                                onClick={() => handleCloseShift(true)}
                                className="rounded-xl font-bold text-xs gap-1.5"
                            >
                                <Printer className="size-3.5" />
                                Close &amp; Print Z-Report
                            </Button>
                            <Button
                                type="button"
                                disabled={isClosingShift || actualCash < 0}
                                onClick={() => handleCloseShift(false)}
                                className="rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs gap-1.5"
                            >
                                {isClosingShift ? (
                                    <>
                                        <LoaderCircle className="mr-1.5 size-3.5 animate-spin" />
                                        Closing Shift...
                                    </>
                                ) : (
                                    <>
                                        <Check className="size-3.5 mr-1" />
                                        Close Shift
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
