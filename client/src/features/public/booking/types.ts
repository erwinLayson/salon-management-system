export type BookingStep = 1 | 2 | 3 | 4;

export interface AvailabilityResponse {
    date: string;
    totalDurationMinutes: number;
    slots: Array<{
        time: string;
        stylistIds: number[];
    }>;
}

export interface PublicBookingConfirmation {
    bookingId: number;
    referenceCode: string;
    salonName: string;
    customerName: string;
    stylistId: number;
    stylistName: string;
    stylistColorHex: string;
    startAt: string;
    endAt: string;
    totalPrice: number;
    totalDurationMinutes: number;
    services: Array<{
        name: string;
        price: number;
        durationMinutes: number;
    }>;
}

export const BOOKING_STEPS: ReadonlyArray<{
    step: BookingStep;
    title: string;
    shortLabel: string;
}> = [
    { step: 1, title: "Select Services", shortLabel: "Services" },
    { step: 2, title: "Stylist & Time", shortLabel: "Date & Time" },
    { step: 3, title: "Contact Details", shortLabel: "Details" },
    { step: 4, title: "Review & Confirm", shortLabel: "Confirm" },
];
