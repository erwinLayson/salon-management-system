import { createContext } from "react";

export type TransactionDialogVariant = "success" | "error" | "info";

export interface TransactionDialogOptions {
    variant?: TransactionDialogVariant;
    title: string;
    message: string;
    actionLabel?: string;
    onAction?: () => void;
    dismissLabel?: string;
}

export interface TransactionDialogContextValue {
    showDialog: (options: TransactionDialogOptions) => void;
    showSuccess: (
        title: string,
        message: string,
        extra?: Omit<TransactionDialogOptions, "variant" | "title" | "message">,
    ) => void;
    showError: (
        title: string,
        message: string,
        extra?: Omit<TransactionDialogOptions, "variant" | "title" | "message">,
    ) => void;
    showInfo: (
        title: string,
        message: string,
        extra?: Omit<TransactionDialogOptions, "variant" | "title" | "message">,
    ) => void;
    closeDialog: () => void;
}

export const TransactionDialogContext =
    createContext<TransactionDialogContextValue | null>(null);
