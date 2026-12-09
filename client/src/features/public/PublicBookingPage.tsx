import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
import {
    ApiError,
    apiRequest,
    generateClientRequestId,
} from "../../lib/api.ts";
import { todayDateStr } from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import { PublicLayout } from "./PublicLayout.tsx";
import type { PublicCatalogResponse } from "./PublicServicesPage.tsx";
import { BookingConfirmation } from "./booking/BookingConfirmation.tsx";
import { BookingProgress } from "./booking/BookingProgress.tsx";
import { BookingReviewStep } from "./booking/BookingReviewStep.tsx";
import { BookingSummary } from "./booking/BookingSummary.tsx";
import { CustomerDetailsStep } from "./booking/CustomerDetailsStep.tsx";
import { ServiceSelectionStep } from "./booking/ServiceSelectionStep.tsx";
import { StylistSelectionStep } from "./booking/StylistSelectionStep.tsx";
import type {
    AvailabilityResponse,
    BookingStep,
    PublicBookingConfirmation,
} from "./booking/types.ts";

export function PublicBookingPage() {
    const [searchParams] = useSearchParams();
    const { showSuccess, showError } = useTransactionDialog();
    const initialServiceId = Number(searchParams.get("serviceId"));
    const initialStaffId = Number(searchParams.get("staffId"));

    const [currentStep, setCurrentStep] = useState<BookingStep>(1);
    const [highestReachedStep, setHighestReachedStep] =
        useState<BookingStep>(1);

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() =>
        Number.isInteger(initialServiceId) && initialServiceId > 0
            ? [initialServiceId]
            : [],
    );
    const [selectedStaffId, setSelectedStaffId] = useState<number | null>(() =>
        Number.isInteger(initialStaffId) && initialStaffId > 0
            ? initialStaffId
            : null,
    );
    const [selectedDate, setSelectedDate] = useState<string>(() => todayDateStr());
    const [selectedTime, setSelectedTime] = useState<string | null>(null);

    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerEmail, setCustomerEmail] = useState("");
    const [notes, setNotes] = useState("");

    const [requestId, setRequestId] = useState<string>(() =>
        generateClientRequestId(),
    );
    const [confirmation, setConfirmation] =
        useState<PublicBookingConfirmation | null>(null);

    const {
        data: catalog,
        isLoading: catalogLoading,
        isError: catalogError,
    } = useQuery({
        queryKey: ["public", "catalog"],
        queryFn: () => apiRequest<PublicCatalogResponse>("/public/catalog"),
    });

    const categories = catalog?.categories ?? [];
    const services = catalog?.services ?? [];
    const stylists = useMemo(() => catalog?.stylists ?? [], [catalog]);

    const selectedSummary = useMemo(() => {
        const list = catalog?.services ?? [];
        const chosen = list.filter((s) => selectedServiceIds.includes(s.id));
        return {
            chosen,
            totalPrice: chosen.reduce((sum, s) => sum + s.price, 0),
            totalMinutes: chosen.reduce((sum, s) => sum + s.durationMinutes, 0),
        };
    }, [catalog, selectedServiceIds]);

    const eligibleStylists = useMemo(() => {
        if (selectedServiceIds.length === 0) return stylists;
        return stylists.filter((st) =>
            selectedServiceIds.every((id) => st.serviceIds.includes(id)),
        );
    }, [stylists, selectedServiceIds]);

    const effectiveStaffId =
        selectedStaffId !== null &&
        eligibleStylists.some((s) => s.id === selectedStaffId)
            ? selectedStaffId
            : null;

    const selectedStylist = useMemo(
        () =>
            effectiveStaffId !== null
                ? stylists.find((s) => s.id === effectiveStaffId) ?? null
                : null,
        [stylists, effectiveStaffId],
    );

    const serviceIdsParam = selectedServiceIds.join(",");
    const availabilityQueryKey = [
        "public",
        "availability",
        selectedDate,
        serviceIdsParam,
        effectiveStaffId,
    ] as const;

    const {
        data: availabilityData,
        isLoading: slotsLoading,
        isError: slotsError,
    } = useQuery({
        queryKey: availabilityQueryKey,
        queryFn: () => {
            const staffParam =
                effectiveStaffId !== null ? `&staffId=${effectiveStaffId}` : "";
            return apiRequest<AvailabilityResponse>(
                `/public/availability?date=${selectedDate}&serviceIds=${serviceIdsParam}${staffParam}`,
            );
        },
        enabled: selectedServiceIds.length > 0 && Boolean(selectedDate),
    });

    const maxValidReachableStep: BookingStep = (() => {
        if (selectedServiceIds.length === 0) return 1;
        if (!selectedTime) return Math.min(highestReachedStep, 2) as BookingStep;
        if (
            customerName.trim().length === 0 ||
            customerPhone.trim().length < 3 ||
            (customerEmail.trim().length > 0 &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim()))
        ) {
            return Math.min(highestReachedStep, 3) as BookingStep;
        }
        return highestReachedStep;
    })();

    const scrollToTopCleanly = () => {
        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    };

    const goToStep = (nextStep: BookingStep) => {
        setCurrentStep(nextStep);
        setHighestReachedStep((prev) =>
            nextStep > prev ? nextStep : prev,
        );
        scrollToTopCleanly();
    };

    const toggleService = (id: number) => {
        setSelectedTime(null);
        setSelectedServiceIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const bookMutation = useMutation({
        mutationFn: () =>
            apiRequest<{ booking: PublicBookingConfirmation }>(
                "/public/bookings",
                {
                    method: "POST",
                    body: JSON.stringify({
                        name: customerName.trim(),
                        phone: customerPhone.trim(),
                        email: customerEmail.trim(),
                        notes: notes.trim(),
                        staffId: effectiveStaffId,
                        serviceIds: selectedServiceIds,
                        startAt: `${selectedDate} ${selectedTime}:00`,
                        clientRequestId: requestId,
                    }),
                },
            ),
        onSuccess: async (res) => {
            setConfirmation(res.booking);
            await queryClient.invalidateQueries({
                queryKey: ["public", "availability"],
            });
            scrollToTopCleanly();
            showSuccess(
                "Appointment Reserved",
                `Booking ${res.booking.referenceCode} is confirmed for ${res.booking.customerName}.`,
            );
        },
        onError: async (err) => {
            if (err instanceof ApiError) {
                const isSlotTaken = err.code === "SLOT_UNAVAILABLE";
                if (isSlotTaken) {
                    setSelectedTime(null);
                    await queryClient.invalidateQueries({
                        queryKey: availabilityQueryKey,
                    });
                }
                showError(
                    isSlotTaken
                        ? "Time Slot Unavailable"
                        : "Booking Could Not Be Completed",
                    err.message,
                    isSlotTaken
                        ? {
                              actionLabel: "Pick Another Time",
                              onAction: () => goToStep(2),
                          }
                        : undefined,
                );
                return;
            }
            showError(
                "Connection Error",
                "Unable to complete booking. Please check your connection and try again.",
            );
        },
    });

    const resetBooking = () => {
        setConfirmation(null);
        setCurrentStep(1);
        setHighestReachedStep(1);
        setSelectedTime(null);
        setNotes("");
        setRequestId(generateClientRequestId());
        scrollToTopCleanly();
    };

    if (confirmation) {
        return (
            <PublicLayout
                salonName={confirmation.salonName}
                stylists={catalog?.stylists}
            >
                <BookingConfirmation
                    confirmation={confirmation}
                    onBookAnother={resetBooking}
                />
            </PublicLayout>
        );
    }

    return (
        <PublicLayout
            salonName={catalog?.salonName}
            stylists={catalog?.stylists}
        >
            <div className="space-y-6">
                {/* Page Header + Step Progress */}
                <div className="space-y-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-salon-teal">
                            Online Reservation
                        </p>
                        <h1 className="mt-1 font-serif text-3xl font-semibold text-salon-charcoal sm:text-4xl">
                            Book Your Appointment
                        </h1>
                    </div>

                    <BookingProgress
                        currentStep={currentStep}
                        highestReachedStep={maxValidReachableStep}
                        onStepClick={goToStep}
                    />
                </div>

                {/* Responsive Two-Column Desktop / Stacked Mobile Layout */}
                <div className="grid items-start gap-6 lg:grid-cols-12">
                    {/* Mobile Compact Collapsible Summary (above step on mobile) */}
                    <div className="lg:hidden">
                        <BookingSummary
                            selectedServices={selectedSummary.chosen}
                            totalPrice={selectedSummary.totalPrice}
                            totalDurationMinutes={selectedSummary.totalMinutes}
                            selectedStylist={selectedStylist}
                            selectedDate={selectedDate}
                            selectedTime={selectedTime}
                        />
                    </div>

                    {/* Guided Step Area */}
                    <div className="lg:col-span-8">
                        {currentStep === 1 && (
                            <ServiceSelectionStep
                                categories={categories}
                                services={services}
                                selectedServiceIds={selectedServiceIds}
                                isLoading={catalogLoading}
                                isError={catalogError}
                                onToggleService={toggleService}
                                onNext={() => goToStep(2)}
                            />
                        )}

                        {currentStep === 2 && (
                            <StylistSelectionStep
                                eligibleStylists={eligibleStylists}
                                selectedStaffId={effectiveStaffId}
                                selectedDate={selectedDate}
                                selectedTime={selectedTime}
                                availability={availabilityData}
                                slotsLoading={slotsLoading}
                                slotsError={slotsError}
                                onSelectStaff={(id) => {
                                    setSelectedStaffId(id);
                                    setSelectedTime(null);
                                }}
                                onSelectDate={(d) => {
                                    setSelectedDate(d);
                                    setSelectedTime(null);
                                }}
                                onSelectTime={(t) => setSelectedTime(t)}
                                onBack={() => goToStep(1)}
                                onNext={() => goToStep(3)}
                            />
                        )}

                        {currentStep === 3 && (
                            <CustomerDetailsStep
                                customerName={customerName}
                                customerPhone={customerPhone}
                                customerEmail={customerEmail}
                                notes={notes}
                                onChangeName={setCustomerName}
                                onChangePhone={setCustomerPhone}
                                onChangeEmail={setCustomerEmail}
                                onChangeNotes={setNotes}
                                onBack={() => goToStep(2)}
                                onNext={() => goToStep(4)}
                            />
                        )}

                        {currentStep === 4 && selectedTime && (
                            <BookingReviewStep
                                selectedServices={selectedSummary.chosen}
                                totalPrice={selectedSummary.totalPrice}
                                totalDurationMinutes={
                                    selectedSummary.totalMinutes
                                }
                                selectedStylist={selectedStylist}
                                selectedDate={selectedDate}
                                selectedTime={selectedTime}
                                customerName={customerName}
                                customerPhone={customerPhone}
                                customerEmail={customerEmail}
                                notes={notes}
                                isSubmitting={bookMutation.isPending}
                                onBack={() => goToStep(3)}
                                onConfirm={() => {
                                    bookMutation.mutate();
                                }}
                            />
                        )}
                    </div>

                    {/* Desktop Sticky Sidebar Summary */}
                    <div className="hidden lg:col-span-4 lg:block">
                        <BookingSummary
                            selectedServices={selectedSummary.chosen}
                            totalPrice={selectedSummary.totalPrice}
                            totalDurationMinutes={selectedSummary.totalMinutes}
                            selectedStylist={selectedStylist}
                            selectedDate={selectedDate}
                            selectedTime={selectedTime}
                        />
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
