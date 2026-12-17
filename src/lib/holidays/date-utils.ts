import type {
  CalendarCell,
  HolidayOccurrence,
  HolidayRecord,
  LongWeekendItem,
  UpcomingHolidayItem,
} from "./types";

export interface CalendarDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

const MS_PER_DAY = 86_400_000;

export const WEEKDAY_SHORT_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function formatIsoDateParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(isoDate: string): CalendarDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.slice(0, 10));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

function toUtcDayTimestamp(parts: CalendarDateParts): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

/**
 * Returns today's YYYY-MM-DD calendar date in the given IANA timezone,
 * avoiding local/UTC midnight off-by-one errors.
 */
export function getTodayIsoInTimezone(timezone: string): string {
  const safeZone = timezone || "Asia/Kolkata";
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: safeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
  } catch {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
  }

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  if (!from || !to) return 0;
  return Math.round((toUtcDayTimestamp(to) - toUtcDayTimestamp(from)) / MS_PER_DAY);
}

export function getMonthTitle(year: number, month: number): string {
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getMonthName(month: number): string {
  const date = new Date(Date.UTC(2024, month - 1, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "UTC",
  }).format(date);
}

export function formatReadableDate(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return isoDate;
  const date = new Date(toUtcDayTimestamp(parts));
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatShortDate(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return isoDate;
  const date = new Date(toUtcDayTimestamp(parts));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDayOfWeek(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return "";
  const date = new Date(toUtcDayTimestamp(parts));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "UTC",
  }).format(date);
}

export function formatShortDayOfWeek(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return "";
  const date = new Date(toUtcDayTimestamp(parts));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatDaysRemainingLabel(daysRemaining: number): string {
  if (daysRemaining <= 0) return "Today";
  if (daysRemaining === 1) return "Tomorrow";
  return `In ${daysRemaining} days`;
}

export function formatUpcomingCountdown(
  holidayName: string,
  daysRemaining: number,
): string {
  if (daysRemaining <= 0) return `${holidayName} is today`;
  if (daysRemaining === 1) return `${holidayName} tomorrow`;
  return `${holidayName} in ${daysRemaining} days`;
}

export function getShortMonthName(month: number): string {
  const date = new Date(Date.UTC(2024, month - 1, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Generates an aligned Sunday-to-Saturday calendar grid (35 or 42 cells)
 * for the specified year and 1-based month.
 */
export function buildMonthGrid(
  year: number,
  month: number,
  todayIso: string,
): CalendarCell[] {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInCurrent = getDaysInMonth(year, month);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const daysInPrev = getDaysInMonth(prevYear, prevMonth);

  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;

  const totalSlots = firstWeekday + daysInCurrent > 35 ? 42 : 35;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalSlots; i++) {
    let cellYear: number;
    let cellMonth: number;
    let cellDay: number;
    let isCurrentMonth = false;

    if (i < firstWeekday) {
      cellYear = prevYear;
      cellMonth = prevMonth;
      cellDay = daysInPrev - firstWeekday + i + 1;
    } else if (i < firstWeekday + daysInCurrent) {
      cellYear = year;
      cellMonth = month;
      cellDay = i - firstWeekday + 1;
      isCurrentMonth = true;
    } else {
      cellYear = nextYear;
      cellMonth = nextMonth;
      cellDay = i - (firstWeekday + daysInCurrent) + 1;
    }

    const isoDate = formatIsoDateParts(cellYear, cellMonth, cellDay);
    const weekday = i % 7;
    const temporalStatus: CalendarCell["temporalStatus"] =
      isoDate < todayIso ? "past" : isoDate === todayIso ? "today" : "upcoming";

    cells.push({
      isoDate,
      year: cellYear,
      month: cellMonth,
      day: cellDay,
      isCurrentMonth,
      isToday: isoDate === todayIso,
      isWeekend: weekday === 0 || weekday === 6,
      temporalStatus,
    });
  }

  return cells;
}

/**
 * Projects a stored holiday record onto a target calendar year without
 * requiring duplicate database rows for recurring annual holidays.
 */
export function projectHolidayToYear(
  holiday: HolidayRecord,
  targetYear: number,
): HolidayOccurrence | null {
  const origin = parseIsoDate(holiday.holiday_date);
  if (!origin) return null;

  if (!holiday.is_recurring) {
    if (origin.year !== targetYear) return null;
    return {
      holiday,
      occurrenceDate: formatIsoDateParts(origin.year, origin.month, origin.day),
      isProjectedRecurrence: false,
      adjustedForNonLeapYear: false,
    };
  }

  // Annual recurring holidays repeat from their origin year onward
  if (targetYear < origin.year) return null;

  const adjustedForNonLeapYear =
    origin.month === 2 && origin.day === 29 && !isLeapYear(targetYear);
  const projectedDay = adjustedForNonLeapYear ? 28 : origin.day;

  return {
    holiday,
    occurrenceDate: formatIsoDateParts(targetYear, origin.month, projectedDay),
    isProjectedRecurrence: targetYear > origin.year,
    adjustedForNonLeapYear,
  };
}

/**
 * Returns all holiday occurrences for a specific year, sorted chronologically.
 */
export function getHolidayOccurrencesForYear(
  holidays: HolidayRecord[],
  targetYear: number,
): HolidayOccurrence[] {
  const occurrences: HolidayOccurrence[] = [];

  for (const holiday of holidays) {
    const projected = projectHolidayToYear(holiday, targetYear);
    if (projected) {
      occurrences.push(projected);
    }
  }

  return occurrences.sort((a, b) => {
    const dateCompare = a.occurrenceDate.localeCompare(b.occurrenceDate);
    if (dateCompare !== 0) return dateCompare;
    return a.holiday.name.localeCompare(b.holiday.name);
  });
}

/**
 * Computes the next upcoming occurrence (today or later) for every holiday,
 * automatically rolling recurring annual holidays into the next year if their
 * occurrence in the current year has already passed.
 */
export function getUpcomingHolidays(
  holidays: HolidayRecord[],
  todayIso: string,
  limit?: number,
): UpcomingHolidayItem[] {
  const today = parseIsoDate(todayIso);
  if (!today) return [];

  const upcoming: UpcomingHolidayItem[] = [];

  for (const holiday of holidays) {
    const origin = parseIsoDate(holiday.holiday_date);
    if (!origin) continue;

    if (!holiday.is_recurring) {
      const normalized = formatIsoDateParts(origin.year, origin.month, origin.day);
      if (normalized >= todayIso) {
        upcoming.push({
          holiday,
          occurrenceDate: normalized,
          isProjectedRecurrence: false,
          adjustedForNonLeapYear: false,
          daysRemaining: diffDaysIso(todayIso, normalized),
        });
      }
      continue;
    }

    let candidateYear = Math.max(origin.year, today.year);
    let projected = projectHolidayToYear(holiday, candidateYear);

    if (projected && projected.occurrenceDate < todayIso) {
      candidateYear += 1;
      projected = projectHolidayToYear(holiday, candidateYear);
    }

    if (projected && projected.occurrenceDate >= todayIso) {
      upcoming.push({
        ...projected,
        daysRemaining: diffDaysIso(todayIso, projected.occurrenceDate),
      });
    }
  }

  upcoming.sort((a, b) => {
    if (a.daysRemaining !== b.daysRemaining) {
      return a.daysRemaining - b.daysRemaining;
    }
    return a.holiday.name.localeCompare(b.holiday.name);
  });

  return typeof limit === "number" ? upcoming.slice(0, limit) : upcoming;
}

/**
 * Collects selectable years spanning past/current/upcoming verified years
 * plus any year present in stored holiday records.
 */
export function getAvailableYears(
  holidays: HolidayRecord[],
  currentYear: number,
): number[] {
  const years = new Set<number>([
    currentYear - 1,
    currentYear,
    currentYear + 1,
    currentYear + 2,
    2026,
    2027,
    2028,
  ]);

  for (const holiday of holidays) {
    const parsed = parseIsoDate(holiday.holiday_date);
    if (parsed) {
      years.add(parsed.year);
    }
  }

  return Array.from(years).sort((a, b) => a - b);
}

export function formatShortDateNoYear(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return isoDate;
  const date = new Date(toUtcDayTimestamp(parts));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Identifies genuine upcoming 3+ day long weekends within the selected year
 * by finding consecutive runs of weekend days (Sat/Sun) joined with real holiday dates.
 */
export function getUpcomingLongWeekends(
  yearOccurrences: HolidayOccurrence[],
  year: number,
  todayIso: string,
): LongWeekendItem[] {
  const holidayMap = new Map<string, HolidayOccurrence[]>();
  for (const occ of yearOccurrences) {
    const existing = holidayMap.get(occ.occurrenceDate);
    if (existing) {
      existing.push(occ);
    } else {
      holidayMap.set(occ.occurrenceDate, [occ]);
    }
  }

  // Walk from Dec 30 of previous year through Jan 2 of next year so year-edge
  // long weekends (like Fri Dec 25–27 or Mon Jan 1) are calculated cleanly.
  const startUtc = Date.UTC(year - 1, 11, 30);
  const endUtc = Date.UTC(year + 1, 0, 2);

  const results: LongWeekendItem[] = [];
  let runStartIso: string | null = null;
  let runEndIso: string | null = null;
  let runLength = 0;
  let runHasWeekend = false;
  let runHolidays: HolidayOccurrence[] = [];

  const flushRun = () => {
    if (
      runStartIso &&
      runEndIso &&
      runLength >= 3 &&
      runHasWeekend &&
      runHolidays.length > 0 &&
      runEndIso >= todayIso
    ) {
      // Ensure at least one holiday in this long weekend belongs to `year`
      const belongsToYear = runHolidays.some((h) =>
        h.occurrenceDate.startsWith(`${String(year).padStart(4, "0")}-`),
      );
      if (belongsToYear) {
        results.push({
          id: `${runStartIso}_${runEndIso}`,
          startDate: runStartIso,
          endDate: runEndIso,
          totalDays: runLength,
          daysUntilStart: Math.max(0, diffDaysIso(todayIso, runStartIso)),
          holidays: runHolidays,
        });
      }
    }
    runStartIso = null;
    runEndIso = null;
    runLength = 0;
    runHasWeekend = false;
    runHolidays = [];
  };

  for (let ts = startUtc; ts <= endUtc; ts += MS_PER_DAY) {
    const d = new Date(ts);
    const iso = formatIsoDateParts(
      d.getUTCFullYear(),
      d.getUTCMonth() + 1,
      d.getUTCDate(),
    );
    const dayOfWeek = d.getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const dayHolidays = holidayMap.get(iso) ?? [];

    if (isWeekend || dayHolidays.length > 0) {
      if (!runStartIso) {
        runStartIso = iso;
      }
      runEndIso = iso;
      runLength += 1;
      if (isWeekend) runHasWeekend = true;
      if (dayHolidays.length > 0) {
        runHolidays.push(...dayHolidays);
      }
    } else {
      flushRun();
    }
  }
  flushRun();

  return results;
}
