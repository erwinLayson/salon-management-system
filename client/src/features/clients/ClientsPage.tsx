import { useMutation, useQuery } from "@tanstack/react-query";
import {
    Cake,
    Edit3,
    FileText,
    Phone,
    Plus,
    Search,
    UserRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
<<<<<<< HEAD
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
=======
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
import {
    AppointmentStatusBadge,
    PaymentStatusBadge,
} from "../../components/common/StatusBadge.tsx";
import { useI18n } from "../../i18n/useI18n.ts";
import { ApiError, apiRequest } from "../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatMoney,
    formatReadableDate,
} from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type { ClientProfile, ClientVisit } from "../../types/salon.ts";
import { useAuth } from "../auth/useAuth.ts";

export function ClientsPage() {
    const { user } = useAuth();
    const isOwner = user?.role === "owner";
    const { t } = useI18n();
    const { showSuccess, showError } = useTransactionDialog();
    const [searchText, setSearchText] = useState("");
    const [selectedClientId, setSelectedClientId] = useState<number | null>(
        null,
    );

    const [modalMode, setModalMode] = useState<
        "create" | "edit" | "notes" | null
    >(null);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [birthday, setBirthday] = useState("");
    const [notes, setNotes] = useState("");

    const { data: listData, isLoading } = useQuery({
        queryKey: ["clients", searchText],
        queryFn: () =>
            apiRequest<{ clients: ClientProfile[] }>(
                `/clients?q=${encodeURIComponent(searchText)}`,
            ),
    });

    const clients = listData?.clients ?? [];
    const effectiveClientId = selectedClientId ?? clients[0]?.id ?? null;

    const { data: historyData, isLoading: historyLoading } = useQuery({
        queryKey: ["client-history", effectiveClientId],
        queryFn: () =>
            apiRequest<{ client: ClientProfile; visits: ClientVisit[] }>(
                `/clients/${effectiveClientId}/history`,
            ),
        enabled: effectiveClientId !== null,
    });

    const selectedClient =
        historyData?.client ??
        clients.find((c) => c.id === effectiveClientId) ??
        null;

    const visits = historyData?.visits ?? [];
    const totalClientPaid = visits.reduce(
        (sum, v) => sum + (v.payment?.amount ?? 0),
        0,
    );

    const openCreateModal = () => {
        setModalMode("create");
        setName("");
        setPhone("");
        setEmail("");
        setBirthday("");
        setNotes("");
    };

    const openEditModal = (
        client: ClientProfile,
        mode: "edit" | "notes" = "edit",
    ) => {
        setModalMode(mode);
        setName(client.name);
        setPhone(client.phone);
        setEmail(client.email ?? "");
        setBirthday(client.birthday ?? "");
        setNotes(client.notes ?? "");
    };

    const saveMutation = useMutation({
        mutationFn: async () => {
            if (modalMode === "notes" && selectedClient) {
                return apiRequest<{ client: ClientProfile }>(
                    `/clients/${selectedClient.id}`,
                    {
                        method: "PATCH",
                        body: JSON.stringify({ notes: notes.trim() }),
                    },
                );
            }
            const payload = {
                name: name.trim(),
                phone: phone.trim(),
                email: email.trim(),
                birthday,
                notes: notes.trim(),
            };
            if (modalMode === "edit" && selectedClient) {
                return apiRequest<{ client: ClientProfile }>(
                    `/clients/${selectedClient.id}`,
                    {
                        method: "PATCH",
                        body: JSON.stringify(payload),
                    },
                );
            }
            return apiRequest<{ client: ClientProfile }>("/clients", {
                method: "POST",
                body: JSON.stringify(payload),
            });
        },
        onSuccess: async (res) => {
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
            await queryClient.invalidateQueries({
                queryKey: ["client-history", res.client.id],
            });
            await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            setSelectedClientId(res.client.id);
            const currentMode = modalMode;
            setModalMode(null);
            showSuccess(
                currentMode === "create"
                    ? "Client Registered"
                    : currentMode === "notes"
                      ? "Client Notes Updated"
                      : "Client Updated",
                `${res.client.name} has been saved.`,
            );
        },
        onError: (err) => {
<<<<<<< HEAD
            showError(
                "Client Not Saved",
=======
            setFormError(
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                err instanceof ApiError
                    ? err.message
                    : "Could not save client.",
            );
        },
    });

    const handleFormSubmit = (e: FormEvent) => {
        e.preventDefault();
        saveMutation.mutate();
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-salon-beige/65 bg-white p-4 shadow-xs sm:p-5">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        {isOwner ? "Client Directory" : "My Assigned Clients"}
                    </p>
                    <h1 className="font-serif text-2xl font-semibold text-salon-charcoal">
                        {t.nav.clients}
                    </h1>
                    <p className="text-sm text-salon-charcoal/70">
                        {isOwner
                            ? "Profiles, allergies, color formulas, visit and payment history"
                            : "Notes, allergies, and your service history for assigned clients"}
                    </p>
                </div>
                {isOwner && (
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-1.5 rounded-full bg-salon-teal px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>{t.actions.addNewClient}</span>
                    </button>
                )}
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
                {/* Search + Client List */}
                <div className="space-y-3 lg:col-span-5">
                    <search>
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-salon-charcoal/45"
                                aria-hidden="true"
                            />
                            <label
                                htmlFor="client-search-input"
                                className="sr-only"
                            >
                                Search clients by name or phone
                            </label>
                            <input
                                id="client-search-input"
                                type="search"
                                placeholder="Search by name or phone..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                className="w-full rounded-2xl border border-salon-beige bg-white py-2.5 pl-10 pr-4 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                    </search>

                    <div className="divide-y divide-salon-beige/35 overflow-hidden rounded-2xl border border-salon-beige/65 bg-white shadow-xs">
                        {isLoading && (
                            <p className="p-4 text-sm text-salon-charcoal/60">
                                Loading clients...
                            </p>
                        )}
                        {!isLoading && clients.length === 0 && (
                            <p className="p-6 text-center text-sm text-salon-charcoal/60">
                                {t.labels.noResults}
                            </p>
                        )}
                        {clients.map((client) => {
                            const selected = client.id === effectiveClientId;
                            return (
                                <button
                                    key={client.id}
                                    type="button"
                                    onClick={() =>
                                        setSelectedClientId(client.id)
                                    }
                                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors ${
                                        selected
                                            ? "bg-salon-mint/60"
                                            : "hover:bg-salon-cream/65"
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-salon-charcoal">
                                            {client.name}
                                        </p>
                                        <p className="text-xs text-salon-charcoal/65">
                                            {client.phone}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-salon-cream px-2.5 py-0.5 text-xs font-semibold text-salon-charcoal">
                                        {client.visitCount} visits
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Selected Client Profile + Visit & Payment History */}
                <div className="lg:col-span-7">
                    {!selectedClient ? (
                        <div className="rounded-2xl border border-dashed border-salon-beige bg-white p-8 text-center text-sm text-salon-charcoal/60">
                            <UserRound
                                className="mx-auto h-8 w-8 text-salon-teal/50"
                                aria-hidden="true"
                            />
                            <p className="mt-2">
                                Pick a client to view notes and past visits.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4 rounded-2xl border border-salon-beige/65 bg-white p-5 shadow-xs">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-salon-beige/45 pb-4">
                                <div>
                                    <h2 className="font-serif text-xl font-semibold text-salon-charcoal">
                                        {selectedClient.name}
                                    </h2>
                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-salon-charcoal/75">
                                        <a
                                            href={`tel:${selectedClient.phone}`}
                                            className="inline-flex items-center gap-1 font-medium text-salon-teal hover:underline"
                                        >
                                            <Phone
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            <span>{selectedClient.phone}</span>
                                        </a>
                                        {selectedClient.email && (
                                            <span>{selectedClient.email}</span>
                                        )}
                                        {selectedClient.birthday && (
                                            <span className="inline-flex items-center gap-1">
                                                <Cake
                                                    className="h-4 w-4 text-salon-teal"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {formatReadableDate(
                                                        selectedClient.birthday,
                                                    )}
                                                </span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        openEditModal(
                                            selectedClient,
                                            isOwner ? "edit" : "notes",
                                        )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-salon-beige bg-white px-4 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                >
                                    <Edit3
                                        className="h-3.5 w-3.5 text-salon-teal"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {isOwner
                                            ? t.actions.edit
                                            : "Update Notes"}
                                    </span>
                                </button>
                            </div>

                            {/* Notes: Allergies, Preferences, Color Formulas */}
                            <div className="rounded-xl border border-salon-beige bg-salon-cream/80 p-3.5">
                                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-salon-teal">
                                    <FileText
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                    <span>{t.labels.notesHint}</span>
                                </p>
                                <p className="mt-1 text-sm text-salon-charcoal">
                                    {selectedClient.notes ||
                                        "No allergies or formula notes saved yet."}
                                </p>
                            </div>

                            {isOwner && (
                                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                                    <div className="rounded-xl bg-salon-cream/65 p-3">
                                        <p className="text-salon-charcoal/60">
                                            Total Visits
                                        </p>
                                        <p className="mt-0.5 font-serif text-lg font-semibold text-salon-charcoal">
                                            {selectedClient.visitCount}
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-salon-cream/65 p-3">
                                        <p className="text-salon-charcoal/60">
                                            Last Visit
                                        </p>
                                        <p className="mt-0.5 font-semibold text-salon-charcoal">
                                            {selectedClient.lastVisitAt
                                                ? formatReadableDate(
                                                      selectedClient.lastVisitAt,
                                                  )
                                                : "—"}
                                        </p>
                                    </div>
                                    <div className="col-span-2 rounded-xl bg-salon-mint/55 p-3 sm:col-span-1">
                                        <p className="text-salon-charcoal/70">
                                            Lifetime Paid
                                        </p>
                                        <p className="mt-0.5 font-serif text-lg font-semibold text-salon-teal">
                                            {formatMoney(totalClientPaid)}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Visit History */}
                            <div>
                                <h3 className="font-serif text-base font-semibold text-salon-charcoal">
                                    {isOwner
                                        ? "Appointment & Payment History"
                                        : "Your Service History with Client"}
                                </h3>
                                {historyLoading ? (
                                    <p className="mt-2 text-xs text-salon-charcoal/60">
                                        Loading visits...
                                    </p>
                                ) : visits.length === 0 ? (
                                    <p className="mt-2 text-xs text-salon-charcoal/60">
                                        No recorded visits yet.
                                    </p>
                                ) : (
                                    <ul className="mt-2 space-y-2.5">
                                        {visits.map((visit) => (
                                            <li
                                                key={visit.appointmentId}
                                                className="rounded-xl border border-salon-beige/55 bg-salon-cream/45 p-3 text-sm"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-semibold text-salon-charcoal">
                                                        BK-
                                                        {String(
                                                            visit.appointmentId,
                                                        ).padStart(5, "0")}{" "}
                                                        ·{" "}
                                                        {formatDateTimeLabel(
                                                            visit.startAt,
                                                        )}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <AppointmentStatusBadge
                                                            status={visit.status}
                                                        />
                                                        <PaymentStatusBadge
                                                            isPaid={
                                                                visit.payment !==
                                                                null
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                                <p className="mt-1 text-xs text-salon-charcoal/75">
                                                    Stylist: {visit.staffName} ·{" "}
                                                    {visit.services
                                                        .map((s) => s.name)
                                                        .join(", ")}
                                                </p>
                                                {visit.payment && (
                                                    <p className="mt-1 text-xs font-semibold text-salon-teal">
                                                        Paid{" "}
                                                        {formatMoney(
                                                            visit.payment.amount,
                                                        )}{" "}
                                                        via{" "}
                                                        {
                                                            t.paymentMethods[
                                                                visit.payment
                                                                    .method
                                                            ]
                                                        }{" "}
                                                        (
                                                        {
                                                            visit.payment
                                                                .receiptNumber
                                                        }
                                                        )
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <ModalDialog
                open={modalMode !== null}
                onClose={() => setModalMode(null)}
                title={
                    modalMode === "create"
                        ? "New Client"
                        : modalMode === "notes"
                          ? "Update Allergies & Preferences"
                          : "Edit Client"
                }
            >
                <form onSubmit={handleFormSubmit} className="space-y-3.5">
<<<<<<< HEAD
                    {modalMode !== "notes" && (
                        <>
                            <div>
                                <label
                                    htmlFor="client-name"
                                    className="block text-sm font-semibold text-salon-charcoal"
                                >
                                    Full Name *
                                </label>
                                <input
                                    id="client-name"
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="client-phone"
                                    className="block text-sm font-semibold text-salon-charcoal"
                                >
                                    Phone Number *
                                </label>
                                <input
                                    id="client-phone"
                                    type="tel"
                                    inputMode="tel"
                                    required
                                    autoComplete="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="client-email"
                                        className="block text-sm font-semibold text-salon-charcoal"
                                    >
                                        Email (optional)
                                    </label>
                                    <input
                                        id="client-email"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="client-birthday"
                                        className="block text-sm font-semibold text-salon-charcoal"
                                    >
                                        Birthday (optional)
                                    </label>
                                    <input
                                        id="client-birthday"
                                        type="date"
                                        autoComplete="bday"
                                        value={birthday}
                                        onChange={(e) =>
                                            setBirthday(e.target.value)
                                        }
                                        className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                    />
                                </div>
                            </div>
                        </>
                    )}

=======
                    {formError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-salon-error-border bg-salon-error-bg px-3.5 py-2 text-sm text-salon-error"
                        >
                            {formError}
                        </div>
                    )}

                    {modalMode !== "notes" && (
                        <>
                            <div>
                                <label
                                    htmlFor="client-name"
                                    className="block text-sm font-semibold text-salon-charcoal"
                                >
                                    Full Name *
                                </label>
                                <input
                                    id="client-name"
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="client-phone"
                                    className="block text-sm font-semibold text-salon-charcoal"
                                >
                                    Phone Number *
                                </label>
                                <input
                                    id="client-phone"
                                    type="tel"
                                    inputMode="tel"
                                    required
                                    autoComplete="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="client-email"
                                        className="block text-sm font-semibold text-salon-charcoal"
                                    >
                                        Email (optional)
                                    </label>
                                    <input
                                        id="client-email"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="client-birthday"
                                        className="block text-sm font-semibold text-salon-charcoal"
                                    >
                                        Birthday (optional)
                                    </label>
                                    <input
                                        id="client-birthday"
                                        type="date"
                                        autoComplete="bday"
                                        value={birthday}
                                        onChange={(e) =>
                                            setBirthday(e.target.value)
                                        }
                                        className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                                    />
                                </div>
                            </div>
                        </>
                    )}

>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    <div>
                        <label
                            htmlFor="client-notes"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Notes (allergies, preferences, color formulas)
                        </label>
                        <textarea
                            id="client-notes"
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-salon-beige/45 pt-3">
                        <button
                            type="button"
                            onClick={() => setModalMode(null)}
                            className="rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveMutation.isPending}
                            className="rounded-full bg-salon-teal px-5 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark disabled:opacity-60"
                        >
                            {saveMutation.isPending ? "Saving..." : t.actions.save}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
