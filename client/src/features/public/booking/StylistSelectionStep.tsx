import { AlertCircle, ArrowLeft, ArrowRight, Check, Users } from "lucide-react";
import { useState } from "react";
import { DAY_SHORT_LABELS } from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";
import { DateSelection } from "./DateSelection.tsx";
import { TimeSlotSelection } from "./TimeSlotSelection.tsx";
import type { AvailabilityResponse } from "./types.ts";

interface StylistSelectionStepProps {
    eligibleStylists: PublicCatalogResponse["stylists"];
    selectedStaffId: number | null;
    selectedDate: string;
    selectedTime: string | null;
    availability: AvailabilityResponse | undefined;
    slotsLoading: boolean;
    slotsError: boolean;
    onSelectStaff: (staffId: number | null) => void;
    onSelectDate: (dateStr: string) => void;
    onSelectTime: (timeStr: string) => void;
    onBack: () => void;
    onNext: () => void;
}

function summarizeWorkingDays(
    schedules: PublicCatalogResponse["stylists"][number]["schedules"],
): string {
    const working = schedules.filter((s) => s.isWorking);
    if (working.length === 0) return "Schedule on request";
    return working.map((s) => DAY_SHORT_LABELS[s.dayOfWeek]).join(", ");
}

export function StylistSelectionStep({
    eligibleStylists,
    selectedStaffId,
    selectedDate,
    selectedTime,
    availability,
    slotsLoading,
    slotsError,
    onSelectStaff,
    onSelectDate,
    onSelectTime,
    onBack,
    onNext,
}: StylistSelectionStepProps) {
    const [stepError, setStepError] = useState<string | null>(null);

    const handleContinue = () => {
        const availableSet = new Set(
            (availability?.slots ?? []).map((s) => s.time),
        );
        if (!selectedTime || !availableSet.has(selectedTime)) {
            setStepError("Please choose an available date and time slot.");
            return;
        }
        setStepError(null);
        onNext();
    };

    return (
        <section
            aria-labelledby="step-schedule-heading"
            className="salon-fade-up space-y-6 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs sm:p-6"
        >
            <div className="space-y-1.5 border-b border-salon-beige/40 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                    Step 2 of 4
                </p>
                <h2
                    id="step-schedule-heading"
                    className="font-serif text-2xl font-semibold text-salon-charcoal"
                >
                    Pick Stylist, Date &amp; Time
                </h2>
                <p className="text-sm text-salon-charcoal/75">
                    Select a preferred specialist or let us assign the first
                    available stylist.
                </p>
            </div>

            {stepError && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-salon-error-border bg-salon-error-bg px-4 py-3 text-sm text-salon-error"
                >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepError}</span>
                </div>
            )}

            {/* Stylist Cards */}
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-salon-teal" aria-hidden="true" />
                    <span className="text-sm font-semibold text-salon-charcoal">
                        Choose Your Stylist
                    </span>
                </div>

                {eligibleStylists.length === 0 ? (
                    <p className="rounded-xl border border-salon-beige bg-salon-cream px-4 py-3 text-sm text-salon-charcoal">
                        No stylist currently covers this exact combination of
                        services together. Try selecting fewer services or booking
                        separately.
                    </p>
                ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                        <button
                            type="button"
                            aria-pressed={selectedStaffId === null}
                            onClick={() => {
                                setStepError(null);
                                onSelectStaff(null);
                            }}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                                selectedStaffId === null
                                    ? "border-salon-teal bg-salon-mint/45 ring-1 ring-salon-teal"
                                    : "border-salon-beige/65 bg-white hover:border-salon-teal/55 hover:bg-salon-cream/70"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-salon-teal/10 text-salon-teal">
                                    <Users className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-salon-charcoal">
                                        Any Available Stylist
                                    </p>
                                    <p className="text-xs text-salon-charcoal/65">
                                        Earliest matching openings
                                    </p>
                                </div>
                            </div>
                            {selectedStaffId === null && (
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white">
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                </span>
                            )}
                        </button>

                        {eligibleStylists.map((stylist) => {
                            const active = selectedStaffId === stylist.id;
                            return (
                                <button
                                    key={stylist.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => {
                                        setStepError(null);
                                        onSelectStaff(stylist.id);
                                    }}
                                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                                        active
                                            ? "border-salon-teal bg-salon-mint/45 ring-1 ring-salon-teal"
                                            : "border-salon-beige/65 bg-white hover:border-salon-teal/55 hover:bg-salon-cream/70"
                                    }`}
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                            style={{
                                                backgroundColor: stylist.colorHex,
                                            }}
                                            aria-hidden="true"
                                        >
                                            {stylist.name.charAt(0).toUpperCase()}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-salon-charcoal">
                                                {stylist.name}
                                            </p>
                                            <p className="truncate text-xs text-salon-charcoal/65">
                                                {summarizeWorkingDays(
                                                    stylist.schedules,
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    {active && (
                                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white">
                                            <Check
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Date Picker Strip */}
            <div className="border-t border-salon-beige/40 pt-5">
                <DateSelection
                    selectedDate={selectedDate}
                    eligibleStylists={eligibleStylists}
                    selectedStaffId={selectedStaffId}
                    onSelectDate={(d) => {
                        setStepError(null);
                        onSelectDate(d);
                    }}
                />
            </div>

            {/* Time Grid */}
            <div className="border-t border-salon-beige/40 pt-5">
                <TimeSlotSelection
                    selectedDate={selectedDate}
                    selectedTime={selectedTime}
                    selectedStaffId={selectedStaffId}
                    eligibleStylists={eligibleStylists}
                    availability={availability}
                    isLoading={slotsLoading}
                    isError={slotsError}
                    onSelectTime={(t) => {
                        setStepError(null);
                        onSelectTime(t);
                    }}
                />
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-salon-beige/40 pt-4 sm:flex-row sm:justify-between">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-salon-beige bg-white px-6 py-3 text-sm font-semibold text-salon-charcoal transition-colors hover:bg-salon-cream"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back to Services</span>
                </button>
                <button
                    type="button"
                    onClick={handleContinue}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-salon-teal px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                >
                    <span>Continue to Details</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </section>
    );
}
