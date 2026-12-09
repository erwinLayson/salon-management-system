import { ArrowLeft, CalendarPlus, Eye, EyeOff, Scissors, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../lib/api.ts";
import { useAuth } from "./useAuth.ts";

const DEMO_ACCOUNTS = [
    { label: "Owner (Maria)", email: "owner@salonease.local" },
    { label: "Stylist (Ana)", email: "ana@salonease.local" },
    { label: "Stylist (Leo)", email: "leo@salonease.local" },
];

export function LoginPage() {
    const { login } = useAuth();
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMessage(null);
        setIsSubmitting(true);
        try {
            await login(identifier.trim(), password);
        } catch (err) {
            setErrorMessage(
                err instanceof ApiError
                    ? err.message
                    : "Unable to sign in right now. Check your connection.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">
                        <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            SalonEase Sign In
                        </h1>
                        <p className="text-sm text-slate-600">
                            Quick bookings, client notes, and daily sales
                        </p>
                    </div>
                </div>

                {errorMessage && (
                    <div
                        role="alert"
                        className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                    >
                        {errorMessage}
                    </div>
                )}

                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                    <div>
                        <label
                            htmlFor="login-identifier"
                            className="block text-sm font-semibold text-slate-800"
                        >
                            Email or Phone Number
                        </label>
                        <span
                            id="login-identifier-hint"
                            className="mt-0.5 block text-xs text-slate-500"
                        >
                            Example: owner@salonease.local or 09170000001
                        </span>
                        <input
                            id="login-identifier"
                            name="identifier"
                            type="text"
                            autoComplete="username"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            enterKeyHint="next"
                            required
                            aria-describedby="login-identifier-hint"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="login-password"
                            className="block text-sm font-semibold text-slate-800"
                        >
                            Password
                        </label>
                        <div className="relative mt-1.5">
                            <input
                                id="login-password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                enterKeyHint="done"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-12 text-slate-900"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-pressed={showPassword}
                                aria-label={
                                    showPassword ? "Hide password" : "Show password"
                                }
                                className="absolute inset-y-0 right-1 my-auto inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full rounded-xl bg-teal-700 px-4 py-3 text-base font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                        {isSubmitting ? "Signing in..." : "Sign in"}
                    </button>
                </form>

                <div className="mt-6 border-t border-slate-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Quick Demo Login (password: password123)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {DEMO_ACCOUNTS.map((acct) => (
                            <button
                                key={acct.email}
                                type="button"
                                onClick={() => {
                                    setIdentifier(acct.email);
                                    setPassword("password123");
                                    setErrorMessage(null);
                                }}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                                {acct.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-teal-950">
                            Visiting as a salon customer?
                        </p>
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Back to Home</span>
                        </Link>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <Link
                            to="/book"
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                        >
                            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Book Online</span>
                        </Link>
                        <Link
                            to="/salon"
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-50"
                        >
                            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Services Menu</span>
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    );
}
