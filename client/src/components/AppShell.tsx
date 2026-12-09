import {
    CalendarDays,
    Clock,
    ExternalLink,
    Languages,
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
    const [isSigningOut, setIsSigningOut] = useState(false);

    const handleSignOut = async () => {
        if (isSigningOut) return;
        setIsSigningOut(true);
        try {
            await logout();
            navigate("/login", { replace: true });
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

    const isOwner = user?.role === "owner";

    const navItems = [
        { to: "/", label: t.nav.calendar, icon: CalendarDays, show: true },
        { to: "/clients", label: t.nav.clients, icon: Users, show: true },
        { to: "/services", label: t.nav.services, icon: Scissors, show: true },
        { to: "/staff", label: t.nav.staff, icon: UserRound, show: isOwner },
        { to: "/sales", label: t.nav.sales, icon: Receipt, show: isOwner },
        { to: "/my-hours", label: t.nav.myHours, icon: Clock, show: !isOwner },
    ].filter((item) => item.show);

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 print:h-auto print:overflow-visible">
            <a href="#main-content" className="visually-hidden">
                Skip to main content
            </a>

            {/* Fixed Desktop / Tablet Sidebar */}
            <aside className="no-print hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:overflow-y-auto">
                <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
                        <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                        <p className="text-base font-bold text-slate-900">
                            {t.appName}
                        </p>
                        <p className="text-xs text-slate-500">
                            {isOwner ? "Owner View" : "Stylist View"}
                        </p>
                    </div>
                </div>

                <nav aria-label="Primary" className="flex-1 space-y-1 p-3">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === "/"}
                                className={({ isActive }) =>
                                    `flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                                        isActive
                                            ? "bg-teal-50 text-teal-800"
                                            : "text-slate-700 hover:bg-slate-100"
                                    }`
                                }
                            >
                                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="border-t border-slate-200 p-3">
                    <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2">
                        <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: user?.colorHex ?? "#0f766e" }}
                            aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                                {user?.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                                {user?.role === "owner" ? "Owner" : "Stylist"}
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/book"
                        className="mb-2 flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                    >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Customer Booking Page</span>
                    </Link>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={toggleLocale}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                            <Languages className="h-4 w-4" aria-hidden="true" />
                            <span>{locale === "en" ? "EN" : "TL"}</span>
                        </button>
                        <button
                            type="button"
                            disabled={isSigningOut}
                            onClick={() => void handleSignOut()}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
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
            <div className="flex min-h-0 min-w-0 flex-1 flex-col md:pl-60 print:pl-0">
                <header className="no-print shrink-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-6">
                        <div className="flex items-center gap-2 md:hidden">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                                <Sparkles className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="text-sm font-bold text-slate-900">
                                    {t.appName}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {user?.name}
                                </p>
                            </div>
                        </div>

                        <div className="hidden md:block">
                            <p className="text-sm font-medium text-slate-600">
                                {user?.role === "owner"
                                    ? "Salon Overview & Front Desk"
                                    : `My Schedule — ${user?.name}`}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={onQuickWalkIn}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
                            >
                                <Zap className="h-4 w-4" aria-hidden="true" />
                                <span>+ {t.actions.walkIn}</span>
                            </button>
                            <button
                                type="button"
                                onClick={onQuickBook}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>{t.actions.book}</span>
                            </button>
                            <button
                                type="button"
                                onClick={toggleLocale}
                                aria-label="Switch language"
                                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 md:hidden"
                            >
                                <Languages className="h-4 w-4" aria-hidden="true" />
                                <span>{locale === "en" ? "EN" : "TL"}</span>
                            </button>
                            <button
                                type="button"
                                disabled={isSigningOut}
                                onClick={() => void handleSignOut()}
                                aria-label={t.actions.signOut}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 disabled:opacity-60 md:hidden"
                            >
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    {(!isOnline || pendingQueue.length > 0 || syncErrors.length > 0) && (
                        <div
                            role="status"
                            className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950 md:px-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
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
                                        onClick={() => void syncNow()}
                                        className="rounded-lg bg-amber-800 px-3 py-1 font-semibold text-white"
                                    >
                                        {t.actions.save} / {t.offline.syncNow}
                                    </button>
                                )}
                            </div>
                            {syncErrors.length > 0 && (
                                <div className="mt-1 flex items-center justify-between gap-2 text-rose-700">
                                    <span>{syncErrors.join(" • ")}</span>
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
                    className="min-h-0 flex-1 overflow-y-auto print:overflow-visible"
                >
                    <div className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-6 md:pb-6">
                        {children}
                    </div>
                </main>
            </div>

            {/* Mobile Fixed Bottom Navigation */}
            <nav
                aria-label="Mobile Navigation"
                className="no-print bottom-nav-bar fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pt-1.5 backdrop-blur md:hidden"
            >
                <ul className="flex items-center justify-around gap-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <li key={item.to} className="min-w-0 flex-1">
                                <NavLink
                                    to={item.to}
                                    end={item.to === "/"}
                                    className={({ isActive }) =>
                                        `flex min-h-11 flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] font-medium ${
                                            isActive
                                                ? "bg-teal-50 text-teal-800"
                                                : "text-slate-600"
                                        }`
                                    }
                                >
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                    <span className="mt-0.5 truncate">{item.label}</span>
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>
    );
}
