import { Check, Copy, Printer } from "lucide-react";
import { useState } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
import { useI18n } from "../../i18n/useI18n.ts";
import { formatDateTimeLabel, formatMoney } from "../../lib/dateFormat.ts";
import type { Receipt } from "../../types/salon.ts";

interface ReceiptModalProps {
    receipt: Receipt | null;
    onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!receipt) return;
        const lines = [
            receipt.salonName,
            `Receipt: ${receipt.receiptNumber}`,
            `Date: ${formatDateTimeLabel(receipt.paidAt)}`,
            `Client: ${receipt.clientName}`,
            `Stylist: ${receipt.staffName}`,
            "---",
            ...receipt.services.map(
                (s) => `${s.name} (${s.durationMinutes}m): ${formatMoney(s.price)}`,
            ),
            "---",
            `Total (${t.paymentMethods[receipt.method]}): ${formatMoney(receipt.amount)}`,
        ];
        try {
            await navigator.clipboard.writeText(lines.join("\n"));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard may be unavailable on non-HTTPS contexts
        }
    };

    return (
        <ModalDialog
            open={receipt !== null}
            onClose={onClose}
            title="Salon Receipt"
            subtitle={receipt ? receipt.receiptNumber : undefined}
            maxWidthClass="max-w-md"
        >
            {receipt && (
                <div className="space-y-4">
                    <div className="receipt-print-area rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-900">
                        <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                            <p className="text-base font-bold">{receipt.salonName}</p>
                            <p className="text-xs text-slate-600">
                                {receipt.receiptNumber}
                            </p>
                            <p className="text-xs text-slate-600">
                                {formatDateTimeLabel(receipt.paidAt)}
                            </p>
                        </div>

                        <dl className="mt-3 space-y-1 text-xs">
                            <div className="flex justify-between">
                                <dt className="text-slate-500">Client</dt>
                                <dd className="font-medium">{receipt.clientName}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-slate-500">Stylist</dt>
                                <dd className="font-medium">{receipt.staffName}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-slate-500">Paid by</dt>
                                <dd className="font-medium">
                                    {t.paymentMethods[receipt.method]}
                                </dd>
                            </div>
                        </dl>

                        <ul className="mt-3 space-y-1.5 border-y border-dashed border-slate-300 py-3">
                            {receipt.services.map((svc, idx) => (
                                <li
                                    key={`${svc.name}-${idx}`}
                                    className="flex justify-between gap-2"
                                >
                                    <span>
                                        {svc.name}{" "}
                                        <span className="text-xs text-slate-500">
                                            ({svc.durationMinutes}m)
                                        </span>
                                    </span>
                                    <span className="font-medium">
                                        {formatMoney(svc.price)}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-3 flex items-center justify-between text-base font-bold">
                            <span>Total Paid</span>
                            <span>{formatMoney(receipt.amount)}</span>
                        </div>
                        {receipt.notes && (
                            <p className="mt-2 text-xs text-slate-600">
                                Note: {receipt.notes}
                            </p>
                        )}
                    </div>

                    <div className="no-print flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                        >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            <span>{t.actions.printReceipt}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleCopy()}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                        >
                            {copied ? (
                                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                            ) : (
                                <Copy className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span>{copied ? "Copied!" : t.actions.copyReceipt}</span>
                        </button>
                    </div>
                </div>
            )}
        </ModalDialog>
    );
}
