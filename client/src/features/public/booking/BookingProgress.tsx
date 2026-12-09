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
                                        ? "border-[#076B61] bg-white shadow-xs"
                                        : isCompleted
                                          ? "border-[#076B61]/30 bg-[#D8EDE6]/55 hover:border-[#076B61]"
                                          : canNavigate
                                            ? "border-[#D9BFA8]/65 bg-white/90 hover:border-[#076B61]"
                                            : "border-[#D9BFA8]/50 bg-white/60 opacity-75"
                                } ${canNavigate ? "cursor-pointer" : "cursor-default"}`}
                            >
                                <div className="flex w-full items-center justify-between gap-1">
                                    <span
                                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                                            isCurrent
                                                ? "bg-[#076B61] text-white"
                                                : isCompleted
                                                  ? "bg-[#076B61] text-white"
                                                  : "bg-[#F8F5EF] text-[#202A29]/70"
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
                                                ? "bg-[#076B61]"
                                                : "bg-[#D9BFA8]/40"
                                        }`}
                                        aria-hidden="true"
                                    />
                                </div>

                                <span
                                    className={`w-full truncate text-[11px] font-semibold sm:text-xs ${
                                        isCurrent
                                            ? "text-[#076B61]"
                                            : isCompleted
                                              ? "text-[#202A29]"
                                              : "text-[#202A29]/60"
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
