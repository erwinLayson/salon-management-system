import { createContext, useContext } from "react";
import type { TranslationKeys } from "./en.ts";

export type LocaleCode = "en" | "tl";

export interface I18nContextValue {
    locale: LocaleCode;
    t: TranslationKeys;
    setLocale: (next: LocaleCode) => void;
    toggleLocale: () => void;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

export function useI18n(): I18nContextValue {
    const ctx = useContext(I18nContext);
    if (!ctx) {
        throw new Error("useI18n must be used within I18nProvider");
    }
    return ctx;
}
