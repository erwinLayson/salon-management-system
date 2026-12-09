import type { ReactNode } from "react";
import { Footer } from "./components/Footer.tsx";
import { Navbar } from "./components/Navbar.tsx";
import type { PublicCatalogResponse } from "./PublicServicesPage.tsx";

interface PublicLayoutProps {
    salonName?: string;
    stylists?: PublicCatalogResponse["stylists"];
    children: ReactNode;
}

export function PublicLayout({
    salonName = "SalonEase Studio",
    stylists,
    children,
}: PublicLayoutProps) {
    return (
        <div className="flex min-h-dvh flex-col bg-salon-cream text-salon-charcoal">
            <a href="#main-content" className="visually-hidden">
                Skip to main content
            </a>

            <Navbar salonName={salonName} />

            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
            >
                {children}
            </main>

            <Footer salonName={salonName} stylists={stylists} />
        </div>
    );
}
