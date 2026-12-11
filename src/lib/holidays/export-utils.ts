import { formatDayOfWeek, formatIsoDateParts, parseIsoDate } from "./date-utils";
import {
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  type HolidayOccurrence,
} from "./types";

function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export function buildHolidaysCsv(occurrences: HolidayOccurrence[]): string {
  const headers = [
    "Holiday Name",
    "Date",
    "Day of Week",
    "Category",
    "Policy Type",
    "Applicable Region / State",
    "Official Company Holiday",
    "Half Day",
    "Recurring Annually",
    "Description",
  ];

  const rows = occurrences.map(({ holiday, occurrenceDate }) => [
    holiday.name,
    occurrenceDate,
    formatDayOfWeek(occurrenceDate),
    HOLIDAY_CATEGORY_META[holiday.category].fullLabel,
    HOLIDAY_POLICY_META[holiday.holiday_type].label,
    holiday.region ?? "All India",
    holiday.is_official ? "Yes" : "No",
    holiday.is_half_day ? "Yes" : "No",
    holiday.is_recurring ? "Yes" : "No",
    holiday.description ?? "",
  ]);

  return [
    headers.map(escapeCsvField).join(","),
    ...rows.map((row) => row.map(escapeCsvField).join(",")),
  ].join("\r\n");
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\r\n", "\\n")
    .replaceAll("\n", "\\n");
}

function formatIcsDateCompact(isoDate: string): string {
  return isoDate.replaceAll("-", "");
}

function nextDayIso(isoDate: string): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return isoDate;
  const nextUtc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  return formatIsoDateParts(
    nextUtc.getUTCFullYear(),
    nextUtc.getUTCMonth() + 1,
    nextUtc.getUTCDate(),
  );
}

export function buildHolidaysIcs(
  occurrences: HolidayOccurrence[],
  organizationName: string,
  year: number,
): string {
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Social House Learning//SHL HRM Holiday Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${organizationName} Holidays (${year})`)}`,
  ];

  for (const { holiday, occurrenceDate } of occurrences) {
    const dtStart = formatIcsDateCompact(occurrenceDate);
    const dtEnd = formatIcsDateCompact(nextDayIso(occurrenceDate));
    const categoryLabel = HOLIDAY_CATEGORY_META[holiday.category].fullLabel;
    const policyLabel = HOLIDAY_POLICY_META[holiday.holiday_type].label;
    const detailParts = [
      holiday.description ?? "",
      `Category: ${categoryLabel}`,
      `Policy: ${policyLabel}`,
      `Region: ${holiday.region ?? "All India"}`,
      holiday.is_half_day ? "Half-Day Schedule" : "",
    ].filter(Boolean);

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${holiday.id}-${dtStart}@shl-hrm.local`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(holiday.name)}`);
    lines.push(`CATEGORIES:${escapeIcsText(categoryLabel)}`);
    lines.push(`LOCATION:${escapeIcsText(holiday.region ?? "All India")}`);
    if (detailParts.length) {
      lines.push(`DESCRIPTION:${escapeIcsText(detailParts.join(" | "))}`);
    }
    if (holiday.is_recurring) {
      lines.push("RRULE:FREQ=YEARLY");
    }
    lines.push("TRANSP:TRANSPARENT");
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
