import { Download, ReceiptText } from "lucide-react";
import { useState } from "react";
import { ModalDialog } from "../../../components/ModalDialog.tsx";
import {
    formatDateTimeLabel,
    formatDuration,
    formatMoney,
    formatTimeLabel,
} from "../../../lib/dateFormat.ts";
import { downloadBookingReceiptPdf } from "./bookingReceiptPdf.ts";
import type { PublicBookingConfirmation } from "./types.ts";

interface BookingReceiptProps {
    confirmation: PublicBookingConfirmation;
}

export function BookingReceipt({ confirmation }: BookingReceiptProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState<string | null>(null);

    const handleDownload = async () => {
        setIsDownloading(true);
        setDownloadError(null);
        try {
            await downloadBookingReceiptPdf(confirmation);
        } catch {
            setDownloadError("Could not create the PDF. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="no-print mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-salon-teal/50 bg-white px-5 py-3 text-sm font-semibold text-salon-teal transition-colors hover:bg-salon-mint/60"
            >
                <ReceiptText className="h-4 w-4" aria-hidden="true" />
                <span>View / Download Receipt</span>
            </button>

            <ModalDialog
                open={isOpen}
                onClose={() => setIsOpen(false)}
                title="Booking Receipt"
                subtitle={confirmation.referenceCode}
                maxWidthClass="max-w-md"
            >
                <div className="space-y-4">
                    <div className="receipt-print-area rounded-xl border border-dashed border-salon-beige bg-white p-5 text-sm text-salon-charcoal">
                        <div className="border-b border-dashed border-salon-beige pb-3 text-center">
                            <p className="font-serif text-lg font-semibold">
                                {confirmation.salonName}
                            </p>
                            <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                                Booking Receipt
                            </p>
                            <p className="mt-1 text-xs text-salon-charcoal/70">
                                Reference: {confirmation.referenceCode}
                            </p>
                        </div>

                        <dl className="mt-3 space-y-1.5 text-xs">
                            <div className="flex justify-between gap-3">
                                <dt className="text-salon-charcoal/65">Guest</dt>
                                <dd className="text-right font-medium">
                                    {confirmation.customerName}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-salon-charcoal/65">Date &amp; Time</dt>
                                <dd className="text-right font-medium">
                                    {formatDateTimeLabel(confirmation.startAt)} –{" "}
                                    {formatTimeLabel(confirmation.endAt)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-salon-charcoal/65">Stylist</dt>
                                <dd className="text-right font-medium">
                                    {confirmation.stylistName}
                                </dd>
                            </div>
                        </dl>

                        <ul className="mt-3 space-y-1.5 border-y border-dashed border-salon-beige py-3">
                            {confirmation.services.map((service, idx) => (
                                <li
                                    key={`${service.name}-${idx}`}
                                    className="flex justify-between gap-2"
                                >
                                    <span>
                                        {service.name}{" "}
                                        <span className="text-xs text-salon-charcoal/60">
                                            ({formatDuration(service.durationMinutes)})
                                        </span>
                                    </span>
                                    <span className="font-medium">
                                        {formatMoney(service.price)}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-3 flex items-baseline justify-between gap-2">
                            <span className="font-semibold">
                                Estimated Total (
                                {formatDuration(confirmation.totalDurationMinutes)})
                            </span>
                            <span className="font-serif text-xl font-semibold text-salon-teal">
                                {formatMoney(confirmation.totalPrice)}
                            </span>
                        </div>

                        <p className="mt-4 border-t border-dashed border-salon-beige pt-3 text-center text-xs text-salon-charcoal/65">
                            Please present this receipt at your appointment.
                            Thank you for booking with {confirmation.salonName}!
                        </p>
                    </div>

                    <div className="no-print space-y-2">
                        <button
                            type="button"
                            onClick={() => void handleDownload()}
                            disabled={isDownloading}
                            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-salon-teal px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark disabled:cursor-wait disabled:opacity-70"
                        >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            <span>
                                {isDownloading ? "Preparing PDF..." : "Download PDF"}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-salon-beige bg-white px-5 py-2.5 text-sm font-semibold text-salon-charcoal transition-colors hover:bg-salon-cream"
                        >
                            Close Preview
                        </button>
                        {downloadError && (
                            <p
                                role="alert"
                                className="rounded-xl border border-salon-error-border bg-salon-error-bg px-3.5 py-2 text-center text-xs text-salon-error"
                            >
                                {downloadError}
                            </p>
                        )}
                    </div>
                </div>
            </ModalDialog>
        </>
    );
}
