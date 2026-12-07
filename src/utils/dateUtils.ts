/**
 * Timezone-safe date utility helpers for the Todo application.
 * Uses local calendar year/month/day rather than UTC toISOString() to avoid
 * timezone rollover bugs near midnight.
 */

let counter = 0;
export const makeId = (): string =>
    `${Date.now()}-${Math.floor(Math.random() * 1000000)}-${counter++}`;

export const getLocalDateString = (d: Date = new Date()): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

export const addDays = (days: number, baseDate: Date = new Date()): Date => {
    const result = new Date(baseDate);
    result.setDate(result.getDate() + days);
    return result;
};

// Parses "YYYY-MM-DD" as LOCAL midnight (new Date("YYYY-MM-DD") parses as UTC).
export const parseLocalDateString = (s: string): Date => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
};

// Month-add that clamps to the last day (Jan 31 + 1 month -> Feb 28, not Mar 3).
export const addMonthsClamped = (months: number, baseDate: Date = new Date()): Date => {
    const result = new Date(baseDate);
    const originalDay = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() + months);
    const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(originalDay, lastDay));
    return result;
};

export const getDay1DateString = (): string => getLocalDateString(new Date());
export const getDay2DateString = (): string => getLocalDateString(addDays(1));
export const getDay3DateString = (): string => getLocalDateString(addDays(2));

export interface DayBadgeInfo {
    label: string;
    color: string;
    bg: string;
    type: "past" | "day1" | "day2" | "day3" | "future" | "unscheduled";
}

export const getDayBadge = (dueDateStr?: string | null): DayBadgeInfo | null => {
    if (!dueDateStr) return null;

    const today = getDay1DateString();
    const tomorrow = getDay2DateString();
    const day3 = getDay3DateString();

    if (dueDateStr < today) {
        // Never say "Overdue" - say "Still open"
        return { label: "Still open", color: "#d97706", bg: "#fef3c7", type: "past" };
    }
    if (dueDateStr === today) {
        return { label: "Day 1 (Today)", color: "#2563eb", bg: "#dbeafe", type: "day1" };
    }
    if (dueDateStr === tomorrow) {
        return { label: "Day 2", color: "#4f46e5", bg: "#e0e7ff", type: "day2" };
    }
    if (dueDateStr === day3) {
        return { label: "Day 3", color: "#9333ea", bg: "#f3e8ff", type: "day3" };
    }
    return { label: dueDateStr, color: "#8b5cf6", bg: "#f3e8ff", type: "future" };
};

export const formatRelativeTime = (timestamp?: number | string | Date | null): string => {
    if (!timestamp) return 'Just now';
    const timeMs = typeof timestamp === 'number'
        ? timestamp
        : typeof timestamp === 'string'
        ? new Date(timestamp).getTime()
        : timestamp.getTime();
    if (isNaN(timeMs)) return 'Just now';

    const diffMs = Math.max(0, Date.now() - timeMs);
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay}d ago`;
    return `${Math.floor(diffDay / 30)}mo ago`;
};
