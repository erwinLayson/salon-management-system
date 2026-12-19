import { ArrowLeft, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth.ts";

interface PublicBookingLayoutProps {
    salonName?: string;
    children: ReactNode;
}

export function PublicBookingLayout({
    salonName = "SalonEase Studio",
    children,
}: PublicBookingLayoutProps) {
    const { user } = useAuth();
    const homePath = user ? "/welcome" : "/";

    return (
        <div className="flex min-h-dvh flex-col bg-salon-cream text-salon-charcoal">
            <a href="#main-content" className="visually-hidden">
                Skip to main content
            </a>

            <header className="border-b border-salon-beige/45 bg-salon-cream/95">
                <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
                    <Link
                        to={homePath}
                        className="flex items-center gap-2.5 text-salon-charcoal"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white">
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span>
                            <span className="block font-serif text-lg font-semibold leading-none tracking-tight">
                                {salonName}
                            </span>
                            <span className="mt-1 block text-[11px] tracking-wide text-salon-charcoal/70">
                                Your Beauty, Our Passion.
                            </span>
                        </span>
                    </Link>

                    <Link
                        to={homePath}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal transition-colors hover:border-salon-teal hover:bg-salon-mint/60 hover:text-salon-teal"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to Home</span>
                    </Link>
                </div>
            </header>

            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
            >
                {children}
            </main>
        </div>
    );
}
