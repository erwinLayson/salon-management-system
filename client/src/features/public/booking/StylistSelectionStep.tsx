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
            className="salon-fade-up space-y-6 rounded-2xl border border-[#D9BFA8]/65 bg-white p-5 shadow-xs sm:p-6"
        >
            <div className="space-y-1.5 border-b border-[#D9BFA8]/40 pb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#076B61]">
                    Step 2 of 4
                </p>
                <h2
                    id="step-schedule-heading"
                    className="font-serif text-2xl font-semibold text-[#202A29]"
                >
                    Pick Stylist, Date &amp; Time
                </h2>
                <p className="text-sm text-[#202A29]/75">
                    Select a preferred specialist or let us assign the first
                    available stylist.
                </p>
            </div>

            {stepError && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
                >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepError}</span>
                </div>
            )}

            {/* Stylist Cards */}
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#076B61]" aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#202A29]">
                        Choose Your Stylist
                    </span>
                </div>

                {eligibleStylists.length === 0 ? (
                    <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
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
                                    ? "border-[#076B61] bg-[#D8EDE6]/45 ring-1 ring-[#076B61]"
                                    : "border-[#D9BFA8]/65 bg-white hover:border-[#076B61]/55 hover:bg-[#F8F5EF]/70"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#076B61]/10 text-[#076B61]">
                                    <Users className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-[#202A29]">
                                        Any Available Stylist
                                    </p>
                                    <p className="text-xs text-[#202A29]/65">
                                        Earliest matching openings
                                    </p>
                                </div>
                            </div>
                            {selectedStaffId === null && (
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#076B61] text-white">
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
                                            ? "border-[#076B61] bg-[#D8EDE6]/45 ring-1 ring-[#076B61]"
                                            : "border-[#D9BFA8]/65 bg-white hover:border-[#076B61]/55 hover:bg-[#F8F5EF]/70"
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
                                            <p className="truncate text-sm font-semibold text-[#202A29]">
                                                {stylist.name}
                                            </p>
                                            <p className="truncate text-xs text-[#202A29]/65">
                                                {summarizeWorkingDays(
                                                    stylist.schedules,
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    {active && (
                                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#076B61] text-white">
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
            <div className="border-t border-[#D9BFA8]/40 pt-5">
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
            <div className="border-t border-[#D9BFA8]/40 pt-5">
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

            <div className="flex flex-col-reverse gap-3 border-t border-[#D9BFA8]/40 pt-4 sm:flex-row sm:justify-between">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#D9BFA8] bg-white px-6 py-3 text-sm font-semibold text-[#202A29] transition-colors hover:bg-[#F8F5EF]"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back to Services</span>
                </button>
                <button
                    type="button"
                    onClick={handleContinue}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#076B61] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#05524A]"
                >
                    <span>Continue to Details</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </section>
    );
}
