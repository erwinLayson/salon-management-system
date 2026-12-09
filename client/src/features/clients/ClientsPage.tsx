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
import { useI18n } from "../../i18n/useI18n.ts";
import { ApiError, apiRequest } from "../../lib/api.ts";
import {
    formatDateTimeLabel,
    formatMoney,
    formatReadableDate,
} from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type { ClientProfile, ClientVisit } from "../../types/salon.ts";

export function ClientsPage() {
    const { t } = useI18n();
    const [searchText, setSearchText] = useState("");
    const [selectedClientId, setSelectedClientId] = useState<number | null>(
        null,
    );

    const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [birthday, setBirthday] = useState("");
    const [notes, setNotes] = useState("");
    const [formError, setFormError] = useState<string | null>(null);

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

    const openCreateModal = () => {
        setModalMode("create");
        setName("");
        setPhone("");
        setEmail("");
        setBirthday("");
        setNotes("");
        setFormError(null);
    };

    const openEditModal = (client: ClientProfile) => {
        setModalMode("edit");
        setName(client.name);
        setPhone(client.phone);
        setEmail(client.email ?? "");
        setBirthday(client.birthday ?? "");
        setNotes(client.notes ?? "");
        setFormError(null);
    };

    const saveMutation = useMutation({
        mutationFn: async () => {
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
            setSelectedClientId(res.client.id);
            setModalMode(null);
        },
        onError: (err) => {
            setFormError(
                err instanceof ApiError ? err.message : "Could not save client.",
            );
        },
    });

    const handleFormSubmit = (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);
        saveMutation.mutate();
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">
                        {t.nav.clients}
                    </h1>
                    <p className="text-sm text-slate-600">
                        Profiles, allergies, color formulas, and visit history
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{t.actions.addNewClient}</span>
                </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
                {/* Search + Client List */}
                <div className="space-y-3 lg:col-span-5">
                    <search>
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400"
                                aria-hidden="true"
                            />
                            <label htmlFor="client-search-input" className="sr-only">
                                Search clients by name or phone
                            </label>
                            <input
                                id="client-search-input"
                                type="search"
                                placeholder="Search by name or phone..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                className="w-full rounded-2xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-slate-900"
                            />
                        </div>
                    </search>

                    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                        {isLoading && (
                            <p className="p-4 text-sm text-slate-500">
                                Loading clients...
                            </p>
                        )}
                        {!isLoading && clients.length === 0 && (
                            <p className="p-6 text-center text-sm text-slate-500">
                                {t.labels.noResults}
                            </p>
                        )}
                        {clients.map((client) => {
                            const selected = client.id === effectiveClientId;
                            return (
                                <button
                                    key={client.id}
                                    type="button"
                                    onClick={() => setSelectedClientId(client.id)}
                                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition ${
                                        selected ? "bg-teal-50" : "hover:bg-slate-50"
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-slate-900">
                                            {client.name}
                                        </p>
                                        <p className="text-xs text-slate-600">
                                            {client.phone}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                        {client.visitCount} visits
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Selected Client Profile + Visit History */}
                <div className="lg:col-span-7">
                    {!selectedClient ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                            <UserRound
                                className="mx-auto h-8 w-8 text-slate-400"
                                aria-hidden="true"
                            />
                            <p className="mt-2">
                                Pick a client to view notes and past visits.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        {selectedClient.name}
                                    </h2>
                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                                        <a
                                            href={`tel:${selectedClient.phone}`}
                                            className="inline-flex items-center gap-1 font-medium text-teal-800 hover:underline"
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
                                                    className="h-4 w-4 text-rose-500"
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
                                    onClick={() => openEditModal(selectedClient)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                >
                                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{t.actions.edit}</span>
                                </button>
                            </div>

                            {/* Notes: Allergies, Preferences, Color Formulas */}
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900">
                                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{t.labels.notesHint}</span>
                                </p>
                                <p className="mt-1 text-sm text-amber-950">
                                    {selectedClient.notes ||
                                        "No allergies or formula notes saved yet."}
                                </p>
                            </div>

                            {/* Visit History */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Visit History
                                </h3>
                                {historyLoading ? (
                                    <p className="mt-2 text-xs text-slate-500">
                                        Loading visits...
                                    </p>
                                ) : (historyData?.visits ?? []).length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-500">
                                        No recorded visits yet.
                                    </p>
                                ) : (
                                    <ul className="mt-2 space-y-2.5">
                                        {historyData!.visits.map((visit) => (
                                            <li
                                                key={visit.appointmentId}
                                                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-semibold text-slate-900">
                                                        {formatDateTimeLabel(
                                                            visit.startAt,
                                                        )}
                                                    </span>
                                                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                                        {t.status[visit.status]}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-slate-600">
                                                    Stylist: {visit.staffName} •{" "}
                                                    {visit.services
                                                        .map((s) => s.name)
                                                        .join(", ")}
                                                </p>
                                                {visit.payment && (
                                                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                                                        Paid {formatMoney(visit.payment.amount)} via{" "}
                                                        {t.paymentMethods[visit.payment.method]} (
                                                        {visit.payment.receiptNumber})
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
                title={modalMode === "edit" ? "Edit Client" : "New Client"}
            >
                <form onSubmit={handleFormSubmit} className="space-y-3.5">
                    {formError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-800"
                        >
                            {formError}
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="client-name"
                            className="block text-sm font-semibold text-slate-800"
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
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="client-phone"
                            className="block text-sm font-semibold text-slate-800"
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
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="client-email"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Email (optional)
                            </label>
                            <input
                                id="client-email"
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="client-birthday"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Birthday (optional)
                            </label>
                            <input
                                id="client-birthday"
                                type="date"
                                autoComplete="bday"
                                value={birthday}
                                onChange={(e) => setBirthday(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="client-notes"
                            className="block text-sm font-semibold text-slate-800"
                        >
                            Notes (allergies, preferences, color formulas)
                        </label>
                        <textarea
                            id="client-notes"
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                        />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                        <button
                            type="button"
                            onClick={() => setModalMode(null)}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveMutation.isPending}
                            className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                        >
                            {saveMutation.isPending ? "Saving..." : t.actions.save}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
