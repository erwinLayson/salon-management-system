const PAD = (n: number): string => String(n).padStart(2, "0");

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^\d{2}:\d{2}(:\d{2})?$/;
export const DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/;

/**
 * Parses "YYYY-MM-DD HH:mm[:ss]" or "YYYY-MM-DDTHH:mm[:ss]" into normalized MySQL DATETIME.
 */
export function normalizeDateTime(input: string): string {
    const trimmed = input.trim().replace("T", " ");
    const [datePart, rawTime = "00:00:00"] = trimmed.split(" ");
    const [hh = "00", mm = "00", ss = "00"] = rawTime.split(":");
    return `${datePart} ${hh.padStart(2, "0")}:${mm.padStart(2, "0")}:${ss.padStart(2, "0")}`;
}

export function normalizeTime(input: string): string {
    const [hh = "00", mm = "00", ss = "00"] = input.trim().split(":");
    return `${hh.padStart(2, "0")}:${mm.padStart(2, "0")}:${ss.padStart(2, "0")}`;
}

/**
 * Formats a local Date instance as "YYYY-MM-DD HH:mm:ss" without UTC drift.
 */
export function formatLocalDateTime(date: Date): string {
    return `${date.getFullYear()}-${PAD(date.getMonth() + 1)}-${PAD(date.getDate())} ${PAD(date.getHours())}:${PAD(date.getMinutes())}:${PAD(date.getSeconds())}`;
}

export function formatLocalDate(date: Date): string {
    return `${date.getFullYear()}-${PAD(date.getMonth() + 1)}-${PAD(date.getDate())}`;
}

/**
 * Parses a "YYYY-MM-DD HH:mm:ss" string into a local Date instance.
 */
export function parseLocalDateTime(mysqlDateTime: string): Date {
    const normalized = normalizeDateTime(mysqlDateTime);
    const [datePart = "1970-01-01", timePart = "00:00:00"] = normalized.split(" ");
    const [year = 1970, month = 1, day = 1] = datePart.split("-").map(Number);
    const [hour = 0, minute = 0, second = 0] = timePart.split(":").map(Number);
    return new Date(year, month - 1, day, hour, minute, second, 0);
}

export function addMinutesToDateTime(mysqlDateTime: string, minutes: number): string {
    const dt = parseLocalDateTime(mysqlDateTime);
    dt.setMinutes(dt.getMinutes() + minutes);
    return formatLocalDateTime(dt);
}

export function getDayOfWeek(mysqlDateOrDateTime: string): number {
    const datePart = mysqlDateOrDateTime.trim().slice(0, 10);
    const [year = 1970, month = 1, day = 1] = datePart.split("-").map(Number);
    return new Date(year, month - 1, day).getDay();
}

export function extractTimePart(mysqlDateTime: string): string {
    return normalizeDateTime(mysqlDateTime).slice(11, 19);
}

export function formatTime12h(mysqlDateTime: string): string {
    const dt = parseLocalDateTime(mysqlDateTime);
    const hours = dt.getHours();
    const minutes = PAD(dt.getMinutes());
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour12}:${minutes} ${period}`;
}

/**
 * Computes Monday..Sunday (or Sunday..Saturday) week bounds around a YYYY-MM-DD anchor.
 * Uses Monday as start of salon week cleanly.
 */
export function getWeekDateRange(dateStr: string): { startDate: string; endDate: string } {
    const [year = 1970, month = 1, day = 1] = dateStr.split("-").map(Number);
    const anchor = new Date(year, month - 1, day);
    const dayOfWeek = anchor.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() + diffToMonday);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return {
        startDate: formatLocalDate(monday),
        endDate: formatLocalDate(sunday),
    };
}
