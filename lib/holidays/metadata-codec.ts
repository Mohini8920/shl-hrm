import {
  isHolidayCategory,
  isHolidayPolicyType,
  type HolidayCategory,
  type HolidayPolicyType,
} from "./types";

const META_PREFIX = "\n[shl-holiday-meta:";
const META_REGEX = /\n?\[shl-holiday-meta:(\{[^\n]+\})\]\s*$/;

export interface EncodedHolidayMetadata {
  category: HolidayCategory;
  holiday_type: HolidayPolicyType;
  region: string | null;
  is_recurring: boolean;
  is_half_day: boolean;
  is_official: boolean;
}

export function encodeDescriptionWithMeta(
  cleanDescription: string | null,
  meta: EncodedHolidayMetadata,
): string {
  const base = stripMetaFromDescription(cleanDescription ?? "").trim();
  const compact = JSON.stringify({
    c: meta.category,
    t: meta.holiday_type,
    r: meta.region || undefined,
    rec: meta.is_recurring ? 1 : 0,
    hd: meta.is_half_day ? 1 : 0,
    off: meta.is_official ? 1 : 0,
  });
  return base
    ? `${base}${META_PREFIX}${compact}]`
    : `[shl-holiday-meta:${compact}]`;
}

export function stripMetaFromDescription(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.replace(META_REGEX, "").trim();
}

export function parseDescriptionAndMeta(raw: string | null | undefined): {
  description: string | null;
  meta: Partial<EncodedHolidayMetadata> | null;
} {
  if (!raw) {
    return { description: null, meta: null };
  }

  const match = META_REGEX.exec(raw);
  if (!match) {
    const trimmed = raw.trim();
    return { description: trimmed || null, meta: null };
  }

  const clean = raw.slice(0, match.index).trim() || null;

  try {
    const parsed = JSON.parse(match[1]) as Record<string, unknown>;
    const meta: Partial<EncodedHolidayMetadata> = {};
    if (isHolidayCategory(parsed.c)) {
      meta.category = parsed.c;
    }
    if (isHolidayPolicyType(parsed.t)) {
      meta.holiday_type = parsed.t;
    }
    if (typeof parsed.r === "string" && parsed.r.trim()) {
      meta.region = parsed.r.trim();
    }
    if (parsed.rec === 1 || parsed.rec === true) {
      meta.is_recurring = true;
    } else if (parsed.rec === 0 || parsed.rec === false) {
      meta.is_recurring = false;
    }
    if (parsed.hd === 1 || parsed.hd === true) {
      meta.is_half_day = true;
    } else if (parsed.hd === 0 || parsed.hd === false) {
      meta.is_half_day = false;
    }
    if (parsed.off === 1 || parsed.off === true) {
      meta.is_official = true;
    } else if (parsed.off === 0 || parsed.off === false) {
      meta.is_official = false;
    }
    return { description: clean, meta };
  } catch {
    return { description: clean, meta: null };
  }
}
