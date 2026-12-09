import galleryAtmosphereImg from "../../../assets/salon/gallery-atmosphere.jpg";
import heroSalonImg from "../../../assets/salon/hero-salon.jpg";
import serviceHairImg from "../../../assets/salon/service-hair.jpg";
import serviceNailsImg from "../../../assets/salon/service-nails.jpg";
import serviceSkinImg from "../../../assets/salon/service-skin.jpg";
import stylistPortraitImg from "../../../assets/salon/stylist-portrait.jpg";
import { DAY_SHORT_LABELS, formatTimeLabel } from "../../../lib/dateFormat.ts";
import type { PublicCatalogResponse } from "../PublicServicesPage.tsx";

export const SALON_IMAGES = {
    heroSalon: heroSalonImg,
    serviceHair: serviceHairImg,
    serviceNails: serviceNailsImg,
    serviceSkin: serviceSkinImg,
    stylistPortrait: stylistPortraitImg,
    galleryAtmosphere: galleryAtmosphereImg,
} as const;

export function getServiceImage(categoryName: string, serviceName: string): {
    src: string;
    alt: string;
} {
    const text = `${categoryName} ${serviceName}`.toLowerCase();
    if (text.includes("nail") || text.includes("manicure") || text.includes("pedicure")) {
        return {
            src: SALON_IMAGES.serviceNails,
            alt: `${serviceName} manicure care at the salon`,
        };
    }
    if (
        text.includes("skin") ||
        text.includes("facial") ||
        text.includes("brow") ||
        text.includes("lash") ||
        text.includes("spa")
    ) {
        return {
            src: SALON_IMAGES.serviceSkin,
            alt: `${serviceName} facial and skin treatment ritual`,
        };
    }
    if (
        text.includes("hair") ||
        text.includes("cut") ||
        text.includes("color") ||
        text.includes("blowdry") ||
        text.includes("style")
    ) {
        return {
            src: SALON_IMAGES.serviceHair,
            alt: `${serviceName} hair styling treatment`,
        };
    }
    return {
        src: SALON_IMAGES.galleryAtmosphere,
        alt: `${serviceName} treatment inside the salon studio`,
    };
}

export function getOperatingHoursSummary(
    stylists: PublicCatalogResponse["stylists"] | undefined,
): string[] {
    if (!stylists || stylists.length === 0) {
        return [];
    }

    const byDay = new Map<number, { minStart: string; maxEnd: string }>();
    for (const stylist of stylists) {
        for (const s of stylist.schedules) {
            if (!s.isWorking) continue;
            const current = byDay.get(s.dayOfWeek);
            if (!current) {
                byDay.set(s.dayOfWeek, {
                    minStart: s.startTime,
                    maxEnd: s.endTime,
                });
            } else {
                byDay.set(s.dayOfWeek, {
                    minStart:
                        s.startTime < current.minStart
                            ? s.startTime
                            : current.minStart,
                    maxEnd:
                        s.endTime > current.maxEnd ? s.endTime : current.maxEnd,
                });
            }
        }
    }

    if (byDay.size === 0) {
        return [];
    }

    const orderedDays = [1, 2, 3, 4, 5, 6, 0];
    return orderedDays
        .filter((d) => byDay.has(d))
        .map((d) => {
            const range = byDay.get(d)!;
            return `${DAY_SHORT_LABELS[d]}: ${formatTimeLabel(range.minStart)} – ${formatTimeLabel(range.maxEnd)}`;
        });
}
