import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getIndiaHolidaySeedEntries,
  INDIA_FIXED_ANNUAL_HOLIDAYS,
  INDIA_YEAR_WISE_FESTIVALS,
  isSupportedDatasetYear,
  SUPPORTED_DATASET_YEARS,
  type HolidaySeedEntry,
} from "./indian-holidays-dataset";
import {
  encodeDescriptionWithMeta,
  parseDescriptionAndMeta,
} from "./metadata-codec";
import {
  isHolidayCategory,
  isHolidayPolicyType,
  type HolidayCategory,
  type HolidayPolicyType,
  type HolidayRecord,
} from "./types";

export const FULL_HOLIDAY_COLUMNS =
  "id,organization_id,name,holiday_date,category,holiday_type,region,description,is_recurring,is_half_day,is_official,created_at,updated_at";
export const BASE_HOLIDAY_COLUMNS =
  "id,organization_id,name,holiday_date,description,created_at,updated_at";

export interface FetchHolidaysResult {
  ok: true;
  holidays: HolidayRecord[];
  timezone: string;
  extensionMigrationPending: boolean;
}

export interface FetchHolidaysError {
  ok: false;
  missingTables: boolean;
  message: string;
}

const FIXED_ANNUAL_SIGNATURES = new Map<string, HolidaySeedEntry>(
  INDIA_FIXED_ANNUAL_HOLIDAYS.map((entry) => [
    `${entry.holiday_date.slice(5)}::${entry.name.toLowerCase()}`,
    entry,
  ]),
);

export function isMissingHolidayColumnError(
  code?: string,
  message?: string,
): boolean {
  if (code === "42703" || code === "PGRST204") return true;
  if (!message) return false;
  return (
    (message.includes("category") ||
      message.includes("holiday_type") ||
      message.includes("region") ||
      message.includes("is_recurring") ||
      message.includes("is_half_day") ||
      message.includes("is_official")) &&
    (message.includes("column") || message.includes("schema cache"))
  );
}

function inferPolicyType(
  category: HolidayCategory,
  isOfficial: boolean,
  region: string | null,
): HolidayPolicyType {
  if (category === "national") return "national_gazetted";
  if (category === "company") return "company_declared";
  if (category === "optional") return "restricted_optional";
  if (region && region !== "All India" && !isOfficial) return "regional";
  return isOfficial ? "national_gazetted" : "restricted_optional";
}

export function normalizeHolidayRow(
  row: Record<string, unknown>,
): HolidayRecord {
  const rawDate =
    typeof row.holiday_date === "string" ? row.holiday_date.slice(0, 10) : "";
  const name = String(row.name ?? "").trim();
  const rawDescription =
    typeof row.description === "string" ? row.description : null;
  const { description: cleanDescription, meta } =
    parseDescriptionAndMeta(rawDescription);

  const fixedFallback =
    rawDate.length === 10
      ? FIXED_ANNUAL_SIGNATURES.get(`${rawDate.slice(5)}::${name.toLowerCase()}`)
      : undefined;

  const category: HolidayCategory = isHolidayCategory(row.category)
    ? row.category
    : (meta?.category ?? fixedFallback?.category ?? "company");

  const region =
    typeof row.region === "string" && row.region.trim()
      ? row.region.trim()
      : (meta?.region ?? fixedFallback?.region ?? "All India");

  const is_recurring =
    typeof row.is_recurring === "boolean"
      ? row.is_recurring
      : (meta?.is_recurring ?? fixedFallback?.is_recurring ?? false);

  const is_half_day =
    typeof row.is_half_day === "boolean"
      ? row.is_half_day
      : (meta?.is_half_day ?? false);

  const is_official =
    typeof row.is_official === "boolean"
      ? row.is_official
      : (meta?.is_official ?? fixedFallback?.is_official ?? true);

  const holiday_type: HolidayPolicyType = isHolidayPolicyType(row.holiday_type)
    ? row.holiday_type
    : (meta?.holiday_type ??
      fixedFallback?.holiday_type ??
      inferPolicyType(category, is_official, region));

  return {
    id: String(row.id ?? ""),
    organization_id: String(row.organization_id ?? ""),
    name,
    holiday_date: rawDate,
    category,
    holiday_type,
    description: cleanDescription,
    region,
    is_recurring,
    is_half_day,
    is_official,
    created_at: typeof row.created_at === "string" ? row.created_at : "",
    updated_at: typeof row.updated_at === "string" ? row.updated_at : "",
  };
}

function makeDedupeKey(isoDate: string, name: string): string {
  return `${isoDate.slice(0, 10)}::${name.trim().toLowerCase()}`;
}

/**
 * Removes legacy Punjab-specific V1 seed rows (if present) and normalizes
 * earlier V1 holiday names/descriptions to the clean Pan-India dataset.
 * Never touches user-created custom holidays.
 */
