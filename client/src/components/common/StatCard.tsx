import type { LucideIcon } from "lucide-react";

interface StatCardProps {
    label: string;
    value: string | number;
    hint?: string;
    icon: LucideIcon;
    highlight?: boolean;
}

export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    highlight = false,
}: StatCardProps) {
    return (
        <div
            className={`rounded-xl border p-4 shadow-xs transition-colors ${
                highlight
                    ? "border-salon-teal bg-salon-teal text-white"
                    : "border-salon-beige/65 bg-white text-salon-charcoal"
            }`}
        >
            <div className="flex items-start justify-between gap-2">
                <p
                    className={`text-xs font-semibold uppercase tracking-wider ${
                        highlight ? "text-salon-mint" : "text-salon-charcoal/65"
                    }`}
                >
                    {label}
                </p>
                <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        highlight
                            ? "bg-white/15 text-white"
                            : "bg-salon-mint/60 text-salon-teal"
                    }`}
                    aria-hidden="true"
                >
                    <Icon className="h-4 w-4" />
                </span>
            </div>
            <p className="mt-2 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
                {value}
            </p>
            {hint && (
                <p
                    className={`mt-1 text-xs ${
                        highlight ? "text-salon-mint/90" : "text-salon-charcoal/65"
                    }`}
                >
                    {hint}
                </p>
            )}
        </div>
    );
}
