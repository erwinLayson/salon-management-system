import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell.tsx";
import { AuthProvider } from "./features/auth/AuthContext.tsx";
import { LoginPage } from "./features/auth/LoginPage.tsx";
import { useAuth } from "./features/auth/useAuth.ts";
import { AppointmentDetailModal } from "./features/calendar/AppointmentDetailModal.tsx";
import {
    BookingModal,
    type BookingSeedOptions,
} from "./features/calendar/BookingModal.tsx";
import { CalendarPage } from "./features/calendar/CalendarPage.tsx";
import { ClientsPage } from "./features/clients/ClientsPage.tsx";
import { LandingPage } from "./features/public/LandingPage.tsx";
import { PublicBookingPage } from "./features/public/PublicBookingPage.tsx";
import { PublicServicesPage } from "./features/public/PublicServicesPage.tsx";
import { ReceiptModal } from "./features/sales/ReceiptModal.tsx";
import { SalesPage } from "./features/sales/SalesPage.tsx";
import { ServicesPage } from "./features/services/ServicesPage.tsx";
import { MyHoursPage } from "./features/staff/MyHoursPage.tsx";
import { StaffPage } from "./features/staff/StaffPage.tsx";
import { I18nProvider } from "./i18n/I18nContext.tsx";
import {
    hydrateQueryCache,
    queryClient,
    startQueryCachePersistence,
} from "./lib/queryClient.ts";
import type { Appointment, Receipt } from "./types/salon.ts";

function ProtectedWorkspace() {
    const { user, isLoading } = useAuth();
    const [bookingSeed, setBookingSeed] = useState<BookingSeedOptions | null>(
        null,
    );
    const [selectedAppointment, setSelectedAppointment] =
        useState<Appointment | null>(null);
    const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);

    if (isLoading) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
                Loading SalonEase...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const isOwner = user.role === "owner";

    return (
        <AppShell
            onQuickBook={() =>
                setBookingSeed({ mode: "create", isWalkIn: false })
            }
            onQuickWalkIn={() =>
                setBookingSeed({ mode: "create", isWalkIn: true })
            }
        >
            <Routes>
                <Route
                    path="/"
                    element={
                        <CalendarPage
                            onOpenBooking={(seed) => setBookingSeed(seed)}
                            onSelectAppointment={(appt) =>
                                setSelectedAppointment(appt)
                            }
                        />
                    }
                />
                <Route path="/clients" element={<ClientsPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route
                    path="/staff"
                    element={
                        isOwner ? <StaffPage /> : <Navigate to="/" replace />
                    }
                />
                <Route
                    path="/sales"
                    element={
                        isOwner ? (
                            <SalesPage
                                onOpenReceipt={(receipt) =>
                                    setActiveReceipt(receipt)
                                }
                            />
                        ) : (
                            <Navigate to="/" replace />
                        )
                    }
                />
                <Route
                    path="/my-hours"
                    element={
                        !isOwner ? <MyHoursPage /> : <Navigate to="/" replace />
                    }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            <BookingModal
                seed={bookingSeed}
                onClose={() => setBookingSeed(null)}
            />
            <AppointmentDetailModal
                appointment={selectedAppointment}
                onClose={() => setSelectedAppointment(null)}
                onEdit={(appt) =>
                    setBookingSeed({ mode: "edit", appointment: appt })
                }
                onOpenReceipt={(receipt) => setActiveReceipt(receipt)}
            />
            <ReceiptModal
                receipt={activeReceipt}
                onClose={() => setActiveReceipt(null)}
            />
        </AppShell>
    );
}

function RootRoute() {
    const { user, isLoading } = useAuth();
    if (isLoading) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
                Loading SalonEase...
            </div>
        );
    }
    return user ? <ProtectedWorkspace /> : <LandingPage />;
}

function LoginRoute() {
    const { user, isLoading } = useAuth();
    if (isLoading) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
                Loading SalonEase...
            </div>
        );
    }
    if (user) {
        return <Navigate to="/" replace />;
    }
    return <LoginPage />;
}

export default function App() {
    useEffect(() => {
        hydrateQueryCache();
        return startQueryCachePersistence();
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <I18nProvider>
                <AuthProvider>
                    <BrowserRouter>
                        <Routes>
                            <Route path="/" element={<RootRoute />} />
                            <Route path="/welcome" element={<LandingPage />} />
                            <Route
                                path="/salon"
                                element={<PublicServicesPage />}
                            />
                            <Route
                                path="/book"
                                element={<PublicBookingPage />}
                            />
                            <Route path="/login" element={<LoginRoute />} />
                            <Route path="/*" element={<ProtectedWorkspace />} />
                        </Routes>
                    </BrowserRouter>
                </AuthProvider>
            </I18nProvider>
        </QueryClientProvider>
    );
}
