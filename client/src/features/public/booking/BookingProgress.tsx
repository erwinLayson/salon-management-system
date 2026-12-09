import { Check } from "lucide-react";
import { BOOKING_STEPS, type BookingStep } from "./types.ts";

interface BookingProgressProps {
    currentStep: BookingStep;
    highestReachedStep: BookingStep;
    onStepClick: (step: BookingStep) => void;
}

export function BookingProgress({
    currentStep,
    highestReachedStep,
    onStepClick,
}: BookingProgressProps) {
    return (
        <nav aria-label="Booking progress" className="w-full">
            <ol className="grid grid-cols-4 gap-2 sm:gap-3">
                {BOOKING_STEPS.map((item) => {
                    const isCompleted = item.step < currentStep;
                    const isCurrent = item.step === currentStep;
                    const canNavigate =
                        item.step !== currentStep &&
                        item.step <= highestReachedStep;

                    return (
                        <li key={item.step} className="min-w-0">
                            <button
                                type="button"
                                disabled={!canNavigate}
                                aria-current={isCurrent ? "step" : undefined}
                                onClick={() => {
                                    if (canNavigate) {
                                        onStepClick(item.step);
                                    }
                                }}
                                className={`group flex w-full flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition-all sm:p-3 ${
                                    isCurrent
                                        ? "border-salon-teal bg-white shadow-xs"
                                        : isCompleted
                                          ? "border-salon-teal/30 bg-salon-mint/55 hover:border-salon-teal"
                                          : canNavigate
                                            ? "border-salon-beige/65 bg-white/90 hover:border-salon-teal"
                                            : "border-salon-beige/50 bg-white/60 opacity-75"
                                } ${canNavigate ? "cursor-pointer" : "cursor-default"}`}
                            >
                                <div className="flex w-full items-center justify-between gap-1">
                                    <span
                                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                                            isCurrent
                                                ? "bg-salon-teal text-white"
                                                : isCompleted
                                                  ? "bg-salon-teal text-white"
                                                  : "bg-salon-cream text-salon-charcoal/70"
                                        }`}
                                    >
                                        {isCompleted ? (
                                            <Check
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            item.step
                                        )}
                                    </span>

                                    <span
                                        className={`hidden h-1 flex-1 rounded-full transition-colors sm:block ${
                                            isCompleted || isCurrent
                                                ? "bg-salon-teal"
                                                : "bg-salon-beige/40"
                                        }`}
                                        aria-hidden="true"
                                    />
                                </div>

                                <span
                                    className={`w-full truncate text-[11px] font-semibold sm:text-xs ${
                                        isCurrent
                                            ? "text-salon-teal"
                                            : isCompleted
                                              ? "text-salon-charcoal"
                                              : "text-salon-charcoal/60"
                                    }`}
                                >
                                    <span className="sm:hidden">{item.shortLabel}</span>
                                    <span className="hidden sm:inline">{item.title}</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
