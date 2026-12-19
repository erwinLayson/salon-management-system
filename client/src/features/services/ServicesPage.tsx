import { useMutation, useQuery } from "@tanstack/react-query";
import { Edit3, FolderPlus, Plus, Power } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ModalDialog } from "../../components/ModalDialog.tsx";
import { useTransactionDialog } from "../../components/feedback/useTransactionDialog.ts";
import { useI18n } from "../../i18n/useI18n.ts";
import { ApiError, apiRequest } from "../../lib/api.ts";
import { formatDuration, formatMoney } from "../../lib/dateFormat.ts";
import { queryClient } from "../../lib/queryClient.ts";
import type { ServiceCategory, ServiceItem } from "../../types/salon.ts";
import { useAuth } from "../auth/useAuth.ts";

export function ServicesPage() {
    const { user } = useAuth();
    const { t } = useI18n();
    const { showSuccess, showError } = useTransactionDialog();
    const isOwner = user?.role === "owner";

    const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
        "all",
    );
    const [showInactive, setShowInactive] = useState(isOwner);

    const [serviceModal, setServiceModal] = useState<
        { mode: "create" } | { mode: "edit"; service: ServiceItem } | null
    >(null);
    const [svcName, setSvcName] = useState("");
    const [svcCategoryId, setSvcCategoryId] = useState<number>(0);
    const [svcPrice, setSvcPrice] = useState("");
    const [svcDuration, setSvcDuration] = useState("30");

    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [catName, setCatName] = useState("");

    const { data: categoriesData } = useQuery({
        queryKey: ["categories", showInactive],
        queryFn: () =>
            apiRequest<{ categories: ServiceCategory[] }>(
                `/categories?includeInactive=${showInactive}`,
            ),
    });

    const { data: servicesData, isLoading } = useQuery({
        queryKey: ["services", showInactive],
        queryFn: () =>
            apiRequest<{ services: ServiceItem[] }>(
                `/services?includeInactive=${showInactive}`,
            ),
    });

    const categories = categoriesData?.categories ?? [];

    const filteredServices = useMemo(() => {
        const services = servicesData?.services ?? [];
        if (activeCategoryId === "all") return services;
        return services.filter((s) => s.categoryId === activeCategoryId);
    }, [servicesData, activeCategoryId]);

    const openCreateService = () => {
        setServiceModal({ mode: "create" });
        setSvcName("");
        setSvcCategoryId(categories[0]?.id ?? 0);
        setSvcPrice("");
        setSvcDuration("30");
    };

    const openEditService = (svc: ServiceItem) => {
        setServiceModal({ mode: "edit", service: svc });
        setSvcName(svc.name);
        setSvcCategoryId(svc.categoryId);
        setSvcPrice(String(svc.price));
        setSvcDuration(String(svc.durationMinutes));
    };

    const saveServiceMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                categoryId: Number(svcCategoryId),
                name: svcName.trim(),
                price: Number(svcPrice),
                durationMinutes: Number(svcDuration),
            };
            if (serviceModal?.mode === "edit") {
                return apiRequest(`/services/${serviceModal.service.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(payload),
                });
            }
            return apiRequest("/services", {
                method: "POST",
                body: JSON.stringify(payload),
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["services"] });
            const mode = serviceModal?.mode;
            const savedName = svcName.trim();
            setServiceModal(null);
            showSuccess(
                mode === "edit" ? "Service Updated" : "Service Added",
                `"${savedName}" has been saved to the menu.`,
            );
        },
        onError: (err) => {
            showError(
                "Service Not Saved",
                err instanceof ApiError
                    ? err.message
                    : "Could not save service.",
            );
        },
    });

    const toggleMutation = useMutation({
        mutationFn: (svc: ServiceItem) =>
            apiRequest(`/services/${svc.id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ isActive: !svc.isActive }),
            }),
        onSuccess: async (_res, svc) => {
            await queryClient.invalidateQueries({ queryKey: ["services"] });
            showSuccess(
                svc.isActive ? "Service Deactivated" : "Service Activated",
                `"${svc.name}" is now ${svc.isActive ? "inactive" : "active"}.`,
            );
        },
        onError: (err) => {
            showError(
                "Status Update Failed",
                err instanceof ApiError
                    ? err.message
                    : "Could not update service status.",
            );
        },
    });

    const addCategoryMutation = useMutation({
        mutationFn: () =>
            apiRequest("/categories", {
                method: "POST",
                body: JSON.stringify({
                    name: catName.trim(),
                    sortOrder: categories.length + 1,
                }),
            }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["categories"] });
            const createdName = catName.trim();
            setCategoryModalOpen(false);
            setCatName("");
            showSuccess(
                "Category Added",
                `Category "${createdName}" created.`,
            );
        },
        onError: (err) => {
            showError(
                "Category Not Added",
                err instanceof ApiError
                    ? err.message
                    : "Could not add category.",
            );
        },
    });

    const handleServiceSubmit = (e: FormEvent) => {
        e.preventDefault();
        saveServiceMutation.mutate();
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-salon-beige/65 bg-white p-4 shadow-xs sm:p-5">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-salon-teal">
                        {isOwner ? "Service Catalog" : "Treatment Menu"}
                    </p>
                    <h1 className="font-serif text-2xl font-semibold text-salon-charcoal">
                        {t.nav.services}
                    </h1>
                    <p className="text-sm text-salon-charcoal/70">
                        Menu of salon services, prices, and durations
                    </p>
                </div>

                {isOwner && (
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setCategoryModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-salon-beige bg-white px-4 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream sm:text-sm"
                        >
                            <FolderPlus className="h-4 w-4 text-salon-teal" aria-hidden="true" />
                            <span>+ Category</span>
                        </button>
                        <button
                            type="button"
                            onClick={openCreateService}
                            className="inline-flex items-center gap-1.5 rounded-full bg-salon-teal px-5 py-2 text-xs font-semibold text-white hover:bg-salon-teal-dark sm:text-sm"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>+ Add Service</span>
                        </button>
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        aria-pressed={activeCategoryId === "all"}
                        onClick={() => setActiveCategoryId("all")}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            activeCategoryId === "all"
                                ? "border-salon-teal bg-salon-teal text-white"
                                : "border-salon-beige bg-white text-salon-charcoal hover:bg-salon-mint/50"
                        }`}
                    >
                        All
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            aria-pressed={activeCategoryId === cat.id}
                            onClick={() => setActiveCategoryId(cat.id)}
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                activeCategoryId === cat.id
                                    ? "border-salon-teal bg-salon-teal text-white"
                                    : "border-salon-beige bg-white text-salon-charcoal hover:bg-salon-mint/50"
                            }`}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>

                {isOwner && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-salon-charcoal">
                        <input
                            type="checkbox"
                            checked={showInactive}
                            onChange={(e) => setShowInactive(e.target.checked)}
                            className="h-4 w-4 accent-salon-teal"
                        />
                        <span>Show inactive services</span>
                    </label>
                )}
            </div>

            {isLoading ? (
                <p className="rounded-2xl border border-salon-beige/65 bg-white p-6 text-sm text-salon-charcoal/60">
                    Loading services...
                </p>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredServices.map((svc) => (
                        <div
                            key={svc.id}
                            className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs ${
                                svc.isActive
                                    ? "border-salon-beige/65"
                                    : "border-salon-beige/45 opacity-65"
                            }`}
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="rounded-full bg-salon-cream px-2.5 py-0.5 text-xs font-semibold text-salon-charcoal">
                                        {svc.categoryName}
                                    </span>
                                    {!svc.isActive && (
                                        <span className="rounded-full border border-salon-error-border bg-salon-error-bg px-2 py-0.5 text-[11px] font-semibold text-salon-error">
                                            Inactive
                                        </span>
                                    )}
                                </div>
                                <h2 className="mt-2 font-serif text-lg font-semibold text-salon-charcoal">
                                    {svc.name}
                                </h2>
                                <p className="mt-1 text-sm font-semibold text-salon-teal">
                                    {formatMoney(svc.price)} ·{" "}
                                    <span className="font-normal text-salon-charcoal/70">
                                        {formatDuration(svc.durationMinutes)}
                                    </span>
                                </p>
                            </div>

                            {isOwner && (
                                <div className="mt-4 flex gap-2 border-t border-salon-beige/40 pt-3">
                                    <button
                                        type="button"
                                        onClick={() => openEditService(svc)}
                                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-salon-beige/70 bg-white px-3 py-2 text-xs font-semibold text-salon-charcoal hover:bg-salon-cream"
                                    >
                                        <Edit3
                                            className="h-3.5 w-3.5 text-salon-teal"
                                            aria-hidden="true"
                                        />
                                        <span>{t.actions.edit}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleMutation.mutate(svc)}
                                        className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                                            svc.isActive
                                                ? "border-salon-error-border bg-salon-error-bg text-salon-error"
                                                : "border-salon-teal/35 bg-salon-mint text-salon-teal"
                                        }`}
                                    >
                                        <Power
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {svc.isActive
                                                ? t.actions.deactivate
                                                : t.actions.reactivate}
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <ModalDialog
                open={serviceModal !== null}
                onClose={() => setServiceModal(null)}
                title={
                    serviceModal?.mode === "edit" ? "Edit Service" : "Add Service"
                }
            >
                <form onSubmit={handleServiceSubmit} className="space-y-3.5">
<<<<<<< HEAD
=======
                    {svcError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-salon-error-border bg-salon-error-bg px-3.5 py-2 text-sm text-salon-error"
                        >
                            {svcError}
                        </div>
                    )}

>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    <div>
                        <label
                            htmlFor="svc-category"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Category *
                        </label>
                        <select
                            id="svc-category"
                            required
                            value={svcCategoryId}
                            onChange={(e) =>
                                setSvcCategoryId(Number(e.target.value))
                            }
                            className="mt-1 w-full rounded-xl border border-salon-beige bg-white px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        >
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="svc-name"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Service Name *
                        </label>
                        <input
                            id="svc-name"
                            type="text"
                            required
                            value={svcName}
                            onChange={(e) => setSvcName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="svc-price"
                                className="block text-sm font-semibold text-salon-charcoal"
                            >
                                Price (₱) *
                            </label>
                            <input
                                id="svc-price"
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step="0.01"
                                required
                                value={svcPrice}
                                onChange={(e) => setSvcPrice(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="svc-duration"
                                className="block text-sm font-semibold text-salon-charcoal"
                            >
                                Duration (minutes) *
                            </label>
                            <input
                                id="svc-duration"
                                type="number"
                                inputMode="numeric"
                                min="5"
                                max="600"
                                step="5"
                                required
                                value={svcDuration}
                                onChange={(e) => setSvcDuration(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-salon-beige/45 pt-3">
                        <button
                            type="button"
                            onClick={() => setServiceModal(null)}
                            className="rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={saveServiceMutation.isPending}
                            className="rounded-full bg-salon-teal px-5 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                        >
                            {saveServiceMutation.isPending
                                ? "Saving..."
                                : t.actions.save}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            <ModalDialog
                open={categoryModalOpen}
                onClose={() => setCategoryModalOpen(false)}
                title="Add Category"
                maxWidthClass="max-w-sm"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        addCategoryMutation.mutate();
                    }}
                    className="space-y-3"
                >
<<<<<<< HEAD
=======
                    {catError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-salon-error-border bg-salon-error-bg px-3 py-2 text-sm text-salon-error"
                        >
                            {catError}
                        </div>
                    )}
>>>>>>> 1c4094e04219f7cd6338adbbf98141441c9ed39b
                    <div>
                        <label
                            htmlFor="cat-name"
                            className="block text-sm font-semibold text-salon-charcoal"
                        >
                            Category Name *
                        </label>
                        <input
                            id="cat-name"
                            type="text"
                            required
                            placeholder="e.g., Lashes & Brows"
                            value={catName}
                            onChange={(e) => setCatName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-salon-beige px-3 py-2 text-salon-charcoal focus:border-salon-teal"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setCategoryModalOpen(false)}
                            className="rounded-full border border-salon-beige bg-white px-4 py-2 text-sm font-semibold text-salon-charcoal"
                        >
                            {t.actions.cancel}
                        </button>
                        <button
                            type="submit"
                            disabled={addCategoryMutation.isPending}
                            className="rounded-full bg-salon-teal px-4 py-2 text-sm font-semibold text-white hover:bg-salon-teal-dark"
                        >
                            {addCategoryMutation.isPending ? "Saving..." : t.actions.save}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
