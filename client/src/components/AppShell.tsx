import {
    BarChart3,
    CalendarDays,
    Clock,
    ExternalLink,
    Languages,
    LayoutDashboard,
    LogOut,
    Menu,
    Plus,
    Receipt,
    Scissors,
    Sparkles,
    UserRound,
    Users,
    WifiOff,
    X,
    Zap,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.ts";
import { useOnlineStatus } from "../hooks/useOnlineStatus.ts";
import { useI18n } from "../i18n/useI18n.ts";
import { useTransactionDialog } from "./feedback/useTransactionDialog.ts";

interface AppShellProps {
    onQuickBook: () => void;
    onQuickWalkIn: () => void;
    children: ReactNode;
}

export function AppShell({
    onQuickBook,
    onQuickWalkIn,
    children,
}: AppShellProps) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { locale, t, toggleLocale } = useI18n();
    const { showSuccess, showError } = useTransactionDialog();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsMobileNavOpen(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const handleSignOut = async () => {
        if (isSigningOut) return;
        setIsSigningOut(true);
        try {
            await logout();
            navigate("/login", { replace: true });
        } catch {
            showError(
                "Sign Out Failed",
                "Could not complete sign out cleanly. Please try again.",
            );
        } finally {
            setIsSigningOut(false);
        }
    };

    const {
        isOnline,
        pendingQueue,
        syncErrors,
        syncNow,
        dismissSyncErrors,
    } = useOnlineStatus();

    const handleSyncNow = async () => {
        const res = await syncNow();
        if (res.failedErrors.length > 0) {
            showError("Sync Incomplete", res.failedErrors.join(" · "));
            dismissSyncErrors();
        } else {
            showSuccess(
                "Offline Actions Sent",
                "All saved actions have been synced with SalonEase.",
            );
        }
    };

    const isOwner = user?.role === "owner";

    const navItems = isOwner
        ? [
              {
                  to: "/admin",
                  label: t.nav.dashboard,
                  icon: LayoutDashboard,
                  exact: true,
              },
              {
                  to: "/admin/calendar",
                  label: t.nav.calendar,
                  icon: CalendarDays,
                  exact: false,
              },
              {
                  to: "/admin/clients",
                  label: t.nav.clients,
                  icon: Users,
                  exact: false,
              },
              {
                  to: "/admin/services",
                  label: t.nav.services,
                  icon: Scissors,
                  exact: false,
              },
              {
                  to: "/admin/staff",
                  label: t.nav.staff,
                  icon: UserRound,
                  exact: false,
              },
              {
                  to: "/admin/sales",
                  label: t.nav.sales,
                  icon: Receipt,
                  exact: false,
              },
              {
                  to: "/admin/reports",
                  label: t.nav.reports,
                  icon: BarChart3,
                  exact: false,
              },
          ]
        : [
              {
                  to: "/staff",
                  label: t.nav.dashboard,
                  icon: LayoutDashboard,
                  exact: true,
              },
              {
                  to: "/staff/calendar",
                  label: t.nav.calendar,
                  icon: CalendarDays,
                  exact: false,
              },
              {
                  to: "/staff/clients",
                  label: t.nav.clients,
                  icon: Users,
                  exact: false,
              },
              {
                  to: "/staff/services",
                  label: t.nav.services,
                  icon: Scissors,
                  exact: false,
              },
              {
                  to: "/staff/hours",
                  label: t.nav.myHours,
                  icon: Clock,
                  exact: false,
              },
            ];

    const renderQuickActions = (compact: boolean) => (
        <>
            <button
                type="button"
                onClick={onQuickWalkIn}
                className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-salon-beige bg-salon-cream font-semibold text-salon-charcoal transition-colors hover:bg-salon-mint/60 ${
                    compact
                        ? "h-9 min-w-0 flex-1 px-1.5 text-[11px]"
                        : "min-h-10 px-4 text-xs sm:text-sm"
                }`}
            >
                <Zap
                    className="h-3.5 w-3.5 shrink-0 text-salon-teal"
                    aria-hidden="true"
                />
                <span>+ {t.actions.walkIn}</span>
            </button>
            <button
                type="button"
                onClick={onQuickBook}
                className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-salon-teal font-semibold text-white transition-colors hover:bg-salon-teal-dark ${
                    compact
                        ? "h-9 min-w-0 flex-1 px-1.5 text-[11px]"
                        : "min-h-10 px-4 text-xs sm:text-sm"
                }`}
            >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.actions.book}</span>
            </button>
        </>
    );

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-salon-cream text-salon-charcoal print:h-auto print:overflow-visible">
            <a href="#main-content" className="visually-hidden">
                Skip to main content
            </a>

            {/* Fixed Desktop / Tablet Sidebar */}
            <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-salon-beige/55 bg-white md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:overflow-hidden">
                <div className="flex shrink-0 items-center gap-3 border-b border-salon-beige/45 px-5 py-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-salon-teal text-white shadow-xs">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                        <p className="font-serif text-lg font-semibold leading-none text-salon-charcoal">
                            {t.appName}
                        </p>
                        <p className="mt-1 text-xs text-salon-charcoal/65">
                            {isOwner ? "Owner Portal" : "Stylist Portal"}
                        </p>
                    </div>
                </div>

                <nav
                    aria-label="Primary"
                    className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto p-3"
                >
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.exact}
                                className={({ isActive }) =>
                                    `flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                                        isActive
                                            ? "bg-salon-mint text-salon-teal font-semibold"
                                            : "text-salon-charcoal/80 hover:bg-salon-cream hover:text-salon-charcoal"
                                    }`
                                }
                            >
                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="shrink-0 border-t border-salon-beige/45 p-3">
                    <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-salon-beige/50 bg-salon-cream/70 px-3 py-2">
                        <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: user?.colorHex ?? "#076B61" }}
                            aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-salon-charcoal">
                                {user?.name}
                            </p>
                            <p className="truncate text-xs text-salon-charcoal/60">
                                {isOwner ? "Salon Owner" : "Stylist"}
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/book"
                        className="mb-2 flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-salon-teal/30 bg-salon-mint/55 px-3 py-2 text-xs font-semibold text-salon-teal transition-colors hover:bg-salon-mint"
                    >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Customer Booking Page</span>
                    </Link>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={toggleLocale}
                            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-salon-beige/70 bg-white px-3 text-xs font-semibold text-salon-charcoal transition-colors hover:bg-salon-cream"
                        >
                            <Languages className="h-4 w-4" aria-hidden="true" />
                            <span>{locale === "en" ? "EN" : "TL"}</span>
                        </button>
                        <button
                            type="button"
                            disabled={isSigningOut}
                            onClick={() => void handleSignOut()}
                            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-salon-beige/70 bg-white px-3 text-xs font-semibold text-salon-charcoal transition-colors hover:border-salon-error-border hover:bg-salon-error-bg hover:text-salon-error disabled:opacity-60"
                        >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                            <span>
                                {isSigningOut ? "Signing out..." : t.actions.signOut}
                            </span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Column */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col md:pl-64 print:pl-0">
                <header className="no-print z-20 shrink-0 border-b border-salon-beige/45 bg-white/95 backdrop-blur">
                    <div className="flex items-center justify-between gap-2 px-3 pb-1 pt-[max(0.375rem,env(safe-area-inset-top))] md:px-6 md:py-3">
                        <div className="flex min-w-0 items-center gap-2 md:hidden">
                            <button
                                type="button"
                                onClick={() => setIsMobileNavOpen(true)}
                                aria-label="Open navigation menu"
                                aria-expanded={isMobileNavOpen}
                                aria-controls="mobile-nav-drawer"
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-salon-beige/70 bg-white text-salon-charcoal hover:bg-salon-cream"
                            >
                                <Menu className="h-5 w-5" aria-hidden="true" />
                            </button>
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white">
                                <Sparkles className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-serif text-lg font-semibold leading-tight text-salon-charcoal">
                                    {t.appName}
                                </p>
                                <p className="truncate text-[11px] font-medium leading-tight text-salon-charcoal/60">
                                    {user?.name}
                                </p>
                            </div>
                        </div>

                        <div className="hidden md:block">
                            <p className="text-sm font-medium text-salon-charcoal/75">
                                {isOwner
                                    ? "Salon Operations & Management"
                                    : `Stylist Workspace — ${user?.name}`}
                            </p>
                        </div>

                        <div className="hidden items-center gap-2 md:flex">
                            {renderQuickActions(false)}
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 px-3 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden">
                        {renderQuickActions(true)}
                    </div>

                    {(!isOnline || pendingQueue.length > 0) && (
                        <div
                            role="status"
                            className="border-t border-salon-beige bg-salon-cream px-4 py-2 text-xs text-salon-charcoal md:px-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <WifiOff className="h-4 w-4 shrink-0 text-salon-teal" aria-hidden="true" />
                                    <span>
                                        {!isOnline
                                            ? t.offline.banner
                                            : pendingQueue.length === 1
                                              ? t.offline.pendingSingular
                                              : t.offline.pendingPlural.replace(
                                                    "{count}",
                                                    String(pendingQueue.length),
                                                )}
                                    </span>
                                </div>
                                {isOnline && pendingQueue.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => void handleSyncNow()}
                                        className="rounded-full bg-salon-teal px-3 py-1 font-semibold text-white hover:bg-salon-teal-dark"
                                    >
                                        {t.actions.save} / {t.offline.syncNow}
                                    </button>
                                )}
                            </div>
                            {syncErrors.length > 0 && (
                                <div className="mt-1 flex items-center justify-between gap-2 text-salon-error">
                                    <span>{syncErrors.join(" · ")}</span>
                                    <button
                                        type="button"
                                        onClick={dismissSyncErrors}
                                        className="underline"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </header>

                <main
                    id="main-content"
                    tabIndex={-1}
                    className="no-scrollbar min-h-0 flex-1 overflow-y-auto print:overflow-visible"
                >
                    <div className="mx-auto w-full max-w-6xl p-4 pb-6 md:p-6">
                        {children}
                    </div>
                </main>
            </div>

            {/* Mobile Navigation Drawer */}
            {isMobileNavOpen && (
                <div className="no-print fixed inset-0 z-40 md:hidden">
                    <button
                        type="button"
                        aria-label="Close navigation menu"
                        onClick={() => setIsMobileNavOpen(false)}
                        className="absolute inset-0 h-full w-full bg-salon-charcoal/45 backdrop-blur-[2px]"
                    />
                    <div
                        id="mobile-nav-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Navigation menu"
                        className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col border-r border-salon-beige/55 bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between gap-3 border-b border-salon-beige/45 px-4 py-4">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white">
                                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate font-serif text-lg font-semibold leading-none text-salon-charcoal">
                                        {t.appName}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-salon-charcoal/65">
                                        {isOwner ? "Owner Portal" : "Stylist Portal"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsMobileNavOpen(false)}
                                aria-label="Close navigation menu"
                                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-salon-beige/70 text-salon-charcoal hover:bg-salon-cream"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <nav
                            aria-label="Mobile Primary"
                            className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto p-3"
                        >
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        end={item.exact}
                                        onClick={() => setIsMobileNavOpen(false)}
                                        className={({ isActive }) =>
                                            `flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                                                isActive
                                                    ? "bg-salon-mint font-semibold text-salon-teal"
                                                    : "text-salon-charcoal/80 hover:bg-salon-cream hover:text-salon-charcoal"
                                            }`
                                        }
                                    >
                                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>{item.label}</span>
                                    </NavLink>
                                );
                            })}
                        </nav>

                        <div className="space-y-2 border-t border-salon-beige/45 p-3">
                            <Link
                                to="/book"
                                onClick={() => setIsMobileNavOpen(false)}
                                className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-salon-teal/30 bg-salon-mint/55 px-3 py-2 text-xs font-semibold text-salon-teal hover:bg-salon-mint"
                            >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Customer Booking Page</span>
                            </Link>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={toggleLocale}
                                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-salon-beige/70 bg-white px-3 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                >
                                    <Languages className="h-4 w-4" aria-hidden="true" />
                                    <span>{locale === "en" ? "EN" : "TL"}</span>
                                </button>
                                <button
                                    type="button"
                                    disabled={isSigningOut}
                                    onClick={() => {
                                        setIsMobileNavOpen(false);
                                        void handleSignOut();
                                    }}
                                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-salon-beige/70 bg-white px-3 text-xs font-semibold text-salon-charcoal hover:border-salon-error-border hover:bg-salon-error-bg hover:text-salon-error disabled:opacity-60"
                                >
                                    <LogOut className="h-4 w-4" aria-hidden="true" />
                                    <span>{t.actions.signOut}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
