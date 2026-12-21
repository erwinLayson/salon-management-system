import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell.tsx";
import { TransactionDialogProvider } from "./components/feedback/TransactionDialogProvider.tsx";
import { AuthProvider } from "./features/auth/AuthContext.tsx";
import { useAuth } from "./features/auth/useAuth.ts";
import { I18nProvider } from "./i18n/I18nContext.tsx";
import {
    hydrateQueryCache,
    queryClient,
    startQueryCachePersistence,
} from "./lib/queryClient.ts";
import type { Appointment, Receipt } from "./types/salon.ts";
import type { BookingSeedOptions } from "./features/calendar/BookingModal.tsx";

const AdminDashboardPage = lazy(() =>
    import("./features/admin/dashboard/AdminDashboardPage.tsx").then(
        ({ AdminDashboardPage }) => ({ default: AdminDashboardPage }),
    ),
);
const ReportsPage = lazy(() =>
    import("./features/admin/reports/ReportsPage.tsx").then(({ ReportsPage }) => ({
        default: ReportsPage,
    })),
);
const LoginPage = lazy(() =>
    import("./features/auth/LoginPage.tsx").then(({ LoginPage }) => ({
        default: LoginPage,
    })),
);
const AppointmentDetailModal = lazy(() =>
    import("./features/calendar/AppointmentDetailModal.tsx").then(
        ({ AppointmentDetailModal }) => ({ default: AppointmentDetailModal }),
    ),
);
const BookingModal = lazy(() =>
    import("./features/calendar/BookingModal.tsx").then(({ BookingModal }) => ({
        default: BookingModal,
    })),
);
const CalendarPage = lazy(() =>
    import("./features/calendar/CalendarPage.tsx").then(({ CalendarPage }) => ({
        default: CalendarPage,
    })),
);
const ClientsPage = lazy(() =>
    import("./features/clients/ClientsPage.tsx").then(({ ClientsPage }) => ({
        default: ClientsPage,
    })),
);
const LandingPage = lazy(() =>
    import("./features/public/LandingPage.tsx").then(({ LandingPage }) => ({
        default: LandingPage,
    })),
);
const PublicBookingPage = lazy(() =>
    import("./features/public/PublicBookingPage.tsx").then(
        ({ PublicBookingPage }) => ({ default: PublicBookingPage }),
    ),
);
const PublicServicesPage = lazy(() =>
    import("./features/public/PublicServicesPage.tsx").then(
        ({ PublicServicesPage }) => ({ default: PublicServicesPage }),
    ),
);
const ReceiptModal = lazy(() =>
    import("./features/sales/ReceiptModal.tsx").then(({ ReceiptModal }) => ({
        default: ReceiptModal,
    })),
);
const SalesPage = lazy(() =>
    import("./features/sales/SalesPage.tsx").then(({ SalesPage }) => ({
        default: SalesPage,
    })),
);
const ServicesPage = lazy(() =>
    import("./features/services/ServicesPage.tsx").then(({ ServicesPage }) => ({
        default: ServicesPage,
    })),
);
const MyHoursPage = lazy(() =>
    import("./features/staff/MyHoursPage.tsx").then(({ MyHoursPage }) => ({
        default: MyHoursPage,
    })),
);
const StaffPage = lazy(() =>
    import("./features/staff/StaffPage.tsx").then(({ StaffPage }) => ({
        default: StaffPage,
    })),
);
const StaffDashboardPage = lazy(() =>
    import("./features/staff/dashboard/StaffDashboardPage.tsx").then(
        ({ StaffDashboardPage }) => ({ default: StaffDashboardPage }),
    ),
);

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
            <Suspense fallback={<PageLoading />}>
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
            </Suspense>

            {bookingSeed && (
                <Suspense fallback={null}>
                    <BookingModal
                        seed={bookingSeed}
                        onClose={() => setBookingSeed(null)}
                    />
                </Suspense>
            )}
            {selectedAppointment && (
                <Suspense fallback={null}>
                    <AppointmentDetailModal
                        appointment={selectedAppointment}
                        onClose={() => setSelectedAppointment(null)}
                        onEdit={(appt) =>
                            setBookingSeed({ mode: "edit", appointment: appt })
                        }
                        onOpenReceipt={(receipt) => setActiveReceipt(receipt)}
                    />
                </Suspense>
            )}
            {activeReceipt && (
                <Suspense fallback={null}>
                    <ReceiptModal
                        receipt={activeReceipt}
                        onClose={() => setActiveReceipt(null)}
                    />
                </Suspense>
            )}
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

function PageLoading() {
    return (
        <div className="flex min-h-dvh items-center justify-center bg-salon-cream text-sm font-medium text-salon-charcoal/70">
            Loading SalonEase...
        </div>
    );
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
                            <Suspense fallback={<PageLoading />}>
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
                            </Suspense>
                        </BrowserRouter>
                    </AuthProvider>
                </TransactionDialogProvider>
            </I18nProvider>
        </QueryClientProvider>
    );
}
