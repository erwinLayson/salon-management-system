import { useState, type ReactNode } from "react";
import { en } from "./en.ts";
import { tl } from "./tl.ts";
import { I18nContext, type LocaleCode } from "./useI18n.ts";

const LOCALE_STORAGE_KEY = "salonease_locale";

function readInitialLocale(): LocaleCode {
    try {
        const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
        return stored === "tl" ? "tl" : "en";
    } catch {
        return "en";
    }
}

export function I18nProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<LocaleCode>(readInitialLocale);

    const setLocale = (next: LocaleCode) => {
        setLocaleState(next);
        try {
            localStorage.setItem(LOCALE_STORAGE_KEY, next);
        } catch {
            // ignore storage limits
        }
    };

    const toggleLocale = () => {
        setLocale(locale === "en" ? "tl" : "en");
    };

    const t = locale === "tl" ? tl : en;

    return (
        <I18nContext.Provider value={{ locale, t, setLocale, toggleLocale }}>
            {children}
        </I18nContext.Provider>
    );
}
