"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHrmContext } from "@/lib/hrm/context";
import {
  isSupportedDatasetYear,
  type HolidaySeedEntry,
} from "@/lib/holidays/indian-holidays-dataset";
import { encodeDescriptionWithMeta } from "@/lib/holidays/metadata-codec";
import { getHolidayPermissions } from "@/lib/holidays/permissions";
import {
  BASE_HOLIDAY_COLUMNS,
  ensureIndiaHolidaysSeeded,
  fetchOrganizationHolidays,
  FULL_HOLIDAY_COLUMNS,
  insertHolidaySeedEntries,
  isMissingHolidayColumnError,
  normalizeHolidayRow,
} from "@/lib/holidays/queries";
import { holidayFormSchema, holidayIdSchema } from "@/lib/holidays/schema";
import type {
  HolidayActionState,
  HolidayFormFieldName,
  HolidayRecord,
} from "@/lib/holidays/types";

function readString(formData: FormData, key: string): string {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}

function readBoolean(
  formData: FormData,
  key: string,
  defaultValue = false,
): boolean {
  const entry = formData.get(key);
  if (entry === null) return defaultValue;
  return entry === "true" || entry === "on" || entry === "1";
}

const VALID_FIELD_NAMES = new Set<HolidayFormFieldName>([
  "name",
  "holiday_date",
  "category",
  "holiday_type",
  "description",
  "region",
  "is_recurring",
  "is_half_day",
  "is_official",
]);

/**
 * Year-aware server data loader invoked when navigating across calendar years.
 * Queries Supabase for live holiday records and ensures verified India-wide
 * datasets for supported future/past years (2026–2028) are populated without duplicates.
 */
export async function fetchHolidaysForYearAction(
  year: number,
): Promise<HolidayActionState> {
  const timestamp = Date.now();
  const parsedYear = z.number().int().min(2000).max(2100).safeParse(year);
  if (!parsedYear.success) {
    return { error: "Invalid calendar year requested.", timestamp };
  }

  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const [current, permissions] = await Promise.all([
    fetchOrganizationHolidays(context.supabase, context.organizationId),
    getHolidayPermissions(context.supabase, context.organizationId),
  ]);

  if (!current.ok) {
    return { error: current.message, timestamp };
  }

  let holidays = current.holidays;

  if (permissions.canManage && isSupportedDatasetYear(parsedYear.data)) {
    const ensured = await ensureIndiaHolidaysSeeded(
      context.supabase,
      context.organizationId,
      holidays,
      current.extensionMigrationPending,
      [parsedYear.data],
    );
    holidays = ensured.holidays;
    if (ensured.addedCount > 0) {
      revalidatePath("/holidays");
      revalidatePath("/dashboard");
    }
  }

  return {
    holidays,
    timestamp,
  };
}

