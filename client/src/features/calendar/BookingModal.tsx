import { useMutation, useQuery } from "@tanstack/react-query";
import { Clock, Search, UserPlus, Zap } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
import { useI18n } from "../../i18n/useI18n.ts";
import {
    ApiError,
    apiRequest,
    generateClientRequestId,
    isNetworkOfflineError,
} from "../../lib/api.ts";
import {
    currentRoundedTimeStr,
    formatDuration,
    formatMoney,
    todayDateStr,
} from "../../lib/dateFormat.ts";
import { enqueueOfflineMutation } from "../../lib/offlineQueue.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type {
    Appointment,
    ClientProfile,
    ServiceCategory,
    ServiceItem,
    StaffMember,
} from "../../types/salon.ts";
import { useAuth } from "../auth/useAuth.ts";

export interface BookingSeedOptions {
    mode: "create" | "edit";
    isWalkIn?: boolean;
    initialDate?: string;
    initialTime?: string;
    initialStaffId?: number;
    appointment?: Appointment;
}

interface BookingModalProps {
    seed: BookingSeedOptions | null;
    onClose: () => void;
}

function getInitialBookingState(
    seed: BookingSeedOptions,
    isOwner: boolean,
    currentUserId: number | undefined,
) {
    if (seed.mode === "edit" && seed.appointment) {
        const appt = seed.appointment;
        return {
            isWalkIn: appt.isWalkIn,
            clientMode: (appt.clientId ? "search" : "unnamed") as
                | "search"
                | "new"
                | "unnamed",
            selectedClient: appt.clientId
                ? ({
                      id: appt.clientId,
                      name: appt.clientName ?? "Client",
                      phone: appt.clientPhone ?? "",
                      email: null,
                      birthday: null,
                      notes: appt.clientNotes,
                      visitCount: 0,
                      lastVisitAt: null,
                      createdAt: "",
                  } satisfies ClientProfile)
                : null,
            selectedServiceIds: appt.services.map((s) => s.serviceId),
            staffId: appt.staffId,
            dateStr: appt.startAt.slice(0, 10),
            timeStr: appt.startAt.slice(11, 16),
            notes: appt.notes ?? "",
        };
    }

    const walkIn = Boolean(seed.isWalkIn);
    return {
        isWalkIn: walkIn,
        clientMode: (walkIn ? "unnamed" : "search") as
            | "search"
            | "new"
            | "unnamed",
        selectedClient: null as ClientProfile | null,
        selectedServiceIds: [] as number[],
        staffId: seed.initialStaffId ?? (!isOwner && currentUserId ? currentUserId : 0),
        dateStr: seed.initialDate ?? todayDateStr(),
        timeStr:
            seed.initialTime ?? (walkIn ? currentRoundedTimeStr() : "10:00"),
        notes: "",
    };
}

