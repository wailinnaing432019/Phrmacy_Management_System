import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Boxes,
    Calendar,
    DollarSign,
    Layers,
    Loader2,
    Package,
    Save,
} from 'lucide-react';

interface EditPurchasedItemModalProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    editData: any;
    setEditData: (data: any) => void;
}

export default function EditPurchasedItemModal({
    isOpen,
    setIsOpen,
    editData,
    setEditData,
}: EditPurchasedItemModalProps) {
    const [submitting, setSubmitting] = useState(false);

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        const { name, value } = e.target;
        setEditData({ ...editData, [name]: value });
    }

    function handleQtyChange(e: React.ChangeEvent<HTMLInputElement>) {
        const newQty = Number(e.target.value) || 0;
        const sold = Number(editData?.sold_qty) || 0;
        const newAvailable = Math.max(0, newQty - sold);

        setEditData({
            ...editData,
            qty: e.target.value,
            available_qty: newAvailable,
        });
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        router.put(`/purchased-items/${editData.id}`, editData, {
            onSuccess: () => {
                setSubmitting(false);
                setIsOpen(false);
            },
            onError: () => {
                setSubmitting(false);
            },
        });
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="rounded-2xl sm:max-w-lg border-border/80 shadow-lg">
                <DialogHeader className="border-b border-border/60 pb-3">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
                            <Boxes className="size-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-base font-bold text-foreground">
                                Edit Inventory Batch
                            </DialogTitle>
                            <DialogDescription className="text-xs text-muted-foreground">
                                Update purchase quantity, cost price, and expiry tracking for this batch.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {editData && (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* Quantity Summary Card */}
                        <div className="rounded-xl border border-border/70 p-3 bg-muted/30 grid grid-cols-3 gap-2 text-center">
                            <div>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                    Purchased
                                </span>
                                <span className="font-mono text-sm font-bold text-foreground">
                                    {editData.qty || 0}
                                </span>
                            </div>
                            <div>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                    Sold
                                </span>
                                <span className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400">
                                    {editData.sold_qty || 0}
                                </span>
                            </div>
                            <div>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                    Available
                                </span>
                                <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                    {editData.available_qty ?? Math.max(0, (Number(editData.qty) || 0) - (Number(editData.sold_qty) || 0))}
                                </span>
                            </div>
                        </div>

                        {/* Input Fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {/* Purchased Qty */}
                            <div className="space-y-1.5">
                                <Label htmlFor="qty" className="text-xs font-semibold flex items-center gap-1.5">
                                    <Package className="size-3.5 text-primary" />
                                    Purchased Qty <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="qty"
                                    type="number"
                                    min={editData.sold_qty || 0}
                                    name="qty"
                                    value={editData.qty || ''}
                                    onChange={handleQtyChange}
                                    placeholder="e.g. 100"
                                    className="rounded-xl font-mono text-xs h-9"
                                    required
                                />
                                <p className="text-[10px] text-muted-foreground">
                                    Must be ≥ sold qty ({editData.sold_qty || 0})
                                </p>
                            </div>

                            {/* Cost Price */}
                            <div className="space-y-1.5">
                                <Label htmlFor="unit_price" className="text-xs font-semibold flex items-center gap-1.5">
                                    <DollarSign className="size-3.5 text-primary" />
                                    Cost / Unit Price (MMK) <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="unit_price"
                                    type="number"
                                    min={0}
                                    step="1"
                                    name="unit_price"
                                    value={editData.unit_price || ''}
                                    onChange={handleChange}
                                    placeholder="Cost price"
                                    className="rounded-xl font-mono text-xs h-9"
                                    required
                                />
                            </div>

                            {/* MFD Date */}
                            <div className="space-y-1.5">
                                <Label htmlFor="mfd_date" className="text-xs font-semibold flex items-center gap-1.5">
                                    <Calendar className="size-3.5 text-muted-foreground" />
                                    Manufactured Date (MFD)
                                </Label>
                                <Input
                                    id="mfd_date"
                                    type="date"
                                    name="mfd_date"
                                    value={editData.mfd_date || ''}
                                    onChange={handleChange}
                                    className="rounded-xl text-xs h-9"
                                    required
                                />
                            </div>

                            {/* EXP Date */}
                            <div className="space-y-1.5">
                                <Label htmlFor="exp_date" className="text-xs font-semibold flex items-center gap-1.5">
                                    <Calendar className="size-3.5 text-rose-500" />
                                    Expiry Date (EXP) <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="exp_date"
                                    type="date"
                                    name="exp_date"
                                    value={editData.exp_date || ''}
                                    onChange={handleChange}
                                    className="rounded-xl text-xs h-9"
                                    required
                                />
                            </div>
                        </div>

                        <DialogFooter className="flex flex-row items-center justify-end gap-2 pt-3 border-t border-border/60">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsOpen(false)}
                                disabled={submitting}
                                className="rounded-xl text-xs cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={submitting}
                                className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="size-3.5 animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <Save className="size-3.5" />
                                        Update Batch
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
