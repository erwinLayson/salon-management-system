import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell.tsx";
<<<<<<< HEAD
import { TransactionDialogProvider } from "./components/feedback/TransactionDialogProvider.tsx";
=======
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
import { AdminDashboardPage } from "./features/admin/dashboard/AdminDashboardPage.tsx";
import { ReportsPage } from "./features/admin/reports/ReportsPage.tsx";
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
import { StaffDashboardPage } from "./features/staff/dashboard/StaffDashboardPage.tsx";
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
            <div className="flex min-h-dvh items-center justify-center bg-salon-cream text-sm font-medium text-salon-charcoal/70">
                Loading SalonEase...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const isOwner = user.role === "owner";
    const defaultHome = isOwner ? "/admin" : "/staff";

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
                {/* Admin (Owner) Routes */}
                <Route
                    path="/admin"
                    element={
                        isOwner ? (
                            <AdminDashboardPage
                                onSelectAppointment={(appt) =>
                                    setSelectedAppointment(appt)
                                }
                                onOpenReceipt={(receipt) =>
                                    setActiveReceipt(receipt)
                                }
                            />
                        ) : (
                            <Navigate to="/staff" replace />
                        )
                    }
                />
                <Route
                    path="/admin/calendar"
                    element={
                        isOwner ? (
                            <CalendarPage
                                onOpenBooking={(seed) => setBookingSeed(seed)}
                                onSelectAppointment={(appt) =>
                                    setSelectedAppointment(appt)
                                }
                            />
                        ) : (
                            <Navigate to="/staff/calendar" replace />
                        )
                    }
                />
                <Route
                    path="/admin/clients"
                    element={
                        isOwner ? (
                            <ClientsPage />
                        ) : (
                            <Navigate to="/staff/clients" replace />
                        )
                    }
                />
                <Route
                    path="/admin/services"
                    element={
                        isOwner ? (
                            <ServicesPage />
                        ) : (
                            <Navigate to="/staff/services" replace />
                        )
                    }
                />
                <Route
                    path="/admin/staff"
                    element={
                        isOwner ? <StaffPage /> : <Navigate to="/staff" replace />
                    }
                />
                <Route
                    path="/admin/sales"
                    element={
                        isOwner ? (
                            <SalesPage
                                onOpenReceipt={(receipt) =>
                                    setActiveReceipt(receipt)
                                }
                                onSelectAppointment={(appt) =>
                                    setSelectedAppointment(appt)
                                }
                            />
                        ) : (
                            <Navigate to="/staff" replace />
                        )
                    }
                />
                <Route
                    path="/admin/reports"
                    element={
                        isOwner ? (
                            <ReportsPage />
                        ) : (
                            <Navigate to="/staff" replace />
                        )
                    }
                />

                {/* Staff (Stylist) Routes */}
                <Route
                    path="/staff"
                    element={
                        !isOwner ? (
                            <StaffDashboardPage
                                onSelectAppointment={(appt) =>
                                    setSelectedAppointment(appt)
                                }
                            />
                        ) : (
                            <Navigate to="/admin" replace />
                        )
                    }
                />
                <Route
                    path="/staff/calendar"
                    element={
                        !isOwner ? (
                            <CalendarPage
                                onOpenBooking={(seed) => setBookingSeed(seed)}
                                onSelectAppointment={(appt) =>
                                    setSelectedAppointment(appt)
                                }
                            />
                        ) : (
                            <Navigate to="/admin/calendar" replace />
                        )
                    }
                />
                <Route
                    path="/staff/clients"
                    element={
                        !isOwner ? (
                            <ClientsPage />
                        ) : (
                            <Navigate to="/admin/clients" replace />
                        )
                    }
                />
                <Route
                    path="/staff/services"
                    element={
                        !isOwner ? (
                            <ServicesPage />
                        ) : (
                            <Navigate to="/admin/services" replace />
                        )
                    }
                />
                <Route
                    path="/staff/hours"
                    element={
                        !isOwner ? (
                            <MyHoursPage />
                        ) : (
                            <Navigate to="/admin" replace />
                        )
                    }
                />

                {/* Legacy route redirects so existing bookmarks continue working */}
                <Route
                    path="/calendar"
                    element={
                        <Navigate
                            to={isOwner ? "/admin/calendar" : "/staff/calendar"}
                            replace
                        />
                    }
                />
                <Route
                    path="/clients"
                    element={
                        <Navigate
                            to={isOwner ? "/admin/clients" : "/staff/clients"}
                            replace
                        />
                    }
                />
                <Route
                    path="/services"
                    element={
                        <Navigate
                            to={isOwner ? "/admin/services" : "/staff/services"}
                            replace
                        />
                    }
                />
                <Route
                    path="/sales"
                    element={
                        <Navigate
                            to={isOwner ? "/admin/sales" : "/staff"}
                            replace
                        />
                    }
                />
                <Route
                    path="/my-hours"
                    element={
                        <Navigate
                            to={!isOwner ? "/staff/hours" : "/admin"}
                            replace
                        />
                    }
                />

                <Route path="*" element={<Navigate to={defaultHome} replace />} />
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
            <div className="flex min-h-dvh items-center justify-center bg-salon-cream text-sm font-medium text-salon-charcoal/70">
                Loading SalonEase...
            </div>
        );
    }
    if (!user) {
        return <LandingPage />;
    }
    return (
        <Navigate to={user.role === "owner" ? "/admin" : "/staff"} replace />
    );
}

function LoginRoute() {
    const { user, isLoading } = useAuth();
    if (isLoading) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-salon-cream text-sm font-medium text-salon-charcoal/70">
                Loading SalonEase...
            </div>
        );
    }
    if (user) {
        return (
            <Navigate
                to={user.role === "owner" ? "/admin" : "/staff"}
                replace
            />
        );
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
                <TransactionDialogProvider>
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
                </TransactionDialogProvider>
            </I18nProvider>
        </QueryClientProvider>
    );
}
