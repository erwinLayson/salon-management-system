import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTransactionDialog } from "../../../components/feedback/useTransactionDialog.ts";

interface CustomerDetailsStepProps {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    notes: string;
    onChangeName: (value: string) => void;
    onChangePhone: (value: string) => void;
    onChangeEmail: (value: string) => void;
    onChangeNotes: (value: string) => void;
    onBack: () => void;
    onNext: () => void;
}

interface FieldErrors {
    name?: string;
    phone?: string;
    email?: string;
}

function validateCustomerFields(
    name: string,
    phone: string,
    email: string,
): FieldErrors {
    const errors: FieldErrors = {};
    if (name.trim().length === 0) {
        errors.name = "Please enter your full name.";
    }
    if (phone.trim().length < 3) {
        errors.phone = "Please enter a valid phone number (at least 3 digits).";
    }
    if (email.trim().length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.email = "Enter an email address in the format you@example.com.";
    }
    return errors;
}

export function CustomerDetailsStep({
    customerName,
    customerPhone,
    customerEmail,
    notes,
    onChangeName,
    onChangePhone,
    onChangeEmail,
    onChangeNotes,
    onBack,
    onNext,
}: CustomerDetailsStepProps) {
    const { showError } = useTransactionDialog();
    const [touched, setTouched] = useState<{
        name: boolean;
        phone: boolean;
        email: boolean;
    }>({
        name: false,
        phone: false,
        email: false,
    });
    const [submittedOnce, setSubmittedOnce] = useState(false);

    const allErrors = validateCustomerFields(
        customerName,
        customerPhone,
        customerEmail,
    );

    const visibleErrors: FieldErrors = {
        ...(touched.name || submittedOnce ? { name: allErrors.name } : {}),
        ...(touched.phone || submittedOnce ? { phone: allErrors.phone } : {}),
        ...(touched.email || submittedOnce ? { email: allErrors.email } : {}),
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSubmittedOnce(true);
        const firstMsg = allErrors.name ?? allErrors.phone ?? allErrors.email;
        if (firstMsg) {
            const firstInvalidId = allErrors.name
                ? "booking-cust-name"
                : allErrors.phone
                  ? "booking-cust-phone"
                  : "booking-cust-email";
            showError("Check Contact Details", firstMsg, {
                onAction: () => document.getElementById(firstInvalidId)?.focus(),
            });
            document.getElementById(firstInvalidId)?.focus();
            return;
        }
        onNext();
    };

    return (
        <section
            aria-labelledby="step-contact-heading"
            className="salon-fade-up rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs sm:p-6"
        >
            <div className="space-y-1.5 border-b border-salon-beige/40 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                    Step 3 of 4
                </p>
                <h2
                    id="step-contact-heading"
                    className="font-serif text-2xl font-semibold text-salon-charcoal"
                >
                    Your Contact Details
                </h2>
                <p className="text-sm text-salon-charcoal/75">
                    Share how our salon can reach you about your reservation.
                </p>
            </div>

            <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="booking-cust-name"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Full Name{" "}
                            <span className="text-salon-teal" aria-hidden="true">
                                *
                            </span>
                        </label>
                        <input
                            id="booking-cust-name"
                            name="name"
                            type="text"
                            autoComplete="name"
                            required
                            placeholder="e.g., Maria Santos"
                            aria-invalid={Boolean(visibleErrors.name)}
                            aria-describedby={
                                visibleErrors.name
                                    ? "booking-cust-name-error"
                                    : undefined
                            }
                            value={customerName}
                            onBlur={() =>
                                setTouched((prev) => ({ ...prev, name: true }))
                            }
                            onChange={(e) => onChangeName(e.target.value)}
                            className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-salon-charcoal ${
                                visibleErrors.name
                                    ? "border-salon-error bg-salon-error-bg"
                                    : "border-salon-beige focus:border-salon-teal"
                            }`}
                        />
                        {visibleErrors.name && (
                            <p
                                id="booking-cust-name-error"
                                className="mt-1 text-xs font-medium text-salon-error"
                            >
                                {visibleErrors.name}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="booking-cust-phone"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Phone Number{" "}
                            <span className="text-salon-teal" aria-hidden="true">
                                *
                            </span>
                        </label>
                        <input
                            id="booking-cust-phone"
                            name="phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            required
                            placeholder="e.g., 0917 123 4567"
                            aria-invalid={Boolean(visibleErrors.phone)}
                            aria-describedby={
                                visibleErrors.phone
                                    ? "booking-cust-phone-error"
                                    : undefined
                            }
                            value={customerPhone}
                            onBlur={() =>
                                setTouched((prev) => ({ ...prev, phone: true }))
                            }
                            onChange={(e) => onChangePhone(e.target.value)}
                            className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-salon-charcoal ${
                                visibleErrors.phone
                                    ? "border-salon-error bg-salon-error-bg"
                                    : "border-salon-beige focus:border-salon-teal"
                            }`}
                        />
                        {visibleErrors.phone && (
                            <p
                                id="booking-cust-phone-error"
                                className="mt-1 text-xs font-medium text-salon-error"
                            >
                                {visibleErrors.phone}
                            </p>
                        )}
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="booking-cust-email"
                        className="block text-sm font-semibold text-salon-charcoal"
                    >
                        Email Address{" "}
                        <span className="text-xs font-normal text-salon-charcoal/55">
                            (optional)
                        </span>
                    </label>
                    <input
                        id="booking-cust-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        aria-invalid={Boolean(visibleErrors.email)}
                        aria-describedby={
                            visibleErrors.email
                                ? "booking-cust-email-error"
                                : undefined
                        }
                        value={customerEmail}
                        onBlur={() =>
                            setTouched((prev) => ({ ...prev, email: true }))
                        }
                        onChange={(e) => onChangeEmail(e.target.value)}
                        className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-salon-charcoal ${
                            visibleErrors.email
                                ? "border-salon-error bg-salon-error-bg"
                                : "border-salon-beige focus:border-salon-teal"
                        }`}
                    />
                    {visibleErrors.email && (
                        <p
                            id="booking-cust-email-error"
                            className="mt-1 text-xs font-medium text-salon-error"
                        >
                            {visibleErrors.email}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="booking-cust-notes"
                        className="block text-sm font-semibold text-salon-charcoal"
                    >
                        Notes or Allergies{" "}
                        <span className="text-xs font-normal text-salon-charcoal/55">
                            (optional)
                        </span>
                    </label>
                    <textarea
                        id="booking-cust-notes"
                        name="notes"
                        rows={3}
                        placeholder="Share styling requests, hair/skin sensitivities, or preferred products..."
                        value={notes}
                        onChange={(e) => onChangeNotes(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-salon-beige bg-white px-3.5 py-2.5 text-salon-charcoal focus:border-salon-teal"
                    />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-salon-beige/40 pt-4 sm:flex-row sm:justify-between">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-salon-beige bg-white px-6 py-3 text-sm font-semibold text-salon-charcoal transition-colors hover:bg-salon-cream"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to Date &amp; Time</span>
                    </button>
                    <button
                        type="submit"
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-salon-teal px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                    >
                        <span>Review Booking</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            </form>
        </section>
    );
}
