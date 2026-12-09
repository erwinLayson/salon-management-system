import { CalendarPlus, Menu, Sparkles, UserCheck, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.ts";

interface NavbarProps {
    salonName?: string;
}

export function Navbar({ salonName = "SalonEase" }: NavbarProps) {
    const { user } = useAuth();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const homePath = user ? "/welcome" : "/";
    const isLanding =
        location.pathname === "/" || location.pathname === "/welcome";

    const closeMobile = () => setMobileOpen(false);

    return (
        <header className="sticky top-0 z-30 border-b border-salon-beige/45 bg-salon-cream/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
                {/* Brand */}
                <Link
                    to={homePath}
                    onClick={closeMobile}
                    className="flex items-center gap-3 text-salon-charcoal"
                >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white shadow-xs">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                        <span className="block font-serif text-lg font-semibold leading-none tracking-tight text-salon-charcoal">
                            {salonName}
                        </span>
                        <span className="mt-1 block text-[11px] tracking-wide text-salon-charcoal/70">
                            Your Beauty, Our Passion.
                        </span>
                    </div>
                </Link>

                {/* Desktop Navigation */}
                <nav
                    aria-label="Primary"
                    className="hidden items-center gap-1 lg:flex lg:gap-2"
                >
                    <NavLink
                        to={homePath}
                        end
                        className={({ isActive }) =>
                            `inline-flex min-h-10 items-center px-3 py-2 text-sm font-medium transition-colors ${
                                isActive
                                    ? "text-salon-teal underline decoration-salon-teal decoration-2 underline-offset-8"
                                    : "text-salon-charcoal/80 hover:text-salon-teal"
                            }`
                        }
                    >
                        Home
                    </NavLink>

                    {isLanding ? (
                        <a
                            href="#services"
                            className="inline-flex min-h-10 items-center px-3 py-2 text-sm font-medium text-salon-charcoal/80 transition-colors hover:text-salon-teal"
                        >
                            Services
                        </a>
                    ) : (
                        <NavLink
                            to="/salon"
                            className={({ isActive }) =>
                                `inline-flex min-h-10 items-center px-3 py-2 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "text-salon-teal underline decoration-salon-teal decoration-2 underline-offset-8"
                                        : "text-salon-charcoal/80 hover:text-salon-teal"
                                }`
                            }
                        >
                            Services
                        </NavLink>
                    )}

                    {isLanding ? (
                        <a
                            href="#about"
                            className="inline-flex min-h-10 items-center px-3 py-2 text-sm font-medium text-salon-charcoal/80 transition-colors hover:text-salon-teal"
                        >
                            About Us
                        </a>
                    ) : (
                        <Link
                            to={`${homePath}#about`}
                            className="inline-flex min-h-10 items-center px-3 py-2 text-sm font-medium text-salon-charcoal/80 transition-colors hover:text-salon-teal"
                        >
                            About Us
                        </Link>
                    )}

                    <Link
                        to="/book"
                        className="ml-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-salon-teal px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-salon-teal-dark"
                    >
                        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                        <span>Book Appointment</span>
                    </Link>

                    <Link
                        to={user ? "/" : "/login"}
                        className="ml-1 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-salon-charcoal/15 px-3.5 py-2 text-xs font-medium text-salon-charcoal/75 transition-colors hover:border-salon-teal/40 hover:text-salon-teal"
                    >
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{user ? "Staff Portal" : "Staff Login"}</span>
                    </Link>
                </nav>

                {/* Mobile & Tablet Actions */}
                <div className="flex items-center gap-2 lg:hidden">
                    <Link
                        to="/book"
                        onClick={closeMobile}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-salon-teal px-4 py-2 text-xs font-semibold text-white hover:bg-salon-teal-dark"
                    >
                        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Book</span>
                    </Link>
                    <button
                        type="button"
                        aria-expanded={mobileOpen}
                        aria-controls="public-mobile-nav"
                        aria-label={mobileOpen ? "Close menu" : "Open menu"}
                        onClick={() => setMobileOpen((prev) => !prev)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-salon-beige/60 bg-white text-salon-charcoal"
                    >
                        {mobileOpen ? (
                            <X className="h-5 w-5" aria-hidden="true" />
                        ) : (
                            <Menu className="h-5 w-5" aria-hidden="true" />
                        )}
                    </button>
                </div>
            </div>

            {/* Mobile / Tablet Drawer Menu */}
            {mobileOpen && (
                <nav
                    id="public-mobile-nav"
                    aria-label="Mobile Navigation"
                    className="border-t border-salon-beige/40 bg-salon-cream px-4 py-4 lg:hidden"
                >
                    <ul className="space-y-1">
                        <li>
                            <NavLink
                                to={homePath}
                                end
                                onClick={closeMobile}
                                className={({ isActive }) =>
                                    `flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                                        isActive
                                            ? "bg-salon-mint text-salon-teal"
                                            : "text-salon-charcoal"
                                    }`
                                }
                            >
                                Home
                            </NavLink>
                        </li>
                        <li>
                            {isLanding ? (
                                <a
                                    href="#services"
                                    onClick={closeMobile}
                                    className="flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-salon-charcoal"
                                >
                                    Services
                                </a>
                            ) : (
                                <NavLink
                                    to="/salon"
                                    onClick={closeMobile}
                                    className="flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-salon-charcoal"
                                >
                                    Services
                                </NavLink>
                            )}
                        </li>
                        <li>
                            {isLanding ? (
                                <a
                                    href="#about"
                                    onClick={closeMobile}
                                    className="flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-salon-charcoal"
                                >
                                    About Us
                                </a>
                            ) : (
                                <Link
                                    to={`${homePath}#about`}
                                    onClick={closeMobile}
                                    className="flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-salon-charcoal"
                                >
                                    About Us
                                </Link>
                            )}
                        </li>
                        <li className="pt-2">
                            <Link
                                to="/book"
                                onClick={closeMobile}
                                className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-salon-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                            >
                                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                                <span>Book Appointment</span>
                            </Link>
                        </li>
                        <li>
                            <Link
                                to={user ? "/" : "/login"}
                                onClick={closeMobile}
                                className="mt-1 flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-salon-charcoal/20 bg-white px-4 py-2 text-xs font-medium text-salon-charcoal/80"
                            >
                                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{user ? "Staff Portal" : "Staff Login"}</span>
                            </Link>
                        </li>
                    </ul>
                </nav>
            )}
        </header>
    );
}