async function cleanupLegacyPunjabSeedRows(
  supabase: SupabaseClient,
  organizationId: string,
  holidays: HolidayRecord[],
): Promise<boolean> {
  const legacySeedNames = new Set([
    "guru gobind singh jayanti",
    "shaheedi diwas of guru arjan dev ji",
    "baisakhi (vaisakhi)",
    "eid al-fitr",
    "eid al-adha",
    "navratri (ghatasthapana)",
  ]);

  const toDeleteIds: string[] = [];

  for (const h of holidays) {
    const lowerName = h.name.trim().toLowerCase();
    const isLegacyPunjabDefault =
      legacySeedNames.has(lowerName) &&
      (h.region === "Punjab" ||
        h.region === "Punjab & North India" ||
        h.region === "Punjab & All India" ||
        h.region === "All India");

    const hasPunjabBrandRegion =
      (lowerName === "lohri" ||
        lowerName === "basant panchami" ||
        lowerName === "guru nanak jayanti") &&
      (h.region === "Punjab & North India" ||
        h.region === "Punjab & All India" ||
        h.region === "Punjab");

    if (isLegacyPunjabDefault || hasPunjabBrandRegion) {
      toDeleteIds.push(h.id);
    }
  }

  if (toDeleteIds.length === 0) return false;

  const { error } = await supabase
    .from("holidays")
    .delete()
    .eq("organization_id", organizationId)
    .in("id", toDeleteIds);

  if (error) {
    console.error("Could not clean legacy regional seed rows:", error.message);
    return false;
  }

  return true;
}

/**
 * Checks whether a supported year (2026, 2027, 2028) is missing its India-wide
 * festival dataset in Supabase.
 * Deliberately tolerates individual user deletions (if >= 14 of that year's
 * festivals already exist, the year is considered initialized).
 */
export function yearNeedsIndiaSeed(
  holidays: HolidayRecord[],
  year: number,
): boolean {
  if (!isSupportedDatasetYear(year)) return false;
  const expected = INDIA_YEAR_WISE_FESTIVALS[year] ?? [];
  if (expected.length === 0) return false;

  const existingKeys = new Set(
    holidays.map((h) => makeDedupeKey(h.holiday_date, h.name)),
  );
  let matchCount = 0;
  for (const entry of expected) {
    if (existingKeys.has(makeDedupeKey(entry.holiday_date, entry.name))) {
      matchCount += 1;
    }
  }

  // If fewer than 14 of the 24 year-specific India-wide festivals exist, initialize missing ones
  return matchCount < 14;
}

export function fixedNationalHolidaysNeedSeed(
  holidays: HolidayRecord[],
): boolean {
  const names = new Set(holidays.map((h) => h.name.trim().toLowerCase()));
  return (
    !names.has("republic day") ||
    !names.has("independence day") ||
    !names.has("gandhi jayanti")
  );
}

/**
 * Inserts a batch of HolidaySeedEntry items into Supabase idempotently,
 * deduplicating case-insensitively by (holiday_date, name).
 */
export async function insertHolidaySeedEntries(
  supabase: SupabaseClient,
  organizationId: string,
  existingHolidays: HolidayRecord[],
  entries: HolidaySeedEntry[],
  extensionMigrationPending: boolean,
): Promise<{ added: HolidayRecord[]; error?: string }> {
  const existingKeys = new Set(
    existingHolidays.map((h) => makeDedupeKey(h.holiday_date, h.name)),
  );

  const missingEntries = entries.filter(
    (entry) => !existingKeys.has(makeDedupeKey(entry.holiday_date, entry.name)),
  );

  if (missingEntries.length === 0) {
    return { added: [] };
  }

  if (!extensionMigrationPending) {
    const fullRows = missingEntries.map((entry) => ({
      organization_id: organizationId,
      name: entry.name,
      holiday_date: entry.holiday_date,
      category: entry.category,
      holiday_type: entry.holiday_type,
      region: entry.region,
      description: entry.description,
      is_recurring: entry.is_recurring,
      is_half_day: entry.is_half_day,
      is_official: entry.is_official,
    }));

    const fullInsert = await supabase
      .from("holidays")
      .insert(fullRows)
      .select(FULL_HOLIDAY_COLUMNS);

    if (!fullInsert.error && fullInsert.data) {
      return {
        added: fullInsert.data.map((row) =>
          normalizeHolidayRow(row as unknown as Record<string, unknown>),
        ),
      };
    }

    if (
      fullInsert.error &&
      !isMissingHolidayColumnError(
        fullInsert.error.code,
        fullInsert.error.message,
      )
    ) {
      console.error("Could not insert full holidays:", fullInsert.error.message);
      return { added: [], error: fullInsert.error.message };
    }
  }

  const baseRows = missingEntries.map((entry) => ({
    organization_id: organizationId,
    name: entry.name,
    holiday_date: entry.holiday_date,
    description: encodeDescriptionWithMeta(entry.description, {
      category: entry.category,
      holiday_type: entry.holiday_type,
      region: entry.region,
      is_recurring: entry.is_recurring,
      is_half_day: entry.is_half_day,
      is_official: entry.is_official,
    }),
  }));

  const baseInsert = await supabase
    .from("holidays")
    .insert(baseRows)
    .select(BASE_HOLIDAY_COLUMNS);

  if (baseInsert.error) {
    if (baseInsert.error.code === "23505") {
      const inserted: HolidayRecord[] = [];
      for (const row of baseRows) {
        const single = await supabase
          .from("holidays")
          .insert(row)
          .select(BASE_HOLIDAY_COLUMNS)
          .maybeSingle();
        if (!single.error && single.data) {
          inserted.push(
            normalizeHolidayRow(
              single.data as unknown as Record<string, unknown>,
            ),
          );
        }
      }
      return { added: inserted };
    }

    console.error("Could not insert base holidays:", baseInsert.error.message);
    return { added: [], error: baseInsert.error.message };
  }

  return {
    added: (baseInsert.data ?? []).map((row) =>
      normalizeHolidayRow(row as unknown as Record<string, unknown>),
    ),
  };
}

