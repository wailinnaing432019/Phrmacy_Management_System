import InputError from "@/components/input-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "@inertiajs/react";

export default function PrintBarcode({ medicineId, onClose }: { medicineId: number; onClose: () => void }) {
    const { data, setData, post, processing, errors } = useForm({
        qty: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.qty || Number(data.qty) < 1) return;

        // Open PDF preview in a new tab
        const url = route('medicines.printBarcodes', medicineId) + `?qty=${data.qty}`;
        window.open(url, '_blank');

        // Reset form and close modal
        setData('qty', '');
        onClose();
    };
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <Label htmlFor="qty" className="text-xs font-semibold">Quantity to Print</Label>
                <Input
                    id="qty"
                    type="number"
                    min={1}
                    value={data.qty}
                    onChange={(e) => setData('qty', e.target.value)}
                    placeholder="Enter quantity of barcode stickers (e.g. 5, 10, 20)"
                    className="mt-1.5 h-9 rounded-xl text-xs"
                />
                <InputError message={errors.qty} />
                <p className="text-[11px] text-muted-foreground mt-1">
                    Prints 5 barcode stickers per row across full A4 sheet width.
                </p>
            </div>

            <Button type="submit" disabled={processing} className="w-full rounded-xl text-xs font-bold cursor-pointer">
                Print Barcode Stickers
            </Button>
        </form>
    );
}