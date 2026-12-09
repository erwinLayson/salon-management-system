import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { apiRequest } from "../../lib/api.ts";
import { BookingCTA } from "./components/BookingCTA.tsx";
import { FeaturedServices } from "./components/FeaturedServices.tsx";
import { Footer } from "./components/Footer.tsx";
import { HeroSection } from "./components/HeroSection.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { SalonGallery } from "./components/SalonGallery.tsx";
import { WhyChooseUs } from "./components/WhyChooseUs.tsx";
import type { PublicCatalogResponse } from "./PublicServicesPage.tsx";

export function LandingPage() {
    const location = useLocation();
    const {
        data: catalog,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["public", "catalog"],
        queryFn: () => apiRequest<PublicCatalogResponse>("/public/catalog"),
    });

    useEffect(() => {
        if (!location.hash) return;
        const targetId = location.hash.slice(1);
        const target = document.getElementById(targetId);
        if (target) {
            target.scrollIntoView();
        }
    }, [location.hash]);

    const salonName = catalog?.salonName ?? "SalonEase Studio";

    return (
        <div className="flex min-h-dvh flex-col bg-salon-cream text-salon-charcoal">
            <a href="#main-content" className="visually-hidden">
                Skip to main content
            </a>

            <Navbar salonName={salonName} />

            <main id="main-content" tabIndex={-1} className="flex-1">
                <HeroSection
                    salonName={salonName}
                    serviceCount={catalog?.services.length ?? 0}
                    stylistCount={catalog?.stylists.length ?? 0}
                />

                <FeaturedServices
                    catalog={catalog}
                    isLoading={isLoading}
                    isError={isError}
                />

                <WhyChooseUs stylists={catalog?.stylists} />

                <SalonGallery />

                <BookingCTA />
            </main>

            <Footer salonName={salonName} stylists={catalog?.stylists} />
        </div>
    );
}