/**
 * Ensures the specified years (defaulting to 2026, 2027, 2028) have their
 * verified India-wide holiday dataset initialized in Supabase without duplicates.
 */
export async function ensureIndiaHolidaysSeeded(
  supabase: SupabaseClient,
  organizationId: string,
  currentHolidays: HolidayRecord[],
  extensionMigrationPending: boolean,
  yearsToEnsure: number[] = [...SUPPORTED_DATASET_YEARS],
): Promise<{ holidays: HolidayRecord[]; addedCount: number }> {
  let workingList = currentHolidays;

  // Clean up any leftover Punjab-specific rows from earlier V1 seeding
  const cleaned = await cleanupLegacyPunjabSeedRows(
    supabase,
    organizationId,
    workingList,
  );
  if (cleaned) {
    const refreshed = await fetchOrganizationHolidays(supabase, organizationId);
    if (refreshed.ok) {
      workingList = refreshed.holidays;
    }
  }

  const yearsNeedingSeed = yearsToEnsure.filter((year) =>
    yearNeedsIndiaSeed(workingList, year),
  );
  const needsFixed = fixedNationalHolidaysNeedSeed(workingList);

  if (yearsNeedingSeed.length === 0 && !needsFixed) {
    return { holidays: workingList, addedCount: 0 };
  }

  const entriesToInsert = getIndiaHolidaySeedEntries(yearsNeedingSeed);
  const { added } = await insertHolidaySeedEntries(
    supabase,
    organizationId,
    workingList,
    entriesToInsert,
    extensionMigrationPending,
  );

  if (added.length === 0) {
    return { holidays: workingList, addedCount: 0 };
  }

  const merged = [...workingList, ...added].sort((a, b) => {
    const cmp = a.holiday_date.localeCompare(b.holiday_date);
    return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
  });

  return { holidays: merged, addedCount: added.length };
}

export async function fetchOrganizationHolidays(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<FetchHolidaysResult | FetchHolidaysError> {
  const [settingsResult, holidaysResult] = await Promise.all([
    supabase
      .from("hrm_settings")
      .select("timezone")
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("holidays")
      .select(FULL_HOLIDAY_COLUMNS)
      .eq("organization_id", organizationId)
      .order("holiday_date", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const timezone =
    typeof settingsResult.data?.timezone === "string" &&
    settingsResult.data.timezone
      ? settingsResult.data.timezone
      : "Asia/Kolkata";

  if (!holidaysResult.error) {
    const holidays = (holidaysResult.data ?? []).map((row) =>
      normalizeHolidayRow(row as unknown as Record<string, unknown>),
    );
    return {
      ok: true,
      holidays,
      timezone,
      extensionMigrationPending: false,
    };
  }

  if (
    isMissingHolidayColumnError(
      holidaysResult.error.code,
      holidaysResult.error.message,
    )
  ) {
    const fallbackResult = await supabase
      .from("holidays")
      .select(BASE_HOLIDAY_COLUMNS)
      .eq("organization_id", organizationId)
      .order("holiday_date", { ascending: true })
      .order("name", { ascending: true });

    if (!fallbackResult.error) {
      const holidays = (fallbackResult.data ?? []).map((row) =>
        normalizeHolidayRow(row as unknown as Record<string, unknown>),
      );
      return {
        ok: true,
        holidays,
        timezone,
        extensionMigrationPending: true,
      };
    }

    console.error("Could not load base holidays:", fallbackResult.error.message);
    return {
      ok: false,
      missingTables:
        fallbackResult.error.code === "42P01" ||
        fallbackResult.error.code === "PGRST205",
      message: "Could not load holiday records. Please try again shortly.",
    };
  }

  console.error("Could not load holidays:", holidaysResult.error.message);
  const missingTables =
    holidaysResult.error.code === "42P01" ||
    holidaysResult.error.code === "PGRST205";

  return {
    ok: false,
    missingTables,
    message: "Could not load holiday records. Please try again shortly.",
  };
}
