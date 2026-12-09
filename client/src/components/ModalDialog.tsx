import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalDialogProps {
    open: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    maxWidthClass?: string;
    children: ReactNode;
}

export function ModalDialog({
    open,
    onClose,
    title,
    subtitle,
    maxWidthClass = "max-w-lg",
    children,
}: ModalDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const pressedOutsideRef = useRef(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const handleClose = () => {
            dialog.returnValue = "";
            onClose();
        };

        dialog.addEventListener("close", handleClose);
        return () => dialog.removeEventListener("close", handleClose);
    }, [onClose]);

    // Fallback light-dismiss when closedby attribute is unsupported (e.g. Safari)
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

        const isOutside = (e: PointerEvent) => {
            const rect = dialog.getBoundingClientRect();
            return (
                e.clientX < rect.left ||
                e.clientX > rect.right ||
                e.clientY < rect.top ||
                e.clientY > rect.bottom
            );
        };

        const handleDown = (e: PointerEvent) => {
            pressedOutsideRef.current = isOutside(e);
        };

        const handleUp = (e: PointerEvent) => {
            if (pressedOutsideRef.current && isOutside(e)) {
                dialog.close();
            }
            pressedOutsideRef.current = false;
        };

        dialog.addEventListener("pointerdown", handleDown);
        dialog.addEventListener("pointerup", handleUp);
        return () => {
            dialog.removeEventListener("pointerdown", handleDown);
            dialog.removeEventListener("pointerup", handleUp);
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            {...({ closedby: "any" } as Record<string, string>)}
            className={`w-full ${maxWidthClass} rounded-2xl shadow-2xl`}
        >
            {open && (
                <div className="flex max-h-[90dvh] flex-col overflow-hidden rounded-2xl border border-salon-beige/65 bg-white text-salon-charcoal">
                    <div className="flex items-start justify-between gap-3 border-b border-salon-beige/45 px-5 py-4">
                        <div>
                            <h1
                                id={titleId}
                                className="font-serif text-xl font-semibold leading-snug text-salon-charcoal"
                            >
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-0.5 text-sm text-salon-charcoal/70">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => dialogRef.current?.close()}
                            aria-label="Close modal"
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-salon-beige/70 bg-white text-salon-charcoal hover:bg-salon-cream"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="overflow-y-auto px-5 py-4">{children}</div>
                </div>
            )}
        </dialog>
    );
}
