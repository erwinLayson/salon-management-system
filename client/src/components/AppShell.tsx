import {
    BarChart3,
    CalendarDays,
    Clock,
    ExternalLink,
    Languages,
    LayoutDashboard,
    LogOut,
    Plus,
    Receipt,
    Scissors,
    Sparkles,
    UserRound,
    Users,
    WifiOff,
    Zap,
} from "lucide-react";
import { useState, type ReactNode } from "react";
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

<<<<<<< HEAD
    const { isOnline, pendingQueue, syncNow, dismissSyncErrors } =
        useOnlineStatus();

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
=======
    const {
        isOnline,
        pendingQueue,
        syncErrors,
        syncNow,
        dismissSyncErrors,
    } = useOnlineStatus();
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b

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
                    className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3"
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
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-6">
                        <div className="flex items-center gap-2.5 md:hidden">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-salon-teal text-white">
                                <Sparkles className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="font-serif text-base font-semibold leading-none text-salon-charcoal">
                                    {t.appName}
                                </p>
                                <p className="text-xs text-salon-charcoal/65">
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

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={onQuickWalkIn}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-salon-beige bg-salon-cream px-4 py-2 text-xs font-semibold text-salon-charcoal transition-colors hover:bg-salon-mint/60 sm:text-sm"
                            >
                                <Zap
                                    className="h-3.5 w-3.5 text-salon-teal"
                                    aria-hidden="true"
                                />
                                <span>+ {t.actions.walkIn}</span>
                            </button>
                            <button
                                type="button"
                                onClick={onQuickBook}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-salon-teal px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-salon-teal-dark sm:text-sm"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>{t.actions.book}</span>
                            </button>
                            <button
                                type="button"
                                onClick={toggleLocale}
                                aria-label="Switch language"
                                className="inline-flex min-h-10 items-center gap-1 rounded-full border border-salon-beige/70 bg-white px-2.5 text-xs font-semibold text-salon-charcoal md:hidden"
                            >
                                <Languages className="h-4 w-4" aria-hidden="true" />
                                <span>{locale === "en" ? "EN" : "TL"}</span>
                            </button>
                            <button
                                type="button"
                                disabled={isSigningOut}
                                onClick={() => void handleSignOut()}
                                aria-label={t.actions.signOut}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-salon-beige/70 bg-white text-salon-charcoal disabled:opacity-60 md:hidden"
                            >
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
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
<<<<<<< HEAD
                                        onClick={() => void handleSyncNow()}
=======
                                        onClick={() => void syncNow()}
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                                        className="rounded-full bg-salon-teal px-3 py-1 font-semibold text-white hover:bg-salon-teal-dark"
                                    >
                                        {t.actions.save} / {t.offline.syncNow}
                                    </button>
                                )}
                            </div>
<<<<<<< HEAD
=======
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
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                        </div>
                    )}
                </header>

                <main
                    id="main-content"
                    tabIndex={-1}
                    className="min-h-0 flex-1 overflow-y-auto print:overflow-visible"
                >
                    <div className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-6 md:pb-8">
                        {children}
                    </div>
                </main>
            </div>

            {/* Mobile Fixed Bottom Navigation */}
            <nav
                aria-label="Mobile Navigation"
                className="no-print bottom-nav-bar fixed inset-x-0 bottom-0 z-30 border-t border-salon-beige/55 bg-white/95 pt-1.5 backdrop-blur md:hidden"
            >
                <ul className="flex items-center gap-1 overflow-x-auto px-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <li
                                key={item.to}
                                className="min-w-16 flex-1 shrink-0"
                            >
                                <NavLink
                                    to={item.to}
                                    end={item.exact}
                                    className={({ isActive }) =>
                                        `flex min-h-11 flex-col items-center justify-center rounded-xl px-1.5 py-1 text-[11px] font-medium ${
                                            isActive
                                                ? "bg-salon-mint text-salon-teal font-semibold"
                                                : "text-salon-charcoal/70"
                                        }`
                                    }
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    <span className="mt-0.5 truncate">
                                        {item.label}
                                    </span>
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>
    );
}
