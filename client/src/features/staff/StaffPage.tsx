import { useMutation, useQuery } from "@tanstack/react-query";
import { Clock, Edit3, History, Plus, Power, Scissors } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
import {
    AppointmentStatusBadge,
    PaymentStatusBadge,
} from "../../components/common/StatusBadge.tsx";
<<<<<<< HEAD
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
=======
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
import { useI18n } from "../../i18n/useI18n.ts";
import { ApiError, apiRequest } from "../../lib/api.ts";
import {
    DAY_LABELS,
    formatDateTimeLabel,
    formatMoney,
    formatTimeLabel,
} from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type {
    Appointment,
    ServiceItem,
    StaffMember,
    StaffSchedule,
} from "../../types/salon.ts";

const COLOR_SWATCHES = [
    "#076B61",
    "#E11D48",
    "#2563EB",
    "#9333EA",
    "#D97706",
    "#059669",
];

function buildDefaultWeek(existing: StaffSchedule[]): StaffSchedule[] {
    const byDay = new Map(existing.map((s) => [s.dayOfWeek, s]));
    return DAY_LABELS.map((_, dayIdx) => {
        const found = byDay.get(dayIdx);
        return (
            found ?? {
                dayOfWeek: dayIdx,
                startTime: "09:00",
                endTime: "18:00",
                isWorking: dayIdx !== 0,
            }
        );
    });
}

