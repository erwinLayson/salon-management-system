import { useContext } from "react";
import {
    TransactionDialogContext,
    type TransactionDialogContextValue,
} from "./transactionDialogContext.ts";

export function useTransactionDialog(): TransactionDialogContextValue {
    const ctx = useContext(TransactionDialogContext);
    if (!ctx) {
        throw new Error(
            "useTransactionDialog must be used within TransactionDialogProvider",
        );
    }
    return ctx;
}
