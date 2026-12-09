import { CalendarPlus, Scissors, Sparkles, UserCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth/useAuth.ts";

interface PublicLayoutProps {
    salonName?: string;
    children: ReactNode;
}

export function PublicLayout({
    salonName = "SalonEase Studio",
    children,
}: PublicLayoutProps) {
    const { user } = useAuth();

    return (
        <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
            <a href="#main-content" className="visually-hidden">
                Skip to main content
            </a>

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <Link
                        to="/salon"
                        className="flex items-center gap-2.5 text-slate-900"
                    >
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
                            <Sparkles className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                            <p className="text-base font-bold leading-tight">
                                {salonName}
                            </p>
                            <p className="text-xs text-slate-500">
                                Online Salon Booking
                            </p>
                        </div>
                    </Link>

                    <nav
                        aria-label="Public Navigation"
                        className="flex flex-wrap items-center gap-2"
                    >
                        <NavLink
                            to="/salon"
                            className={({ isActive }) =>
                                `inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ${
                                    isActive
                                        ? "bg-teal-50 text-teal-800"
                                        : "text-slate-700 hover:bg-slate-100"
                                }`
                            }
                        >
                            <Scissors className="h-4 w-4" aria-hidden="true" />
                            <span>Services</span>
                        </NavLink>

                        <NavLink
                            to="/book"
                            className={({ isActive }) =>
                                `inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold ${
                                    isActive
                                        ? "bg-teal-800 text-white"
                                        : "bg-teal-700 text-white hover:bg-teal-800"
                                }`
                            }
                        >
                            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                            <span>Book Now</span>
                        </NavLink>

                        <Link
                            to={user ? "/" : "/login"}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                            <UserCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{user ? "Staff Dashboard" : "Staff Sign In"}</span>
                        </Link>
                    </nav>
                </div>
            </header>

            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6"
            >
                {children}
            </main>

            <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
                {salonName} • Fast online appointment booking
            </footer>
        </div>
    );
}
