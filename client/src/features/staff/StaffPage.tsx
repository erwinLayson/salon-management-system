import { useMutation, useQuery } from "@tanstack/react-query";
import { Clock, Edit3, Plus, Scissors } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
import { useI18n } from "../../i18n/useI18n.ts";
import { ApiError, apiRequest } from "../../lib/api.ts";
import { DAY_LABELS, formatTimeLabel } from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type {
    ServiceItem,
    StaffMember,
    StaffSchedule,
} from "../../types/salon.ts";

const COLOR_SWATCHES = [
    "#0F766E",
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
    const [profileModal, setProfileModal] = useState<
        { mode: "create" } | { mode: "edit"; member: StaffMember } | null
    >(null);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<"owner" | "staff">("staff");
    const [colorHex, setColorHex] = useState(COLOR_SWATCHES[1]!);
    const [isActive, setIsActive] = useState(true);
    const [profileError, setProfileError] = useState<string | null>(null);

    const [scheduleTarget, setScheduleTarget] = useState<StaffMember | null>(
        null,
    );
    const [draftSchedules, setDraftSchedules] = useState<StaffSchedule[]>([]);
    const [scheduleError, setScheduleError] = useState<string | null>(null);

    const [servicesTarget, setServicesTarget] = useState<StaffMember | null>(
        null,
    );
    const [draftServiceIds, setDraftServiceIds] = useState<number[]>([]);

    const { data: staffData, isLoading } = useQuery({
        queryKey: ["staff", true],
        queryFn: () =>
            apiRequest<{ staff: StaffMember[] }>("/staff?includeInactive=true"),
    });

    const { data: servicesData } = useQuery({
        queryKey: ["services", false],
        queryFn: () => apiRequest<{ services: ServiceItem[] }>("/services"),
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
        setColorHex("#E11D48");
        setIsActive(true);
        setProfileError(null);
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
        setProfileError(null);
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
            setProfileModal(null);
        },
        onError: (err) => {
            setProfileError(
                err instanceof ApiError ? err.message : "Could not save staff.",
            );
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
            setScheduleTarget(null);
        },
        onError: (err) => {
            setScheduleError(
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
            setServicesTarget(null);
        },
    });

    const handleProfileSubmit = (e: FormEvent) => {
        e.preventDefault();
        setProfileError(null);
        saveProfileMutation.mutate();
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">
                        {t.nav.staff}
                    </h1>
                    <p className="text-sm text-slate-600">
                        Stylist profiles, offered services, and working hours
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>+ Add Staff</span>
                </button>
            </div>

            {isLoading ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Loading team...
                </p>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {staffList.map((member) => (
                        <section
                            key={member.id}
                            className={`rounded-2xl border bg-white p-4 shadow-xs ${
                                member.isActive
                                    ? "border-slate-200"
                                    : "border-slate-200 opacity-65"
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <span
                                        className="h-4 w-4 shrink-0 rounded-full"
                                        style={{ backgroundColor: member.colorHex }}
                                        aria-hidden="true"
                                    />
                                    <div>
                                        <h2 className="text-base font-bold text-slate-900">
                                            {member.name}
                                        </h2>
                                        <p className="text-xs text-slate-500">
                                            {member.role === "owner" ? "Owner" : "Stylist"} •{" "}
                                            {member.email || member.phone}
                                        </p>
                                    </div>
                                </div>
                                {!member.isActive && (
                                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                                        Inactive
                                    </span>
                                )}
                            </div>

                            <div className="mt-3 text-xs text-slate-600">
                                <p className="font-semibold text-slate-800">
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

                            <div className="mt-3 text-xs text-slate-600">
                                <p className="font-semibold text-slate-800">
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

                            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                                <button
                                    type="button"
                                    onClick={() => openEdit(member)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                >
                                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Profile</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setServicesTarget(member);
                                        setDraftServiceIds(member.serviceIds);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                >
                                    <Scissors
                                        className="h-3.5 w-3.5"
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
                                        setScheduleError(null);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                >
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Schedule</span>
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
                    {profileError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-800"
                        >
                            {profileError}
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="staff-name"
                            className="block text-sm font-semibold text-slate-800"
                        >
                            Full Name *
                        </label>
                        <input
                            id="staff-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="staff-email"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Email
                            </label>
                            <input
                                id="staff-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="staff-phone"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Phone
                            </label>
                            <input
                                id="staff-phone"
                                type="tel"
                                inputMode="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="staff-password"
                            className="block text-sm font-semibold text-slate-800"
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
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="staff-role"
                                className="block text-sm font-semibold text-slate-800"
                            >
                                Role
                            </label>
                            <select
                                id="staff-role"
                                value={role}
                                onChange={(e) =>
                                    setRole(e.target.value as "owner" | "staff")
                                }
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                            >
                                <option value="staff">Staff (own schedule only)</option>
                                <option value="owner">Owner (full access)</option>
                            </select>
                        </div>

                        <div>
                            <span className="block text-sm font-semibold text-slate-800">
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
                                                ? "border-slate-900 scale-110"
                                                : "border-white"
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {profileModal?.mode === "edit" && (
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                className="h-4 w-4 accent-teal-700"
                            />
                            <span>Account active</span>
                        </label>
                    )}

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                        <button
                            type="button"
                            onClick={() => setProfileModal(null)}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveProfileMutation.isPending}
                            className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white"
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
                        setScheduleError(null);
                        saveScheduleMutation.mutate();
                    }}
                    className="space-y-3"
                >
                    {scheduleError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
                        >
                            {scheduleError}
                        </div>
                    )}

                    <div className="space-y-2">
                        {draftSchedules.map((day, idx) => (
                            <div
                                key={day.dayOfWeek}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5"
                            >
                                <label className="inline-flex min-w-28 items-center gap-2 text-sm font-semibold text-slate-800">
                                    <input
                                        type="checkbox"
                                        checked={day.isWorking}
                                        onChange={(e) => {
                                            const checked = e.target.checked;
                                            setDraftSchedules((prev) =>
                                                prev.map((d, i) =>
                                                    i === idx
                                                        ? { ...d, isWorking: checked }
                                                        : d,
                                                ),
                                            );
                                        }}
                                        className="h-4 w-4 accent-teal-700"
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
                                                            ? { ...d, startTime: val }
                                                            : d,
                                                    ),
                                                );
                                            }}
                                            className="rounded-lg border border-slate-300 px-2 py-1"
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
                                                            ? { ...d, endTime: val }
                                                            : d,
                                                    ),
                                                );
                                            }}
                                            className="rounded-lg border border-slate-300 px-2 py-1"
                                        />
                                    </div>
                                ) : (
                                    <span className="text-xs font-medium text-slate-400">
                                        Day off
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                        <button
                            type="button"
                            onClick={() => setScheduleTarget(null)}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveScheduleMutation.isPending}
                            className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white"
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
                                            ? "border-teal-700 bg-teal-50 font-semibold text-teal-950"
                                            : "border-slate-200 bg-white text-slate-800"
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                            setDraftServiceIds((prev) =>
                                                prev.includes(svc.id)
                                                    ? prev.filter((id) => id !== svc.id)
                                                    : [...prev, svc.id],
                                            )
                                        }
                                        className="h-4 w-4 accent-teal-700"
                                    />
                                    <span>{svc.name}</span>
                                </label>
                            );
                        })}
                    </div>
                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                        <button
                            type="button"
                            onClick={() => setServicesTarget(null)}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveServicesMutation.isPending}
                            className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white"
                        >
                            {saveServicesMutation.isPending
                                ? "Saving..."
                                : "Save Services"}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