export async function saveHolidayAction(
  _previousState: HolidayActionState,
  formData: FormData,
): Promise<HolidayActionState> {
  const timestamp = Date.now();
  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const permissions = await getHolidayPermissions(
    context.supabase,
    context.organizationId,
  );
  if (!permissions.canManage) {
    return {
      error: "Only authorized administrators can add or modify holidays.",
      timestamp,
    };
  }

  const recordId = readString(formData, "record_id").trim();
  if (recordId) {
    const parsedId = holidayIdSchema.safeParse(recordId);
    if (!parsedId.success) {
      return { error: "Invalid holiday identifier.", timestamp };
    }
  }

  const parsed = holidayFormSchema.safeParse({
    name: readString(formData, "name"),
    holiday_date: readString(formData, "holiday_date"),
    category: readString(formData, "category") || "company",
    holiday_type: readString(formData, "holiday_type") || "company_declared",
    description: readString(formData, "description"),
    region: readString(formData, "region") || "All India",
    is_recurring: readBoolean(formData, "is_recurring", false),
    is_half_day: readBoolean(formData, "is_half_day", false),
    is_official: readBoolean(formData, "is_official", true),
  });

  if (!parsed.success) {
    const fieldErrors: HolidayActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path[0];
      if (
        typeof pathKey === "string" &&
        VALID_FIELD_NAMES.has(pathKey as HolidayFormFieldName)
      ) {
        const key = pathKey as HolidayFormFieldName;
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
    }
    return {
      error:
        parsed.error.issues[0]?.message ?? "Please review the holiday details.",
      fieldErrors,
      timestamp,
    };
  }

  const { data: sameDateRows } = await context.supabase
    .from("holidays")
    .select("id,name")
    .eq("organization_id", context.organizationId)
    .eq("holiday_date", parsed.data.holiday_date);

  const normalizedIncomingName = parsed.data.name.toLowerCase();
  const duplicateRow = (sameDateRows ?? []).find(
    (row) =>
      row.id !== recordId &&
      typeof row.name === "string" &&
      row.name.trim().toLowerCase() === normalizedIncomingName,
  );
  if (duplicateRow) {
    return {
      error: `"${parsed.data.name}" is already scheduled on ${parsed.data.holiday_date}.`,
      fieldErrors: {
        name: "A holiday with this name already exists on the selected date.",
      },
      timestamp,
    };
  }

  const fullPayload = {
    organization_id: context.organizationId,
    name: parsed.data.name,
    holiday_date: parsed.data.holiday_date,
    category: parsed.data.category,
    holiday_type: parsed.data.holiday_type,
    region: parsed.data.region || "All India",
    description: parsed.data.description || null,
    is_recurring: parsed.data.is_recurring,
    is_half_day: parsed.data.is_half_day,
    is_official: parsed.data.is_official,
  };

  let savedRow: Record<string, unknown> | null = null;
  let saveError: { code?: string; message?: string } | null = null;

  const fullResult = recordId
    ? await context.supabase
        .from("holidays")
        .update(fullPayload)
        .eq("id", recordId)
        .eq("organization_id", context.organizationId)
        .select(FULL_HOLIDAY_COLUMNS)
        .maybeSingle()
    : await context.supabase
        .from("holidays")
        .insert(fullPayload)
        .select(FULL_HOLIDAY_COLUMNS)
        .maybeSingle();

  if (!fullResult.error && fullResult.data) {
    savedRow = fullResult.data as unknown as Record<string, unknown>;
  } else if (
    fullResult.error &&
    isMissingHolidayColumnError(
      fullResult.error.code,
      fullResult.error.message,
    )
  ) {
    const encodedDescription = encodeDescriptionWithMeta(
      parsed.data.description || null,
      {
        category: parsed.data.category,
        holiday_type: parsed.data.holiday_type,
        region: parsed.data.region || "All India",
        is_recurring: parsed.data.is_recurring,
        is_half_day: parsed.data.is_half_day,
        is_official: parsed.data.is_official,
      },
    );

    const basePayload = {
      organization_id: context.organizationId,
      name: parsed.data.name,
      holiday_date: parsed.data.holiday_date,
      description: encodedDescription,
    };

    const baseResult = recordId
      ? await context.supabase
          .from("holidays")
          .update(basePayload)
          .eq("id", recordId)
          .eq("organization_id", context.organizationId)
          .select(BASE_HOLIDAY_COLUMNS)
          .maybeSingle()
      : await context.supabase
          .from("holidays")
          .insert(basePayload)
          .select(BASE_HOLIDAY_COLUMNS)
          .maybeSingle();

    if (!baseResult.error && baseResult.data) {
      savedRow = baseResult.data as unknown as Record<string, unknown>;
    } else {
      saveError = baseResult.error;
    }
  } else {
    saveError = fullResult.error;
  }

  if (saveError || !savedRow) {
    if (saveError?.code === "23505") {
      return {
        error: "A holiday with this name already exists on that date.",
        fieldErrors: {
          name: "Duplicate holiday name for this date.",
        },
        timestamp,
      };
    }

    console.error("Could not save holiday:", saveError?.message);
    return {
      error: "Could not save holiday. Please check your connection and try again.",
      timestamp,
    };
  }

  const confirmedHoliday: HolidayRecord = normalizeHolidayRow(savedRow);

  revalidatePath("/holidays");
  revalidatePath("/dashboard");

  return {
    success: recordId
      ? `"${confirmedHoliday.name}" updated.`
      : `"${confirmedHoliday.name}" added to the calendar.`,
    holiday: confirmedHoliday,
    timestamp,
  };
}

export async function deleteHolidayAction(
  _previousState: HolidayActionState,
  formData: FormData,
): Promise<HolidayActionState> {
  const timestamp = Date.now();
  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const permissions = await getHolidayPermissions(
    context.supabase,
    context.organizationId,
  );
  if (!permissions.canManage) {
    return {
      error: "Only authorized administrators can delete holidays.",
      timestamp,
    };
  }

  const recordId = readString(formData, "record_id").trim();
  const parsedId = holidayIdSchema.safeParse(recordId);
  if (!parsedId.success) {
    return { error: "Invalid holiday identifier.", timestamp };
  }

  const { data, error } = await context.supabase
    .from("holidays")
    .delete()
    .eq("id", parsedId.data)
    .eq("organization_id", context.organizationId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Could not delete holiday:", error?.message);
    return {
      error: "Holiday could not be deleted. It may have already been removed.",
      timestamp,
    };
  }

  revalidatePath("/holidays");
  revalidatePath("/dashboard");

  return {
    success: "Holiday removed from the calendar.",
    deletedId: parsedId.data,
    timestamp,
  };
}