export function StaffPage() {
    const { t } = useI18n();
    const { showSuccess, showError } = useTransactionDialog();
    const [profileModal, setProfileModal] = useState<
        { mode: "create" } | { mode: "edit"; member: StaffMember } | null
    >(null);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<"owner" | "staff">("staff");
    const [colorHex, setColorHex] = useState(COLOR_SWATCHES[0]!);
    const [isActive, setIsActive] = useState(true);

    const [scheduleTarget, setScheduleTarget] = useState<StaffMember | null>(
        null,
    );
    const [draftSchedules, setDraftSchedules] = useState<StaffSchedule[]>([]);

    const [servicesTarget, setServicesTarget] = useState<StaffMember | null>(
        null,
    );
    const [draftServiceIds, setDraftServiceIds] = useState<number[]>([]);

    const [historyTarget, setHistoryTarget] = useState<StaffMember | null>(
        null,
    );

    const { data: staffData, isLoading } = useQuery({
        queryKey: ["staff", true],
        queryFn: () =>
            apiRequest<{ staff: StaffMember[] }>("/staff?includeInactive=true"),
    });

    const { data: servicesData } = useQuery({
        queryKey: ["services", false],
        queryFn: () => apiRequest<{ services: ServiceItem[] }>("/services"),
    });

    const { data: staffHistoryData, isLoading: staffHistoryLoading } = useQuery({
        queryKey: ["staff", "appointments", historyTarget?.id],
        queryFn: () =>
            apiRequest<{
                staffMember: StaffMember;
                appointments: Appointment[];
            }>(`/staff/${historyTarget!.id}/appointments`),
        enabled: historyTarget !== null,
    });

    const staffList = staffData?.staff ?? [];
    const servicesList = servicesData?.services ?? [];
    const serviceMap = new Map(servicesList.map((s) => [s.id, s.name]));

    const openCreate = () => {
        setProfileModal({ mode: "create" });
        setName("");
        setPhone("");
        setEmail("");
        setPassword("");
        setRole("staff");
        setColorHex("#076B61");
        setIsActive(true);
    };

    const openEdit = (member: StaffMember) => {
        setProfileModal({ mode: "edit", member });
        setName(member.name);
        setPhone(member.phone ?? "");
        setEmail(member.email ?? "");
        setPassword("");
        setRole(member.role);
        setColorHex(member.colorHex);
        setIsActive(member.isActive);
    };

    const saveProfileMutation = useMutation({
        mutationFn: async () => {
            if (profileModal?.mode === "edit") {
                const payload: Record<string, unknown> = {
                    name: name.trim(),
                    phone: phone.trim(),
                    email: email.trim(),
                    role,
                    colorHex,
                    isActive,
                };
                if (password.trim()) {
                    payload["password"] = password;
                }
                return apiRequest(`/staff/${profileModal.member.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(payload),
                });
            }
            return apiRequest("/staff", {
                method: "POST",
                body: JSON.stringify({
                    name: name.trim(),
                    phone: phone.trim(),
                    email: email.trim(),
                    password,
                    role,
                    colorHex,
                    serviceIds: [],
                }),
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            const mode = profileModal?.mode;
            const savedName = name.trim();
            setProfileModal(null);
            showSuccess(
                mode === "edit"
                    ? "Staff Profile Updated"
                    : "Staff Member Added",
                `${savedName} has been saved.`,
            );
        },
        onError: (err) => {
            showError(
                "Staff Profile Not Saved",
                err instanceof ApiError ? err.message : "Could not save staff.",
            );
        },
    });

    const toggleActiveMutation = useMutation({
        mutationFn: (member: StaffMember) =>
            apiRequest(`/staff/${member.id}`, {
                method: "PATCH",
                body: JSON.stringify({ isActive: !member.isActive }),
            }),
<<<<<<< HEAD
        onSuccess: async (_res, member) => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            showSuccess(
                member.isActive ? "Account Deactivated" : "Account Activated",
                `${member.name}'s account is now ${member.isActive ? "inactive" : "active"}.`,
            );
        },
        onError: (err) => {
            showError(
                "Status Update Failed",
                err instanceof ApiError
                    ? err.message
                    : "Could not update account status.",
            );
=======
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
        },
    });

    const saveScheduleMutation = useMutation({
        mutationFn: async () => {
            if (!scheduleTarget) return;
            return apiRequest(`/staff/${scheduleTarget.id}/schedule`, {
                method: "PUT",
                body: JSON.stringify({ schedules: draftSchedules }),
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            const targetName = scheduleTarget?.name ?? "Staff member";
            setScheduleTarget(null);
            showSuccess(
                "Working Hours Saved",
                `Updated weekly schedule for ${targetName}.`,
            );
        },
        onError: (err) => {
            showError(
                "Schedule Not Saved",
                err instanceof ApiError
                    ? err.message
                    : "Could not update schedule.",
            );
        },
    });

    const saveServicesMutation = useMutation({
        mutationFn: async () => {
            if (!servicesTarget) return;
            return apiRequest(`/staff/${servicesTarget.id}/services`, {
                method: "PUT",
                body: JSON.stringify({ serviceIds: draftServiceIds }),
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            const targetName = servicesTarget?.name ?? "Staff member";
            setServicesTarget(null);
            showSuccess(
                "Services Assigned",
                `Updated offered services for ${targetName}.`,
            );
        },
        onError: (err) => {
            showError(
                "Services Not Saved",
                err instanceof ApiError
                    ? err.message
                    : "Could not assign services.",
            );
        },
    });

    const handleProfileSubmit = (e: FormEvent) => {
        e.preventDefault();
        saveProfileMutation.mutate();
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-salon-beige/65 bg-white p-4 shadow-xs sm:p-5">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        Team Management
                    </p>
                    <h1 className="font-serif text-2xl font-semibold text-salon-charcoal">
                        {t.nav.staff}
                    </h1>
                    <p className="text-sm text-salon-charcoal/70">
                        Stylist accounts, assigned services, availability, and
                        appointment history
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-1.5 rounded-full bg-salon-teal px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-salon-teal-dark"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>+ Add Staff</span>
                </button>
            </div>

            {isLoading ? (
                <p className="rounded-2xl border border-salon-beige/65 bg-white p-6 text-sm text-salon-charcoal/60">
                    Loading team...
                </p>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {staffList.map((member) => (
                        <section
                            key={member.id}
                            className={`rounded-2xl border bg-white p-5 shadow-xs ${
                                member.isActive
                                    ? "border-salon-beige/65"
                                    : "border-salon-beige/45 opacity-70"
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <span
                                        className="h-4 w-4 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor: member.colorHex,
                                        }}
                                        aria-hidden="true"
                                    />
                                    <div>
                                        <h2 className="font-serif text-lg font-semibold text-salon-charcoal">
                                            {member.name}
                                        </h2>
                                        <p className="text-xs text-salon-charcoal/65">
                                            {member.role === "owner"
                                                ? "Owner"
                                                : "Stylist"}{" "}
                                            · {member.email || member.phone}
                                        </p>
                                    </div>
                                </div>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                        member.isActive
                                            ? "bg-salon-mint text-salon-teal"
                                            : "border border-salon-error-border bg-salon-error-bg text-salon-error"
                                    }`}
                                >
                                    {member.isActive ? "Active" : "Inactive"}
                                </span>
                            </div>

                            <div className="mt-3 text-xs text-salon-charcoal/75">
                                <p className="font-semibold text-salon-charcoal">
                                    Offered services ({member.serviceIds.length}):
                                </p>
                                <p className="mt-0.5">
                                    {member.serviceIds.length > 0
                                        ? member.serviceIds
                                              .map((id) => serviceMap.get(id))
                                              .filter(Boolean)
                                              .join(", ")
                                        : "None assigned yet"}
                                </p>
                            </div>

                            <div className="mt-3 text-xs text-salon-charcoal/75">
                                <p className="font-semibold text-salon-charcoal">
                                    Working days:
                                </p>
                                <p className="mt-0.5">
                                    {member.schedules
                                        .filter((s) => s.isWorking)
                                        .map(
                                            (s) =>
                                                `${DAY_LABELS[s.dayOfWeek]?.slice(0, 3)} (${formatTimeLabel(s.startTime)}–${formatTimeLabel(s.endTime)})`,
                                        )
                                        .join(" • ") || "Not set"}
                                </p>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2 border-t border-salon-beige/40 pt-3">
                                <button
                                    type="button"
                                    onClick={() => openEdit(member)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-salon-beige/70 bg-white px-3 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                >
                                    <Edit3
                                        className="h-3.5 w-3.5 text-salon-teal"
                                        aria-hidden="true"
                                    />
                                    <span>Profile</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setServicesTarget(member);
                                        setDraftServiceIds(member.serviceIds);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-salon-beige/70 bg-white px-3 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                >
                                    <Scissors
                                        className="h-3.5 w-3.5 text-salon-teal"
                                        aria-hidden="true"
                                    />
                                    <span>Services</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setScheduleTarget(member);
                                        setDraftSchedules(
                                            buildDefaultWeek(member.schedules),
                                        );
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-salon-beige/70 bg-white px-3 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                >
                                    <Clock
                                        className="h-3.5 w-3.5 text-salon-teal"
                                        aria-hidden="true"
                                    />
                                    <span>Schedule</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setHistoryTarget(member)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-salon-beige/70 bg-white px-3 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                >
                                    <History
                                        className="h-3.5 w-3.5 text-salon-teal"
                                        aria-hidden="true"
                                    />
                                    <span>History</span>
                                </button>
                                <button
                                    type="button"
                                    disabled={toggleActiveMutation.isPending}
                                    onClick={() =>
                                        toggleActiveMutation.mutate(member)
                                    }
                                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                                        member.isActive
                                            ? "border-salon-error-border bg-salon-error-bg text-salon-error"
                                            : "border-salon-teal/35 bg-salon-mint text-salon-teal"
                                    }`}
                                >
                                    <Power
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {member.isActive
                                            ? t.actions.deactivate
                                            : t.actions.reactivate}
                                    </span>
                                </button>
                            </div>
                        </section>
                    ))}
                </div>
            )}

            {/* Add / Edit Staff Modal */}
            <ModalDialog
                open={profileModal !== null}
                onClose={() => setProfileModal(null)}
                title={
                    profileModal?.mode === "edit"
                        ? "Edit Staff Profile"
                        : "Add Staff Member"
                }
            >
                <form onSubmit={handleProfileSubmit} className="space-y-3.5">
<<<<<<< HEAD
=======
                    {profileError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-salon-error-border bg-salon-error-bg px-3.5 py-2 text-sm text-salon-error"
                        >
                            {profileError}
                        </div>
                    )}

>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    <div>
                        <label
                            htmlFor="staff-name"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Full Name *
                        </label>
                        <input
                            id="staff-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="staff-email"
                                className="block text-sm font-semibold text-salon-charcoal"
                            >
                                Email
                            </label>
                            <input
                                id="staff-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="staff-phone"
                                className="block text-sm font-semibold text-salon-charcoal"
                            >
                                Phone
                            </label>
                            <input
                                id="staff-phone"
                                type="tel"
                                inputMode="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="staff-password"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            {profileModal?.mode === "edit"
                                ? "New Password (leave blank to keep current)"
                                : "Password * (min 6 characters)"}
                        </label>
                        <input
                            id="staff-password"
                            type="password"
                            required={profileModal?.mode === "create"}
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="staff-role"
                                className="block text-sm font-semibold text-salon-charcoal"
                            >
                                Role
                            </label>
                            <select
                                id="staff-role"
                                value={role}
                                onChange={(e) =>
                                    setRole(
                                        e.target.value as "owner" | "staff",
                                    )
                                }
                                className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            >
                                <option value="staff">
                                    Staff (own schedule only)
                                </option>
                                <option value="owner">
                                    Owner (full access)
                                </option>
                            </select>
                        </div>

                        <div>
                            <span className="block text-sm font-semibold text-salon-charcoal">
                                Calendar Color
                            </span>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {COLOR_SWATCHES.map((swatch) => (
                                    <button
                                        key={swatch}
                                        type="button"
                                        aria-label={`Color ${swatch}`}
                                        aria-pressed={colorHex === swatch}
                                        onClick={() => setColorHex(swatch)}
                                        style={{ backgroundColor: swatch }}
                                        className={`h-8 w-8 rounded-full border-2 ${
                                            colorHex === swatch
                                                ? "scale-110 border-salon-charcoal"
                                                : "border-white"
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {profileModal?.mode === "edit" && (
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-salon-charcoal">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                className="h-4 w-4 accent-salon-teal"
                            />
                            <span>Account active</span>
                        </label>
                    )}

                    <div className="flex justify-end gap-2 border-t border-salon-beige/45 pt-3">
                        <button
                            type="button"
                            onClick={() => setProfileModal(null)}
                            className="rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveProfileMutation.isPending}
                            className="rounded-full bg-salon-teal px-5 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                        >
                            {saveProfileMutation.isPending
                                ? "Saving..."
                                : t.actions.save}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            {/* Staff Schedule Modal */}
            <ModalDialog
                open={scheduleTarget !== null}
                onClose={() => setScheduleTarget(null)}
                title={`Working Hours — ${scheduleTarget?.name ?? ""}`}
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        saveScheduleMutation.mutate();
                    }}
                    className="space-y-3"
                >
<<<<<<< HEAD
=======
                    {scheduleError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-salon-error-border bg-salon-error-bg px-3 py-2 text-sm text-salon-error"
                        >
                            {scheduleError}
                        </div>
                    )}

>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    <div className="space-y-2">
                        {draftSchedules.map((day, idx) => (
                            <div
                                key={day.dayOfWeek}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-salon-beige/65 p-2.5"
                            >
                                <label className="inline-flex min-w-28 items-center gap-2 text-sm font-semibold text-salon-charcoal">
                                    <input
                                        type="checkbox"
                                        checked={day.isWorking}
                                        onChange={(e) => {
                                            const checked = e.target.checked;
                                            setDraftSchedules((prev) =>
                                                prev.map((d, i) =>
                                                    i === idx
                                                        ? {
                                                              ...d,
                                                              isWorking: checked,
                                                          }
                                                        : d,
                                                ),
                                            );
                                        }}
                                        className="h-4 w-4 accent-salon-teal"
                                    />
                                    <span>{DAY_LABELS[day.dayOfWeek]}</span>
                                </label>

                                {day.isWorking ? (
                                    <div className="flex items-center gap-1.5 text-sm">
                                        <input
                                            type="time"
                                            aria-label={`${DAY_LABELS[day.dayOfWeek]} start time`}
                                            value={day.startTime}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setDraftSchedules((prev) =>
                                                    prev.map((d, i) =>
                                                        i === idx
                                                            ? {
                                                                  ...d,
                                                                  startTime: val,
                                                              }
                                                            : d,
                                                    ),
                                                );
                                            }}
                                            className="rounded-lg border border-salon-beige px-2 py-1 text-salon-charcoal"
                                        />
                                        <span>to</span>
                                        <input
                                            type="time"
                                            aria-label={`${DAY_LABELS[day.dayOfWeek]} end time`}
                                            value={day.endTime}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setDraftSchedules((prev) =>
                                                    prev.map((d, i) =>
                                                        i === idx
                                                            ? {
                                                                  ...d,
                                                                  endTime: val,
                                                              }
                                                            : d,
                                                    ),
                                                );
                                            }}
                                            className="rounded-lg border border-salon-beige px-2 py-1 text-salon-charcoal"
                                        />
                                    </div>
                                ) : (
                                    <span className="text-xs font-medium text-salon-charcoal/50">
                                        Day off
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-salon-beige/45 pt-3">
                        <button
                            type="button"
                            onClick={() => setScheduleTarget(null)}
                            className="rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveScheduleMutation.isPending}
                            className="rounded-full bg-salon-teal px-5 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                        >
                            {saveScheduleMutation.isPending
                                ? "Saving..."
                                : "Save Schedule"}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            {/* Staff Services Assignment Modal */}
            <ModalDialog
                open={servicesTarget !== null}
                onClose={() => setServicesTarget(null)}
                title={`Services Offered — ${servicesTarget?.name ?? ""}`}
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        saveServicesMutation.mutate();
                    }}
                    className="space-y-3"
                >
                    <div className="grid gap-2 sm:grid-cols-2">
                        {servicesList.map((svc) => {
                            const checked = draftServiceIds.includes(svc.id);
                            return (
                                <label
                                    key={svc.id}
                                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${
                                        checked
                                            ? "border-salon-teal bg-salon-mint/55 font-semibold text-salon-teal"
                                            : "border-salon-beige/65 bg-white text-salon-charcoal"
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                            setDraftServiceIds((prev) =>
                                                prev.includes(svc.id)
                                                    ? prev.filter(
                                                          (id) => id !== svc.id,
                                                      )
                                                    : [...prev, svc.id],
                                            )
                                        }
                                        className="h-4 w-4 accent-salon-teal"
                                    />
                                    <span>{svc.name}</span>
                                </label>
                            );
                        })}
                    </div>
                    <div className="flex justify-end gap-2 border-t border-salon-beige/45 pt-3">
                        <button
                            type="button"
                            onClick={() => setServicesTarget(null)}
                            className="rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveServicesMutation.isPending}
                            className="rounded-full bg-salon-teal px-5 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                        >
                            {saveServicesMutation.isPending
                                ? "Saving..."
                                : "Save Services"}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            {/* Staff Appointment History Modal */}
            <ModalDialog
                open={historyTarget !== null}
                onClose={() => setHistoryTarget(null)}
                title={`Appointment History — ${historyTarget?.name ?? ""}`}
                maxWidthClass="max-w-xl"
            >
                {staffHistoryLoading ? (
                    <p className="py-6 text-center text-sm text-salon-charcoal/65">
                        Loading appointment history...
                    </p>
                ) : (staffHistoryData?.appointments ?? []).length === 0 ? (
                    <p className="py-6 text-center text-sm text-salon-charcoal/65">
                        No appointments recorded for this stylist yet.
                    </p>
                ) : (
                    <ul className="space-y-2.5">
                        {staffHistoryData!.appointments.map((appt) => (
                            <li
                                key={appt.id}
                                className="rounded-xl border border-salon-beige/55 bg-salon-cream/55 p-3 text-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-salon-charcoal">
                                        {appt.referenceCode} ·{" "}
                                        {formatDateTimeLabel(appt.startAt)}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <AppointmentStatusBadge
                                            status={appt.status}
                                        />
                                        <PaymentStatusBadge
                                            isPaid={appt.payment !== null}
                                        />
                                    </div>
                                </div>
                                <p className="mt-1 text-xs text-salon-charcoal/80">
                                    Client:{" "}
                                    {appt.clientName ?? "Walk-in Client"} ·{" "}
                                    {appt.services
                                        .map((s) => s.name)
                                        .join(", ")}
                                </p>
                                <p className="mt-1 text-xs font-semibold text-salon-teal">
                                    {formatMoney(appt.totalPrice)}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </ModalDialog>
        </div>
    );
}
