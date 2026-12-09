import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import {
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    TransactionDialogContext,
    type TransactionDialogOptions,
} from "./transactionDialogContext.ts";

export function TransactionDialogProvider({
    children,
}: {
    children: ReactNode;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const pressedOutsideRef = useRef(false);
    const [activeOptions, setActiveOptions] =
        useState<TransactionDialogOptions | null>(null);

    const closeDialog = useCallback(() => {
        setActiveOptions(null);
    }, []);

    const showDialog = useCallback((options: TransactionDialogOptions) => {
        setActiveOptions(options);
    }, []);

    const showSuccess = useCallback(
        (
            title: string,
            message: string,
            extra?: Omit<
                TransactionDialogOptions,
                "variant" | "title" | "message"
            >,
        ) => {
            setActiveOptions({ variant: "success", title, message, ...extra });
        },
        [],
    );

    const showError = useCallback(
        (
            title: string,
            message: string,
            extra?: Omit<
                TransactionDialogOptions,
                "variant" | "title" | "message"
            >,
        ) => {
            setActiveOptions({ variant: "error", title, message, ...extra });
        },
        [],
    );

    const showInfo = useCallback(
        (
            title: string,
            message: string,
            extra?: Omit<
                TransactionDialogOptions,
                "variant" | "title" | "message"
            >,
        ) => {
            setActiveOptions({ variant: "info", title, message, ...extra });
        },
        [],
    );

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (activeOptions && !dialog.open) {
            dialog.showModal();
        } else if (!activeOptions && dialog.open) {
            dialog.close();
        }
    }, [activeOptions]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const handleClose = () => {
            dialog.returnValue = "";
            setActiveOptions(null);
        };

        dialog.addEventListener("close", handleClose);
        return () => dialog.removeEventListener("close", handleClose);
    }, []);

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

    const contextValue = useMemo(
        () => ({
            showDialog,
            showSuccess,
            showError,
            showInfo,
            closeDialog,
        }),
        [showDialog, showSuccess, showError, showInfo, closeDialog],
    );

    const variant = activeOptions?.variant ?? "info";

    const iconBadgeClass =
        variant === "success"
            ? "bg-salon-mint text-salon-teal"
            : variant === "error"
              ? "bg-salon-error-bg text-salon-error border border-salon-error-border"
              : "bg-salon-cream text-salon-teal border border-salon-beige";

    return (
        <TransactionDialogContext.Provider value={contextValue}>
            {children}

            <dialog
                ref={dialogRef}
                aria-labelledby={titleId}
                {...({ closedby: "any" } as Record<string, string>)}
                className="w-full max-w-md rounded-2xl shadow-2xl"
            >
                {activeOptions && (
                    <div className="rounded-2xl border border-salon-beige/70 bg-white p-5 text-salon-charcoal sm:p-6">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <span
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBadgeClass}`}
                                    aria-hidden="true"
                                >
                                    {variant === "success" ? (
                                        <CheckCircle2 className="h-5 w-5" />
                                    ) : variant === "error" ? (
                                        <AlertCircle className="h-5 w-5" />
                                    ) : (
                                        <Info className="h-5 w-5" />
                                    )}
                                </span>
                                <div>
                                    <h2
                                        id={titleId}
                                        className="font-serif text-lg font-semibold text-salon-charcoal"
                                    >
                                        {activeOptions.title}
                                    </h2>
                                    <p className="mt-1 text-sm leading-relaxed text-salon-charcoal/80">
                                        {activeOptions.message}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeDialog}
                                aria-label="Close message"
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-salon-beige/65 text-salon-charcoal/70 hover:bg-salon-cream"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-salon-beige/40 pt-4">
                            {activeOptions.actionLabel &&
                                activeOptions.onAction && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const cb = activeOptions.onAction;
                                            closeDialog();
                                            cb?.();
                                        }}
                                        className="rounded-full border border-salon-teal bg-salon-mint/60 px-4 py-2 text-xs font-semibold text-salon-teal transition-colors hover:bg-salon-mint sm:text-sm"
                                    >
                                        {activeOptions.actionLabel}
                                    </button>
                                )}
                            <button
                                type="button"
                                autoFocus
                                onClick={closeDialog}
                                className="rounded-full bg-salon-teal px-6 py-2 text-xs font-semibold text-white transition-colors hover:bg-salon-teal-dark sm:text-sm"
                            >
                                {activeOptions.dismissLabel ?? "OK"}
                            </button>
                        </div>
                    </div>
                )}
            </dialog>
        </TransactionDialogContext.Provider>
    );
}