export async function toggleOfficialHolidayAction(
  holiday: HolidayRecord,
  nextOfficial: boolean,
): Promise<HolidayActionState> {
  const timestamp = Date.now();
  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const permissions = await getHolidayPermissions(
    context.supabase,
    context.organizationId,
  );
  if (!permissions.canManage) {
    return {
      error: "Only authorized administrators can update holiday status.",
      timestamp,
    };
  }

  const parsedId = holidayIdSchema.safeParse(holiday.id);
  if (!parsedId.success) {
    return { error: "Invalid holiday identifier.", timestamp };
  }

  const nextPolicyType = nextOfficial
    ? holiday.category === "national"
      ? "national_gazetted"
      : "company_declared"
    : holiday.region && holiday.region !== "All India"
      ? "regional"
      : "restricted_optional";

  let savedRow: Record<string, unknown> | null = null;
  let saveError: { code?: string; message?: string } | null = null;

  const fullResult = await context.supabase
    .from("holidays")
    .update({ is_official: nextOfficial, holiday_type: nextPolicyType })
    .eq("id", parsedId.data)
    .eq("organization_id", context.organizationId)
    .select(FULL_HOLIDAY_COLUMNS)
    .maybeSingle();

  if (!fullResult.error && fullResult.data) {
    savedRow = fullResult.data as unknown as Record<string, unknown>;
  } else if (
    fullResult.error &&
    isMissingHolidayColumnError(
      fullResult.error.code,
      fullResult.error.message,
    )
  ) {
    const encodedDescription = encodeDescriptionWithMeta(holiday.description, {
      category: holiday.category,
      holiday_type: nextPolicyType,
      region: holiday.region,
      is_recurring: holiday.is_recurring,
      is_half_day: holiday.is_half_day,
      is_official: nextOfficial,
    });

    const baseResult = await context.supabase
      .from("holidays")
      .update({ description: encodedDescription })
      .eq("id", parsedId.data)
      .eq("organization_id", context.organizationId)
      .select(BASE_HOLIDAY_COLUMNS)
      .maybeSingle();

    if (!baseResult.error && baseResult.data) {
      savedRow = baseResult.data as unknown as Record<string, unknown>;
    } else {
      saveError = baseResult.error;
    }
  } else {
    saveError = fullResult.error;
  }

  if (saveError || !savedRow) {
    console.error("Could not toggle official status:", saveError?.message);
    return {
      error: "Could not update official company holiday status.",
      timestamp,
    };
  }

  const confirmedHoliday = normalizeHolidayRow(savedRow);
  revalidatePath("/holidays");
  revalidatePath("/dashboard");

  return {
    success: nextOfficial
      ? `"${confirmedHoliday.name}" marked as an official company holiday.`
      : `"${confirmedHoliday.name}" marked as an optional / regional observance.`,
    holiday: confirmedHoliday,
    timestamp,
  };
}

/**
 * Adds a selected optional regional/state holiday from the India State Catalog
 * into the organization's holiday calendar cleanly without duplicates.
 */
export async function addStateOptionalHolidayAction(
  entry: HolidaySeedEntry,
): Promise<HolidayActionState> {
  const timestamp = Date.now();
  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const permissions = await getHolidayPermissions(
    context.supabase,
    context.organizationId,
  );
  if (!permissions.canManage) {
    return {
      error: "Only authorized administrators can add regional holidays.",
      timestamp,
    };
  }

  const parsed = holidayFormSchema.safeParse({
    name: entry.name,
    holiday_date: entry.holiday_date,
    category: entry.category,
    holiday_type: entry.holiday_type,
    description: entry.description,
    region: entry.region,
    is_recurring: entry.is_recurring,
    is_half_day: entry.is_half_day,
    is_official: entry.is_official,
  });

  if (!parsed.success) {
    return { error: "Invalid regional holiday data.", timestamp };
  }

  const current = await fetchOrganizationHolidays(
    context.supabase,
    context.organizationId,
  );
  if (!current.ok) {
    return { error: current.message, timestamp };
  }

  const { added, error } = await insertHolidaySeedEntries(
    context.supabase,
    context.organizationId,
    current.holidays,
    [parsed.data],
    current.extensionMigrationPending,
  );

  if (error) {
    return {
      error: "Could not add this regional holiday. Please try again.",
      timestamp,
    };
  }

  if (added.length === 0) {
    return {
      error: `"${parsed.data.name}" is already on your calendar for ${parsed.data.holiday_date}.`,
      timestamp,
    };
  }

  revalidatePath("/holidays");
  revalidatePath("/dashboard");

  return {
    success: `Added "${added[0].name}" (${added[0].region}) to your calendar.`,
    holiday: added[0],
    timestamp,
  };
}
