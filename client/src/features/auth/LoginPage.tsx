import { ArrowLeft, CalendarPlus, Eye, EyeOff, Scissors, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
import { ApiError } from "../../lib/api.ts";
import { useAuth } from "./useAuth.ts";

const DEMO_ACCOUNTS = [
    { label: "Owner (Maria)", email: "owner@salonease.local" },
    { label: "Stylist (Ana)", email: "ana@salonease.local" },
    { label: "Stylist (Leo)", email: "leo@salonease.local" },
];

export function LoginPage() {
    const { login } = useAuth();
    const { showError } = useTransactionDialog();
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, []);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await login(identifier.trim(), password);
        } catch (err) {
            showError(
                "Sign In Failed",
                err instanceof ApiError
                    ? err.message
                    : "Unable to sign in right now. Check your connection.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="login-page flex w-full items-center justify-center bg-salon-cream px-3 py-3 sm:px-6">
            <div className="login-card flex w-full max-w-md flex-col gap-[var(--login-gap)] rounded-2xl border border-salon-beige/65 bg-white p-[var(--login-pad)] shadow-sm">
                <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-salon-teal text-white shadow-xs">
                        <Sparkles className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h1 className="font-serif text-[length:var(--login-title)] font-semibold text-salon-charcoal">
                            SalonEase Sign In
                        </h1>
                        <p className="text-xs text-salon-charcoal/70 sm:text-sm">
                            Quick bookings, client notes, and daily sales
                        </p>
                    </div>
                </div>

                <form
                    onSubmit={(e) => void handleSubmit(e)}
                    className="flex flex-col gap-[calc(var(--login-gap)*0.8)]"
                >
                    <div>
                        <label
                            htmlFor="login-identifier"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Email or Phone Number
                        </label>
                        <span
                            id="login-identifier-hint"
                            className="mt-0.5 block text-xs text-salon-charcoal/60"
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
                            className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3.5 py-[var(--login-field-py)] text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="login-password"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Password
                        </label>
                        <div className="relative mt-1">
                            <input
                                id="login-password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                enterKeyHint="done"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-salon-beige bg-white py-[var(--login-field-py)] pl-3.5 pr-12 text-salon-charcoal focus:border-salon-teal"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-pressed={showPassword}
                                aria-label={
                                    showPassword ? "Hide password" : "Show password"
                                }
                                className="absolute inset-y-0 right-1 my-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-salon-charcoal/70 hover:bg-salon-cream"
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
                        className="w-full rounded-full bg-salon-teal px-4 py-[calc(var(--login-field-py)+0.2rem)] text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark disabled:opacity-60 sm:text-base"
                    >
                        {isSubmitting ? "Signing in..." : "Sign in"}
                    </button>
                </form>

                <div className="border-t border-salon-beige/45 pt-[calc(var(--login-gap)*0.6)]">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-salon-charcoal/60 sm:text-xs">
                        Quick Demo Login (password: password123)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2 sm:gap-2">
                        {DEMO_ACCOUNTS.map((acct) => (
                            <button
                                key={acct.email}
                                type="button"
                                onClick={() => {
                                    setIdentifier(acct.email);
                                    setPassword("password123");
                                }}
                                className="rounded-lg border border-salon-beige/65 bg-salon-cream px-2.5 py-1 text-[11px] font-medium text-salon-charcoal transition-colors hover:bg-salon-mint/60 sm:px-3 sm:py-1.5 sm:text-xs"
                            >
                                {acct.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="rounded-xl border border-salon-beige/65 bg-salon-mint/45 p-[calc(var(--login-pad)*0.7)]">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <p className="text-xs font-semibold text-salon-charcoal">
                            Visiting as a salon customer?
                        </p>
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-salon-teal hover:text-salon-teal-dark hover:underline"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Back to Home</span>
                        </Link>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2 sm:gap-2">
                        <Link
                            to="/book"
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-salon-teal px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-salon-teal-dark sm:py-2 sm:text-xs"
                        >
                            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Book Online</span>
                        </Link>
                        <Link
                            to="/salon"
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-salon-teal/35 bg-white px-3 py-1.5 text-[11px] font-semibold text-salon-teal transition-colors hover:bg-salon-cream sm:py-2 sm:text-xs"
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
