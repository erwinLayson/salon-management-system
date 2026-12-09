import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, Clock, Search, UserPlus, Zap } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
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

    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [outsideScheduleCanOverride, setOutsideScheduleCanOverride] =
        useState(false);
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
            onClose();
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
                return;
            }

            if (err instanceof ApiError) {
                setErrorMsg(err.message);
                const details = err.details as { canOverride?: boolean } | undefined;
                setOutsideScheduleCanOverride(
                    err.code === "OUTSIDE_SCHEDULE" && Boolean(details?.canOverride),
                );
                return;
            }
            setErrorMsg("Could not save booking. Please try again.");
        },
    });

    const handleSubmit = (e: FormEvent, allowOverride = false) => {
        e.preventDefault();
        setErrorMsg(null);
        setOutsideScheduleCanOverride(false);

        if (selectedServiceIds.length === 0) {
            setErrorMsg("Please tap at least one service.");
            return;
        }
        if (resolvedStaffId <= 0) {
            setErrorMsg("Please choose a stylist.");
            return;
        }
        if (
            clientMode === "new" &&
            (!newClientName.trim() || !newClientPhone.trim())
        ) {
            setErrorMsg("Please enter both client name and phone number.");
            return;
        }
        if (clientMode === "search" && !isWalkIn && !selectedClient) {
            setErrorMsg(
                "Please choose a client, add a new client, or switch to quick walk-in.",
            );
            return;
        }

        mutation.mutate(allowOverride);
    };

    return (
        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-5">
            {errorMsg && (
                <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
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
                                    className="mt-2 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                                >
                                    Override schedule &amp; save anyway
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Step 1: Client */}
            <fieldset className="space-y-2.5">
                <legend className="text-sm font-bold text-slate-900">
                    1. Client
                </legend>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setClientMode("search")}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                            clientMode === "search"
                                ? "border-teal-700 bg-teal-50 text-teal-800"
                                : "border-slate-200 bg-white text-slate-700"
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
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                                clientMode === "new"
                                    ? "border-teal-700 bg-teal-50 text-teal-800"
                                    : "border-slate-200 bg-white text-slate-700"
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
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                            clientMode === "unnamed"
                                ? "border-amber-600 bg-amber-50 text-amber-900"
                                : "border-slate-200 bg-white text-slate-700"
                        }`}
                    >
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.actions.unnamedWalkIn}</span>
                    </button>
                </div>

                {clientMode === "search" && (
                    <div className="space-y-2">
                        {selectedClient ? (
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2.5">
                                <div>
                                    <p className="text-sm font-semibold text-teal-950">
                                        {selectedClient.name}
                                    </p>
                                    <p className="text-xs text-teal-800">
                                        {selectedClient.phone}
                                        {selectedClient.notes
                                            ? ` • Note: ${selectedClient.notes}`
                                            : ""}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedClient(null)}
                                    className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-900"
                                >
                                    Change
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"
                                        aria-hidden="true"
                                    />
                                    <input
                                        type="search"
                                        aria-label="Search client by name or phone"
                                        placeholder="Search name or phone..."
                                        value={clientSearch}
                                        onChange={(e) => setClientSearch(e.target.value)}
                                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-slate-900"
                                    />
                                </div>
                                <div className="max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                                    {(clientsData?.clients ?? []).slice(0, 6).map((c) => (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setSelectedClient(c)}
                                            className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50"
                                        >
                                            <span className="text-sm font-medium text-slate-900">
                                                {c.name}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                                {c.phone}
                                            </span>
                                        </button>
                                    ))}
                                    {(clientsData?.clients ?? []).length === 0 && (
                                        <p className="px-3 py-2 text-xs text-slate-500">
                                            No matching clients — click &ldquo;+ New client&rdquo;.
                                        </p>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {clientMode === "new" && (
                    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="quick-client-name"
                                className="block text-xs font-semibold text-slate-700"
                            >
                                Client Name *
                            </label>
                            <input
                                id="quick-client-name"
                                type="text"
                                autoComplete="name"
                                value={newClientName}
                                onChange={(e) => setNewClientName(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="quick-client-phone"
                                className="block text-xs font-semibold text-slate-700"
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
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label
                                htmlFor="quick-client-notes"
                                className="block text-xs font-semibold text-slate-700"
                            >
                                {t.labels.notesHint}
                            </label>
                            <input
                                id="quick-client-notes"
                                type="text"
                                value={newClientNotes}
                                onChange={(e) => setNewClientNotes(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                            />
                        </div>
                    </div>
                )}
            </fieldset>

            {/* Step 2: Services */}
            <fieldset className="space-y-2.5">
                <legend className="text-sm font-bold text-slate-900">
                    2. Services
                </legend>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveCategoryId("all")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            activeCategoryId === "all"
                                ? "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-700"
                        }`}
                    >
                        All
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveCategoryId(cat.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                activeCategoryId === cat.id
                                    ? "bg-slate-900 text-white"
                                    : "bg-slate-100 text-slate-700"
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
                                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                                    selected
                                        ? "border-teal-700 bg-teal-50 text-teal-950"
                                        : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                                }`}
                            >
                                <div className="min-w-0 pr-2">
                                    <p className="truncate text-sm font-semibold">
                                        {svc.name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {svc.durationMinutes} min
                                    </p>
                                </div>
                                <span className="shrink-0 text-sm font-bold">
                                    {formatMoney(svc.price)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {selectedSummary.count > 0 && (
                    <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800">
                        <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
                            {selectedSummary.count} selected •{" "}
                            {formatDuration(selectedSummary.totalMinutes)}
                        </span>
                        <span>{formatMoney(selectedSummary.totalPrice)}</span>
                    </div>
                )}
            </fieldset>

            {/* Step 3: Stylist & Time */}
            <fieldset className="space-y-3">
                <legend className="text-sm font-bold text-slate-900">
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
                                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${
                                        active
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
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
                                                active ? "text-amber-300" : "text-amber-700"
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
                            className="block text-xs font-semibold text-slate-700"
                        >
                            Date
                        </label>
                        <input
                            id="booking-date"
                            type="date"
                            required
                            value={dateStr}
                            onChange={(e) => setDateStr(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="booking-time"
                            className="block text-xs font-semibold text-slate-700"
                        >
                            Start Time
                        </label>
                        <input
                            id="booking-time"
                            type="time"
                            required
                            value={timeStr}
                            onChange={(e) => setTimeStr(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                        />
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="booking-notes"
                        className="block text-xs font-semibold text-slate-700"
                    >
                        Visit Notes (optional)
                    </label>
                    <input
                        id="booking-notes"
                        type="text"
                        placeholder="Any request for this visit..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                    />
                </div>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                        type="checkbox"
                        checked={isWalkIn}
                        onChange={(e) => setIsWalkIn(e.target.checked)}
                        className="h-4 w-4 accent-teal-700"
                    />
                    <span>Mark as walk-in</span>
                </label>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        {t.actions.cancel}
                    </button>
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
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
