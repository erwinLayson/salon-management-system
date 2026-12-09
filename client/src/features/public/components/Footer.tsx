import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";
import { getOperatingHoursSummary } from "./salonAssets.ts";

interface FooterProps {
    salonName?: string;
    stylists?: PublicCatalogResponse["stylists"];
}

export function Footer({ salonName = "SalonEase", stylists }: FooterProps) {
    const { user } = useAuth();
    const homePath = user ? "/welcome" : "/";
    const operatingHours = getOperatingHoursSummary(stylists);
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-[#202A29] text-[#F8F5EF]">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
                {/* Brand */}
                <div className="space-y-3 md:col-span-5">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#076B61] text-white">
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                            <p className="font-serif text-lg font-semibold leading-none">
                                {salonName}
                            </p>
                            <p className="mt-0.5 text-xs text-[#D9BFA8]">
                                Your Beauty, Our Passion.
                            </p>
                        </div>
                    </div>
                    <p className="max-w-sm text-sm leading-relaxed text-[#F8F5EF]/75">
                        A calm, welcoming salon studio for hair, nails, and skincare
                        — with fast online booking and attentive stylists.
                    </p>
                </div>

                {/* Navigation Links */}
                <div className="space-y-3 md:col-span-3">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9BFA8]">
                        Explore
                    </h2>
                    <ul className="space-y-2 text-sm text-[#F8F5EF]/80">
                        <li>
                            <Link to={homePath} className="hover:text-white">
                                Home
                            </Link>
                        </li>
                        <li>
                            <Link to="/salon" className="hover:text-white">
                                Services
                            </Link>
                        </li>
                        <li>
                            <Link to={`${homePath}#about`} className="hover:text-white">
                                About Us
                            </Link>
                        </li>
                        <li>
                            <Link to="/book" className="hover:text-white">
                                Book Appointment
                            </Link>
                        </li>
                        <li>
                            <Link
                                to={user ? "/" : "/login"}
                                className="hover:text-[#D8EDE6]"
                            >
                                {user ? "Staff Portal" : "Staff Login"}
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* Real Configured Studio Hours (when returned by backend) */}
                <div className="space-y-3 md:col-span-4">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9BFA8]">
                        Studio Availability
                    </h2>
                    {operatingHours.length > 0 ? (
                        <ul className="space-y-1 text-xs text-[#F8F5EF]/80">
                            {operatingHours.map((line) => (
                                <li key={line}>{line}</li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs leading-relaxed text-[#F8F5EF]/75">
                            Check live stylist availability and open appointment slots
                            anytime on our{" "}
                            <Link
                                to="/book"
                                className="font-semibold text-[#D8EDE6] underline underline-offset-4"
                            >
                                online booking page
                            </Link>
                            .
                        </p>
                    )}
                </div>
            </div>

            <div className="border-t border-[#F8F5EF]/10 py-4 text-center text-xs text-[#F8F5EF]/60">
                © {currentYear} {salonName}. All rights reserved.
            </div>
        </footer>
    );
}