function BookingModalBody({
    seed,
    onClose,
}: {
    seed: BookingSeedOptions;
    onClose: () => void;
}) {
    const { user } = useAuth();
    const { t } = useI18n();
    const { showSuccess, showError, showInfo } = useTransactionDialog();
    const isOwner = user?.role === "owner";

    const initial = getInitialBookingState(seed, isOwner, user?.id);

    const [clientMode, setClientMode] = useState<"search" | "new" | "unnamed">(
        initial.clientMode,
    );
    const [clientSearch, setClientSearch] = useState("");
    const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(
        initial.selectedClient,
    );
    const [newClientName, setNewClientName] = useState("");
    const [newClientPhone, setNewClientPhone] = useState("");
    const [newClientNotes, setNewClientNotes] = useState("");

    const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
        "all",
    );
    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(
        initial.selectedServiceIds,
    );
    const [staffId, setStaffId] = useState<number>(initial.staffId);
    const [dateStr, setDateStr] = useState<string>(initial.dateStr);
    const [timeStr, setTimeStr] = useState<string>(initial.timeStr);
    const [notes, setNotes] = useState(initial.notes);
    const [isWalkIn, setIsWalkIn] = useState(initial.isWalkIn);

    const [requestId] = useState<string>(() => generateClientRequestId());

    const { data: categoriesData } = useQuery({
        queryKey: ["categories", false],
        queryFn: () =>
            apiRequest<{ categories: ServiceCategory[] }>("/categories"),
    });

    const { data: servicesData } = useQuery({
        queryKey: ["services", false],
        queryFn: () => apiRequest<{ services: ServiceItem[] }>("/services"),
    });

    const { data: staffData } = useQuery({
        queryKey: ["staff", false],
        queryFn: () => apiRequest<{ staff: StaffMember[] }>("/staff"),
    });

    const { data: clientsData } = useQuery({
        queryKey: ["clients", clientSearch],
        queryFn: () =>
            apiRequest<{ clients: ClientProfile[] }>(
                `/clients?q=${encodeURIComponent(clientSearch)}`,
            ),
        enabled: clientMode === "search",
    });

    const activeStaff = staffData?.staff ?? [];
    const resolvedStaffId =
        staffId > 0
            ? staffId
            : (activeStaff.find((m) => m.role === "staff")?.id ??
              activeStaff[0]?.id ??
              0);

    const categories = categoriesData?.categories ?? [];

    const filteredServices = useMemo(() => {
        const services = servicesData?.services ?? [];
        if (activeCategoryId === "all") return services;
        return services.filter((s) => s.categoryId === activeCategoryId);
    }, [servicesData, activeCategoryId]);

    const selectedSummary = useMemo(() => {
        const services = servicesData?.services ?? [];
        const chosen = services.filter((s) =>
            selectedServiceIds.includes(s.id),
        );
        return {
            count: chosen.length,
            totalPrice: chosen.reduce((acc, s) => acc + s.price, 0),
            totalMinutes: chosen.reduce((acc, s) => acc + s.durationMinutes, 0),
        };
    }, [servicesData, selectedServiceIds]);

    const toggleService = (serviceId: number) => {
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId)
                ? prev.filter((id) => id !== serviceId)
                : [...prev, serviceId],
        );
    };

    const mutation = useMutation({
        mutationFn: async (allowOutsideSchedule: boolean) => {
            const startAt = `${dateStr} ${timeStr}:00`;
            if (seed.mode === "edit" && seed.appointment) {
                return apiRequest(`/appointments/${seed.appointment.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        clientId:
                            clientMode === "unnamed"
                                ? null
                                : (selectedClient?.id ?? null),
                        staffId: resolvedStaffId,
                        serviceIds: selectedServiceIds,
                        startAt,
                        notes,
                        allowOutsideSchedule,
                    }),
                });
            }

            const payload: Record<string, unknown> = {
                staffId: resolvedStaffId,
                serviceIds: selectedServiceIds,
                startAt,
                isWalkIn,
                notes,
                allowOutsideSchedule,
                clientRequestId: requestId,
            };

            if (clientMode === "new") {
                payload["newClient"] = {
                    name: newClientName.trim(),
                    phone: newClientPhone.trim(),
                    ...(newClientNotes.trim()
                        ? { notes: newClientNotes.trim() }
                        : {}),
                };
            } else if (clientMode === "search" && selectedClient) {
                payload["clientId"] = selectedClient.id;
            } else {
                payload["clientId"] = null;
            }

            return apiRequest("/appointments", {
                method: "POST",
                body: JSON.stringify(payload),
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["appointments"] });
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
            await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            await queryClient.invalidateQueries({ queryKey: ["sales"] });
            onClose();
            showSuccess(
                seed.mode === "edit"
                    ? "Booking Updated"
                    : isWalkIn
                      ? "Walk-in Recorded"
                      : "Booking Saved",
                seed.mode === "edit"
                    ? "Appointment details have been updated."
                    : isWalkIn
                      ? "Walk-in visit added to the schedule."
                      : "Appointment added to the salon schedule.",
            );
        },
        onError: (err, allowOutsideSchedule) => {
            if (isNetworkOfflineError(err) && seed.mode === "create") {
                const startAt = `${dateStr} ${timeStr}:00`;
                const queuedPayload: Record<string, unknown> = {
                    staffId: resolvedStaffId,
                    serviceIds: selectedServiceIds,
                    startAt,
                    isWalkIn,
                    notes,
                    allowOutsideSchedule,
                    clientRequestId: requestId,
                };
                if (clientMode === "new") {
                    queuedPayload["newClient"] = {
                        name: newClientName.trim(),
                        phone: newClientPhone.trim(),
                        ...(newClientNotes.trim()
                            ? { notes: newClientNotes.trim() }
                            : {}),
                    };
                } else if (clientMode === "search" && selectedClient) {
                    queuedPayload["clientId"] = selectedClient.id;
                } else {
                    queuedPayload["clientId"] = null;
                }

                enqueueOfflineMutation({
                    id: requestId,
                    label: isWalkIn ? "Walk-in booking" : "New booking",
                    path: "/appointments",
                    method: "POST",
                    body: queuedPayload,
                    createdAt: new Date().toISOString(),
                });
                onClose();
                showInfo("Saved Offline", t.offline.queuedNotice);
                return;
            }

            if (err instanceof ApiError) {
                const details = err.details as { canOverride?: boolean } | undefined;
                const canOverride =
                    err.code === "OUTSIDE_SCHEDULE" && Boolean(details?.canOverride);
                showError(
                    canOverride ? "Outside Working Hours" : "Booking Not Saved",
                    err.message,
                    canOverride
                        ? {
                              actionLabel: "Override schedule & save anyway",
                              onAction: () => mutation.mutate(true),
                          }
                        : undefined,
                );
                return;
            }
            showError(
                "Booking Not Saved",
                "Could not save booking. Please try again.",
            );
        },
    });

    const handleSubmit = (e: FormEvent, allowOverride = false) => {
        e.preventDefault();

        if (selectedServiceIds.length === 0) {
            showError("Select Services", "Please tap at least one service.");
            return;
        }
        if (resolvedStaffId <= 0) {
            showError("Select Stylist", "Please choose a stylist.");
            return;
        }
        if (
            clientMode === "new" &&
            (!newClientName.trim() || !newClientPhone.trim())
        ) {
            showError(
                "Missing Client Details",
                "Please enter both client name and phone number.",
            );
            return;
        }
        if (clientMode === "search" && !isWalkIn && !selectedClient) {
            showError(
                "Choose a Client",
                "Please choose a client, add a new client, or switch to quick walk-in.",
            );
            return;
        }

        mutation.mutate(allowOverride);
    };

    return (
        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-5">
<<<<<<< HEAD
=======
            {errorMsg && (
                <div
                    role="alert"
                    className="rounded-xl border border-salon-error-border bg-salon-error-bg px-4 py-3 text-sm text-salon-error"
                >
                    <div className="flex items-start gap-2">
                        <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="flex-1">
                            <p className="font-medium">{errorMsg}</p>
                            {outsideScheduleCanOverride && (
                                <button
                                    type="button"
                                    onClick={() => mutation.mutate(true)}
                                    className="mt-2 rounded-full bg-salon-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-salon-teal-dark"
                                >
                                    Override schedule &amp; save anyway
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
            {/* Step 1: Client */}
            <fieldset className="space-y-2.5">
                <legend className="text-sm font-bold text-salon-charcoal">
                    1. Client
                </legend>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setClientMode("search")}
                        className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                            clientMode === "search"
                                ? "border-salon-teal bg-salon-mint text-salon-teal"
                                : "border-salon-beige/70 bg-white text-salon-charcoal"
                        }`}
                    >
                        Find Client
                    </button>
                    {seed.mode !== "edit" && (
                        <button
                            type="button"
                            onClick={() => {
                                setClientMode("new");
                                setSelectedClient(null);
                            }}
                            className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                                clientMode === "new"
                                    ? "border-salon-teal bg-salon-mint text-salon-teal"
                                    : "border-salon-beige/70 bg-white text-salon-charcoal"
                            }`}
                        >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.actions.addNewClient}</span>
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            setClientMode("unnamed");
                            setSelectedClient(null);
                            setIsWalkIn(true);
                        }}
                        className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                            clientMode === "unnamed"
                                ? "border-salon-teal bg-salon-cream text-salon-charcoal ring-1 ring-salon-teal/35"
                                : "border-salon-beige/70 bg-white text-salon-charcoal"
                        }`}
                    >
                        <Zap className="h-3.5 w-3.5 text-salon-teal" aria-hidden="true" />
                        <span>{t.actions.unnamedWalkIn}</span>
                    </button>
                </div>

                {clientMode === "search" && (
                    <div className="space-y-2">
                        {selectedClient ? (
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-salon-teal/40 bg-salon-mint/55 px-3.5 py-2.5">
                                <div>
                                    <p className="text-sm font-semibold text-salon-charcoal">
                                        {selectedClient.name}
                                    </p>
                                    <p className="text-xs text-salon-teal">
                                        {selectedClient.phone}
                                        {selectedClient.notes
                                            ? ` • Note: ${selectedClient.notes}`
                                            : ""}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedClient(null)}
                                    className="rounded-full border border-salon-teal/40 bg-white px-3 py-1 text-xs font-semibold text-salon-teal"
                                >
                                    Change
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-salon-charcoal/45"
                                        aria-hidden="true"
                                    />
                                    <input
                                        type="search"
                                        aria-label="Search client by name or phone"
                                        placeholder="Search name or phone..."
                                        value={clientSearch}
                                        onChange={(e) => setClientSearch(e.target.value)}
                                        className="w-full rounded-xl border border-salon-beige bg-white py-2.5 pl-9 pr-3 text-salon-charcoal focus:border-salon-teal"
                                    />
                                </div>
                                <div className="max-h-36 divide-y divide-salon-beige/35 overflow-y-auto rounded-xl border border-salon-beige/65 bg-white">
                                    {(clientsData?.clients ?? []).slice(0, 6).map((c) => (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setSelectedClient(c)}
                                            className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-salon-cream"
                                        >
                                            <span className="text-sm font-medium text-salon-charcoal">
                                                {c.name}
                                            </span>
                                            <span className="text-xs text-salon-charcoal/60">
                                                {c.phone}
                                            </span>
                                        </button>
                                    ))}
                                    {(clientsData?.clients ?? []).length === 0 && (
                                        <p className="px-3 py-2 text-xs text-salon-charcoal/60">
                                            No matching clients — click &ldquo;+ New client&rdquo;.
                                        </p>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {clientMode === "new" && (
                    <div className="grid gap-3 rounded-xl border border-salon-beige/65 bg-salon-cream/60 p-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="quick-client-name"
                                className="block text-xs font-semibold text-salon-charcoal"
                            >
                                Client Name *
                            </label>
                            <input
                                id="quick-client-name"
                                type="text"
                                autoComplete="name"
                                value={newClientName}
                                onChange={(e) => setNewClientName(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="quick-client-phone"
                                className="block text-xs font-semibold text-salon-charcoal"
                            >
                                Phone Number *
                            </label>
                            <input
                                id="quick-client-phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                value={newClientPhone}
                                onChange={(e) => setNewClientPhone(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label
                                htmlFor="quick-client-notes"
                                className="block text-xs font-semibold text-salon-charcoal"
                            >
                                {t.labels.notesHint}
                            </label>
                            <input
                                id="quick-client-notes"
                                type="text"
                                value={newClientNotes}
                                onChange={(e) => setNewClientNotes(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                    </div>
                )}
            </fieldset>

            {/* Step 2: Services */}
            <fieldset className="space-y-2.5">
                <legend className="text-sm font-bold text-salon-charcoal">
                    2. Services
                </legend>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveCategoryId("all")}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            activeCategoryId === "all"
                                ? "bg-salon-teal text-white"
                                : "bg-salon-cream text-salon-charcoal"
                        }`}
                    >
                        All
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveCategoryId(cat.id)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                                activeCategoryId === cat.id
                                    ? "bg-salon-teal text-white"
                                    : "bg-salon-cream text-salon-charcoal"
                            }`}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {filteredServices.map((svc) => {
                        const selected = selectedServiceIds.includes(svc.id);
                        return (
                            <button
                                key={svc.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => toggleService(svc.id)}
                                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                                    selected
                                        ? "border-salon-teal bg-salon-mint/55 text-salon-charcoal ring-1 ring-salon-teal"
                                        : "border-salon-beige/65 bg-white text-salon-charcoal hover:bg-salon-cream/60"
                                }`}
                            >
                                <div className="min-w-0 pr-2">
                                    <p className="truncate text-sm font-semibold">
                                        {svc.name}
                                    </p>
                                    <p className="text-xs text-salon-charcoal/60">
                                        {svc.durationMinutes} min
                                    </p>
                                </div>
                                <span className="shrink-0 text-sm font-bold text-salon-teal">
                                    {formatMoney(svc.price)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {selectedSummary.count > 0 && (
                    <div className="flex items-center justify-between rounded-xl bg-salon-cream px-3.5 py-2 text-xs font-semibold text-salon-charcoal">
                        <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-salon-teal" aria-hidden="true" />
                            {selectedSummary.count} selected •{" "}
                            {formatDuration(selectedSummary.totalMinutes)}
                        </span>
                        <span>{formatMoney(selectedSummary.totalPrice)}</span>
                    </div>
                )}
            </fieldset>

            {/* Step 3: Stylist & Time */}
            <fieldset className="space-y-3">
                <legend className="text-sm font-bold text-salon-charcoal">
                    3. Stylist &amp; Time
                </legend>
                <div className="flex flex-wrap gap-2">
                    {activeStaff
                        .filter((m) => isOwner || m.id === user?.id)
                        .map((member) => {
                            const offersAll =
                                selectedServiceIds.length === 0 ||
                                selectedServiceIds.every((id) =>
                                    member.serviceIds.includes(id),
                                );
                            const active = resolvedStaffId === member.id;
                            return (
                                <button
                                    key={member.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setStaffId(member.id)}
                                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                                        active
                                            ? "border-salon-charcoal bg-salon-charcoal text-white"
                                            : "border-salon-beige bg-white text-salon-charcoal hover:bg-salon-cream"
                                    }`}
                                >
                                    <span
                                        className="h-3 w-3 rounded-full"
                                        style={{ backgroundColor: member.colorHex }}
                                        aria-hidden="true"
                                    />
                                    <span>{member.name}</span>
                                    {!offersAll && (
                                        <span
                                            className={`text-[11px] ${
                                                active ? "text-salon-mint" : "text-salon-teal"
                                            }`}
                                        >
                                            (Other skill)
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="booking-date"
                            className="block text-xs font-semibold text-salon-charcoal"
                        >
                            Date
                        </label>
                        <input
                            id="booking-date"
                            type="date"
                            required
                            value={dateStr}
                            onChange={(e) => setDateStr(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="booking-time"
                            className="block text-xs font-semibold text-salon-charcoal"
                        >
                            Start Time
                        </label>
                        <input
                            id="booking-time"
                            type="time"
                            required
                            value={timeStr}
                            onChange={(e) => setTimeStr(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="booking-notes"
                        className="block text-xs font-semibold text-salon-charcoal"
                    >
                        Visit Notes (optional)
                    </label>
                    <input
                        id="booking-notes"
                        type="text"
                        placeholder="Any request for this visit..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                    />
                </div>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-salon-beige/45 pt-4">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-salon-charcoal">
                    <input
                        type="checkbox"
                        checked={isWalkIn}
                        onChange={(e) => setIsWalkIn(e.target.checked)}
                        className="h-4 w-4 accent-salon-teal"
                    />
                    <span>Mark as walk-in</span>
                </label>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full border border-salon-beige bg-white px-4 py-2.5 text-sm font-semibold text-salon-charcoal hover:bg-salon-cream"
                    >
                        {t.actions.cancel}
                    </button>
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className="rounded-full bg-salon-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-salon-teal-dark disabled:opacity-60"
                    >
                        {mutation.isPending
                            ? "Saving..."
                            : seed.mode === "edit"
                              ? "Save Changes"
                              : isWalkIn
                                ? "Add Walk-in"
                                : "Save Booking"}
                    </button>
                </div>
            </div>
        </form>
    );
}

export function BookingModal({ seed, onClose }: BookingModalProps) {
    const modalTitle =
        seed?.mode === "edit"
            ? "Edit / Reschedule Booking"
            : seed?.isWalkIn
              ? "Quick Walk-in"
              : "New Booking";

    const seedKey = seed
        ? `${seed.mode}-${seed.appointment?.id ?? "new"}-${seed.isWalkIn ? "w" : "b"}-${seed.initialDate ?? ""}-${seed.initialTime ?? ""}-${seed.initialStaffId ?? ""}`
        : "closed";

    return (
        <ModalDialog
            open={seed !== null}
            onClose={onClose}
            title={modalTitle}
            subtitle="Pick client, tap service, choose stylist & time"
            maxWidthClass="max-w-xl"
        >
            {seed && (
                <BookingModalBody key={seedKey} seed={seed} onClose={onClose} />
            )}
        </ModalDialog>
    );
}
