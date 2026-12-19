import {
    formatDuration,
    formatMoney,
    formatReadableDate,
    formatTimeLabel,
} from "../../../lib/dateFormat.ts";
import type { PublicBookingConfirmation } from "./types.ts";

const CHARCOAL: [number, number, number] = [32, 42, 41];
const TEAL: [number, number, number] = [7, 107, 97];
const BEIGE: [number, number, number] = [217, 191, 168];
const MUTED: [number, number, number] = [110, 110, 110];

function pdfMoney(amount: number): string {
    return formatMoney(amount).replace("₱", "PHP ");
}

function pdfDateTime(dateTime: string): string {
    return `${formatReadableDate(dateTime.slice(0, 10))} ${formatTimeLabel(dateTime)}`;
}

export async function downloadBookingReceiptPdf(
    confirmation: PublicBookingConfirmation,
): Promise<void> {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 18;
    const right = pageWidth - margin;
    let y = 24;

    const separator = () => {
        doc.setDrawColor(...BEIGE);
        doc.line(margin, y, right, y);
        y += 7;
    };

    const addRow = (label: string, value: string) => {
        if (y > pageHeight - 30) {
            doc.addPage();
            y = 24;
        }
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...CHARCOAL);
        doc.text(label, margin, y);
        const lines = doc.splitTextToSize(value, 95) as string[];
        doc.text(lines, right, y, { align: "right" });
        y += Math.max(7, lines.length * 5);
    };

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(...CHARCOAL);
    doc.text(confirmation.salonName, pageWidth / 2, y, { align: "center" });
    y += 9;

    doc.setFontSize(11);
    doc.setTextColor(...TEAL);
    doc.text("BOOKING RECEIPT", pageWidth / 2, y, { align: "center" });
    y += 7;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(
        `Reference: ${confirmation.referenceCode}`,
        pageWidth / 2,
        y,
        { align: "center" },
    );
    y += 7;

    separator();

    addRow("Guest", confirmation.customerName);
    addRow(
        "Date & Time",
        `${pdfDateTime(confirmation.startAt)} - ${formatTimeLabel(confirmation.endAt)}`,
    );
    addRow("Stylist", confirmation.stylistName);

    separator();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...CHARCOAL);
    doc.text("Service", margin, y);
    doc.text("Duration", 108, y);
    doc.text("Price", right, y, { align: "right" });
    y += 6;
    separator();

    for (const service of confirmation.services) {
        if (y > pageHeight - 30) {
            doc.addPage();
            y = 24;
        }
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...CHARCOAL);
        const lines = doc.splitTextToSize(service.name, 82) as string[];
        doc.text(lines, margin, y);
        doc.text(formatDuration(service.durationMinutes), 108, y);
        doc.text(pdfMoney(service.price), right, y, { align: "right" });
        y += Math.max(8, lines.length * 5);
    }

    separator();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...CHARCOAL);
    doc.text(
        `Estimated Total (${formatDuration(confirmation.totalDurationMinutes)})`,
        margin,
        y,
    );
    doc.setTextColor(...TEAL);
    doc.text(pdfMoney(confirmation.totalPrice), right, y, { align: "right" });
    y += 12;

    separator();

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    const note = doc.splitTextToSize(
        `Please present this receipt at your appointment. Thank you for booking with ${confirmation.salonName}!`,
        150,
    ) as string[];
    for (const line of note) {
        doc.text(line, pageWidth / 2, y, { align: "center" });
        y += 5;
    }

    doc.save(`${confirmation.referenceCode}-booking-receipt.pdf`);
}
