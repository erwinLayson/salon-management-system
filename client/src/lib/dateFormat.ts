const PAD = (n: number): string => String(n).padStart(2, "0");

export const DAY_LABELS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
] as const;

export const DAY_SHORT_LABELS = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
] as const;

export function todayDateStr(): string {
    const now = new Date();
    return `${now.getFullYear()}-${PAD(now.getMonth() + 1)}-${PAD(now.getDate())}`;
}

export function currentRoundedTimeStr(): string {
    const now = new Date();
    const totalMinutes = now.getHours() * 60 + now.getMinutes();
    const rounded = Math.ceil(totalMinutes / 15) * 15;
    const clamped = Math.min(Math.max(rounded, 8 * 60), 20 * 60);
    const hh = Math.floor(clamped / 60);
    const mm = clamped % 60;
    return `${PAD(hh)}:${PAD(mm)}`;
}

/**
 * Adds whole days to a plain YYYY-MM-DD calendar date without UTC shift.
 */
export function shiftDateStr(dateStr: string, deltaDays: number): string {
    const [y = 1970, m = 1, d = 1] = dateStr.split("-").map(Number);
    const local = new Date(y, m - 1, d + deltaDays);
    return `${local.getFullYear()}-${PAD(local.getMonth() + 1)}-${PAD(local.getDate())}`;
}

export function getWeekDates(anchorDateStr: string): string[] {
    const [y = 1970, m = 1, d = 1] = anchorDateStr.split("-").map(Number);
    const anchor = new Date(y, m - 1, d);
    const dow = anchor.getDay();
    const diffToMonday = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(y, m - 1, d + diffToMonday);
    const mondayStr = `${monday.getFullYear()}-${PAD(monday.getMonth() + 1)}-${PAD(monday.getDate())}`;
    return Array.from({ length: 7 }, (_, i) => shiftDateStr(mondayStr, i));
}

export function formatReadableDate(dateStr: string): string {
    const [y = 1970, m = 1, d = 1] = dateStr.split("-").map(Number);
    const local = new Date(y, m - 1, d);
    return local.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export function formatShortDayHeader(dateStr: string): {
    dayName: string;
    dayNum: number;
} {
    const [y = 1970, m = 1, d = 1] = dateStr.split("-").map(Number);
    const local = new Date(y, m - 1, d);
    return {
        dayName: DAY_SHORT_LABELS[local.getDay()] ?? "",
        dayNum: d,
    };
}

export function formatTimeLabel(dateTimeOrTime: string): string {
    const timePart = dateTimeOrTime.includes(" ")
        ? dateTimeOrTime.slice(11, 16)
        : dateTimeOrTime.includes("T")
          ? dateTimeOrTime.slice(11, 16)
          : dateTimeOrTime.slice(0, 5);
    const [hStr = "00", mStr = "00"] = timePart.split(":");
    const hour24 = Number(hStr);
    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${hour12}:${mStr} ${period}`;
}

export function formatDateTimeLabel(mysqlDateTime: string): string {
    const datePart = mysqlDateTime.slice(0, 10);
    return `${formatReadableDate(datePart)} • ${formatTimeLabel(mysqlDateTime)}`;
}

export function formatMoney(amount: number): string {
    return `₱${amount.toLocaleString("en-PH", {
        minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}

export function formatDuration(minutes: number): string {
    if (minutes < 60) {
        return `${minutes} min`;
    }
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}
