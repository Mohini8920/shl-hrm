"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { saveHolidayAction } from "@/app/(workspace)/holidays/actions";
import { holidayFormSchema } from "@/lib/holidays/schema";
import {
  APPLICABILITY_SCOPES,
  HOLIDAY_CATEGORIES,
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  HOLIDAY_POLICY_TYPES,
  INDIA_STATES,
  INDIA_UNION_TERRITORIES,
  INDIAN_STATES_AND_UTS,
  type HolidayActionState,
  type HolidayCategory,
  type HolidayFormFieldName,
  type HolidayPolicyType,
  type HolidayRecord,
} from "@/lib/holidays/types";

interface HolidayFormModalProps {
  isOpen: boolean;
  editingHoliday: HolidayRecord | null;
  existingHolidays: HolidayRecord[];
  defaultDate: string;
  onClose: () => void;
  onSuccess: (holiday: HolidayRecord, message: string, isNew: boolean) => void;
}

const VALID_FIELD_KEYS = new Set<HolidayFormFieldName>([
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

export function HolidayFormModal({
  isOpen,
  editingHoliday,
  existingHolidays,
  defaultDate,
  onClose,
  onSuccess,
}: HolidayFormModalProps) {
  const [name, setName] = useState(editingHoliday?.name ?? "");
  const [holidayDate, setHolidayDate] = useState(
    editingHoliday?.holiday_date ?? defaultDate,
  );
  const [category, setCategory] = useState<HolidayCategory>(
    editingHoliday?.category ?? "company",
  );
  const [holidayType, setHolidayType] = useState<HolidayPolicyType>(
    editingHoliday?.holiday_type ?? "company_declared",
  );
  const [description, setDescription] = useState(
    editingHoliday?.description ?? "",
  );
  const [region, setRegion] = useState(editingHoliday?.region ?? "All India");
  const [isRecurring, setIsRecurring] = useState(
    editingHoliday?.is_recurring ?? false,
  );
  const [isHalfDay, setIsHalfDay] = useState(
    editingHoliday?.is_half_day ?? false,
  );
  const [isOfficial, setIsOfficial] = useState(
    editingHoliday?.is_official ?? true,
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    NonNullable<HolidayActionState["fieldErrors"]>
  >({});
  const [isPending, startTransition] = useTransition();
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPending, onClose]);

  const duplicateInfo = useMemo(() => {
    if (!holidayDate) {
      return { exactDuplicate: null, sameDateOthers: [] as HolidayRecord[] };
    }
    const normalizedName = name.trim().toLowerCase();
    const onDate = existingHolidays.filter(
      (h) => h.holiday_date === holidayDate && h.id !== editingHoliday?.id,
    );
    const exactDuplicate = normalizedName
      ? onDate.find((h) => h.name.trim().toLowerCase() === normalizedName) ?? null
      : null;
    const sameDateOthers = onDate.filter((h) => h.id !== exactDuplicate?.id);
    return { exactDuplicate, sameDateOthers };
  }, [editingHoliday?.id, existingHolidays, holidayDate, name]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingHoliday);
  const isOptionalAttendance =
    holidayType === "restricted_optional" || holidayType === "regional";
  const isMovableCategory =
    category === "festival" || category === "religious";

  const handleAttendanceToggle = (optional: boolean) => {
    if (optional) {
      setHolidayType(
        region !== "All India" && region !== "Company-specific"
          ? "regional"
          : "restricted_optional",
      );
      setIsOfficial(false);
    } else {
      setHolidayType(
        category === "national" ? "national_gazetted" : "company_declared",
      );
      setIsOfficial(true);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || isPending) return;

    const validation = holidayFormSchema.safeParse({
      name,
      holiday_date: holidayDate,
      category,
      holiday_type: holidayType,
      description,
      region,
      is_recurring: isRecurring,
      is_half_day: isHalfDay,
      is_official: isOfficial,
    });

    if (!validation.success) {
      const nextFieldErrors: NonNullable<HolidayActionState["fieldErrors"]> = {};
      for (const issue of validation.error.issues) {
        const rawKey = issue.path[0];
        if (
          typeof rawKey === "string" &&
          VALID_FIELD_KEYS.has(rawKey as HolidayFormFieldName)
        ) {
          const key = rawKey as HolidayFormFieldName;
          if (!nextFieldErrors[key]) nextFieldErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextFieldErrors);
      setErrorMessage(
        validation.error.issues[0]?.message ??
          "Please review the highlighted fields.",
      );
      return;
    }

    if (duplicateInfo.exactDuplicate) {
      setFieldErrors({
        name: "A holiday with this name already exists on the selected date.",
      });
      setErrorMessage(
        `"${validation.data.name}" is already scheduled on ${validation.data.holiday_date}.`,
      );
      return;
    }

    setErrorMessage(null);
    setFieldErrors({});
    submittingRef.current = true;

    const formData = new FormData();
    if (editingHoliday) {
      formData.set("record_id", editingHoliday.id);
    }
    formData.set("name", validation.data.name);
    formData.set("holiday_date", validation.data.holiday_date);
    formData.set("category", validation.data.category);
    formData.set("holiday_type", validation.data.holiday_type);
    formData.set("description", validation.data.description);
    formData.set("region", validation.data.region);
    formData.set("is_recurring", validation.data.is_recurring ? "true" : "false");
    formData.set("is_half_day", validation.data.is_half_day ? "true" : "false");
    formData.set("is_official", validation.data.is_official ? "true" : "false");

    startTransition(async () => {
      try {
        const result = await saveHolidayAction({}, formData);
        if (result.error || !result.holiday) {
          setErrorMessage(result.error ?? "Could not save holiday.");
          setFieldErrors(result.fieldErrors ?? {});
          return;
        }
        onSuccess(
          result.holiday,
          result.success ??
            (isEditing ? "Holiday updated." : "Holiday added to calendar."),
          !isEditing,
        );
      } catch {
        setErrorMessage(
          "A network error occurred while saving. Please try again.",
        );
      } finally {
        submittingRef.current = false;
      }
    });
  };

  return (
    <div
      aria-labelledby="holiday-form-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/32 p-2 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
      role="dialog"
    >
      <div className="shl-modal-enter w-full max-w-xl overflow-hidden rounded-2xl border border-white/90 bg-white/95 shadow-[0_32px_85px_-24px_rgba(15,23,42,0.42),inset_0_1px_0_rgba(255,255,255,0.96)] ring-1 ring-slate-900/[0.06] backdrop-blur-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6] via-white to-[#A6DDE0]/30 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-2xl border border-[#286B85]/25 bg-white text-[#193B54] shadow-xs"
            >
              <CalendarPlus size={18} strokeWidth={1.9} />
            </span>
            <div>
              <h2
                className="text-lg font-semibold tracking-[-0.025em] text-[#151925]"
                id="holiday-form-title"
              >
                {isEditing ? "Edit Holiday" : "Add New Holiday"}
              </h2>
              <p className="mt-0.5 text-xs text-[#646b7c]">
                {isEditing
                  ? "Update holiday details, region applicability, or schedule."
                  : "Schedule a national, festival, company, or state-specific holiday."}
              </p>
            </div>
          </div>

          <button
            aria-label="Close modal"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-900/[0.08] bg-white/85 text-[#5d6475] transition hover:bg-white hover:text-[#181b25] disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        {/* Form Body */}
        <form noValidate onSubmit={handleSubmit}>
          <div className="max-h-[72vh] space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
            {errorMessage && (
              <div
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/90 px-3.5 py-3 text-xs text-red-800"
                role="alert"
              >
                <AlertCircle className="mt-0.5 shrink-0" size={15} />
                <span>{errorMessage}</span>
              </div>
            )}

            {duplicateInfo.exactDuplicate && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/85 px-3.5 py-2.5 text-xs text-red-800">
                <AlertTriangle className="mt-0.5 shrink-0" size={14} />
                <span>
                  <strong>{duplicateInfo.exactDuplicate.name}</strong> is
                  already scheduled on <strong>{holidayDate}</strong>. Choose a
                  different name or date.
                </span>
              </div>
            )}

            {!duplicateInfo.exactDuplicate &&
              duplicateInfo.sameDateOthers.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950">
                  <Info className="mt-0.5 shrink-0 text-amber-700" size={14} />
                  <span>
                    {duplicateInfo.sameDateOthers.map((h) => h.name).join(", ")}{" "}
                    {duplicateInfo.sameDateOthers.length === 1 ? "is" : "are"}{" "}
                    already on {holidayDate}. Multiple holidays on one date are
                    supported.
                  </span>
                </div>
              )}

            {/* Holiday Name */}
            <div>
              <label
                className="block text-xs font-semibold text-[#394050]"
                htmlFor="holiday-name-input"
              >
                Holiday Name <span className="text-red-600">*</span>
              </label>
              <input
                aria-describedby={
                  fieldErrors.name ? "holiday-name-error" : undefined
                }
                aria-invalid={Boolean(fieldErrors.name)}
                autoFocus
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-900/[0.1] bg-white px-3.5 text-sm text-[#151925] placeholder:text-[#989fae] transition focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
                disabled={isPending}
                id="holiday-name-input"
                maxLength={160}
                name="name"
                onChange={(event) => {
                  setName(event.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }
                }}
                placeholder="e.g., Foundation Day, Diwali, Pongal, Onam, Christmas"
                required
                type="text"
                value={name}
              />
              {fieldErrors.name && (
                <p
                  className="mt-1 text-xs text-red-700"
                  id="holiday-name-error"
                >
                  {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Date + Category */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  className="block text-xs font-semibold text-[#394050]"
                  htmlFor="holiday-date-input"
                >
                  Date <span className="text-red-600">*</span>
                </label>
                <input
                  aria-describedby={
                    fieldErrors.holiday_date ? "holiday-date-error" : undefined
                  }
                  aria-invalid={Boolean(fieldErrors.holiday_date)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-900/[0.1] bg-white px-3.5 text-sm tabular-nums text-[#151925] transition focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
                  disabled={isPending}
                  id="holiday-date-input"
                  name="holiday_date"
                  onChange={(event) => {
                    setHolidayDate(event.target.value);
                    if (fieldErrors.holiday_date) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        holiday_date: undefined,
                      }));
                    }
                  }}
                  required
                  type="date"
                  value={holidayDate}
                />
                {fieldErrors.holiday_date && (
                  <p
                    className="mt-1 text-xs text-red-700"
                    id="holiday-date-error"
                  >
                    {fieldErrors.holiday_date}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-xs font-semibold text-[#394050]"
                  htmlFor="holiday-category-select"
                >
                  Category <span className="text-red-600">*</span>
                </label>
                <select
                  aria-invalid={Boolean(fieldErrors.category)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-900/[0.1] bg-white px-3 text-sm text-[#151925] transition focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
                  disabled={isPending}
                  id="holiday-category-select"
                  name="category"
                  onChange={(event) =>
                    setCategory(event.target.value as HolidayCategory)
                  }
                  value={category}
                >
                  {HOLIDAY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {HOLIDAY_CATEGORY_META[cat].fullLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Region / Applicability + Policy Classification */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  className="flex items-center gap-1 text-xs font-semibold text-[#394050]"
                  htmlFor="holiday-region-select"
                >
                  <MapPin size={12} className="text-[#7a8193]" />
                  Region / Applicability
                </label>
                <select
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-900/[0.1] bg-white px-3 text-sm text-[#151925] transition focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
                  disabled={isPending}
                  id="holiday-region-select"
                  name="region"
                  onChange={(event) => setRegion(event.target.value)}
                  value={
                    (INDIAN_STATES_AND_UTS as readonly string[]).includes(region)
                      ? region
                      : "All India"
                  }
                >
                  <optgroup label="Pan-India &amp; Organization">
                    {APPLICABILITY_SCOPES.map((scope) => (
                      <option key={scope} value={scope}>
                        {scope}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="States">
                    {INDIA_STATES.map((stateName) => (
                      <option key={stateName} value={stateName}>
                        {stateName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Union Territories">
                    {INDIA_UNION_TERRITORIES.map((ut) => (
                      <option key={ut} value={ut}>
                        {ut}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label
                  className="block text-xs font-semibold text-[#394050]"
                  htmlFor="holiday-type-select"
                >
                  Holiday Classification
                </label>
                <select
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-900/[0.1] bg-white px-3 text-sm text-[#151925] transition focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
                  disabled={isPending}
                  id="holiday-type-select"
                  name="holiday_type"
                  onChange={(event) => {
                    const nextType = event.target.value as HolidayPolicyType;
                    setHolidayType(nextType);
                    setIsOfficial(
                      nextType === "national_gazetted" ||
                        nextType === "company_declared",
                    );
                  }}
                  value={holidayType}
                >
                  {HOLIDAY_POLICY_TYPES.map((policy) => (
                    <option key={policy} value={policy}>
                      {HOLIDAY_POLICY_META[policy].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Segmented Controls: Duration | Mandatory/Optional | Recurrence */}
            <div className="grid gap-3 sm:grid-cols-3">
              {/* Full Day vs Half Day */}
              <div className="rounded-2xl border border-slate-900/[0.07] bg-slate-50/80 p-2.5">
                <p className="text-[11px] font-semibold text-[#4c5364]">
                  Duration
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/65 p-0.5">
                  <button
                    aria-pressed={!isHalfDay}
                    className={`h-8 rounded-lg text-xs font-semibold transition ${
                      !isHalfDay
                        ? "bg-white text-[#151925] shadow-xs"
                        : "text-[#5d6475] hover:text-[#151925]"
                    }`}
                    disabled={isPending}
                    onClick={() => setIsHalfDay(false)}
                    type="button"
                  >
                    Full day
                  </button>
                  <button
                    aria-pressed={isHalfDay}
                    className={`h-8 rounded-lg text-xs font-semibold transition ${
                      isHalfDay
                        ? "bg-white text-amber-800 shadow-xs"
                        : "text-[#5d6475] hover:text-[#151925]"
                    }`}
                    disabled={isPending}
                    onClick={() => setIsHalfDay(true)}
                    type="button"
                  >
                    Half day
                  </button>
                </div>
              </div>

              {/* Mandatory vs Optional */}
              <div className="rounded-2xl border border-slate-900/[0.07] bg-slate-50/80 p-2.5">
                <p className="text-[11px] font-semibold text-[#4c5364]">
                  Requirement
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/65 p-0.5">
                  <button
                    aria-pressed={!isOptionalAttendance}
                    className={`h-8 rounded-lg text-xs font-semibold transition ${
                      !isOptionalAttendance
                        ? "bg-white text-[#151925] shadow-xs"
                        : "text-[#5d6475] hover:text-[#151925]"
                    }`}
                    disabled={isPending}
                    onClick={() => handleAttendanceToggle(false)}
                    type="button"
                  >
                    Mandatory
                  </button>
                  <button
                    aria-pressed={isOptionalAttendance}
                    className={`h-8 rounded-lg text-xs font-semibold transition ${
                      isOptionalAttendance
                        ? "bg-white text-sky-800 shadow-xs"
                        : "text-[#5d6475] hover:text-[#151925]"
                    }`}
                    disabled={isPending}
                    onClick={() => handleAttendanceToggle(true)}
                    type="button"
                  >
                    Optional
                  </button>
                </div>
              </div>

              {/* Recurrence: One-time vs Yearly */}
              <div className="rounded-2xl border border-slate-900/[0.07] bg-slate-50/80 p-2.5">
                <p className="text-[11px] font-semibold text-[#4c5364]">
                  Recurrence
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/65 p-0.5">
                  <button
                    aria-pressed={!isRecurring}
                    className={`h-8 rounded-lg text-xs font-semibold transition ${
                      !isRecurring
                        ? "bg-white text-[#151925] shadow-xs"
                        : "text-[#5d6475] hover:text-[#151925]"
                    }`}
                    disabled={isPending}
                    onClick={() => setIsRecurring(false)}
                    type="button"
                  >
                    One-time
                  </button>
                  <button
                    aria-pressed={isRecurring}
                    className={`h-8 rounded-lg text-xs font-semibold transition ${
                      isRecurring
                        ? "bg-white text-[#193B54] shadow-xs ring-1 ring-[#4AA7B6]/40"
                        : "text-[#5d6475] hover:text-[#151925]"
                    }`}
                    disabled={isPending}
                    onClick={() => setIsRecurring(true)}
                    type="button"
                  >
                    Yearly
                  </button>
                </div>
              </div>
            </div>

            {isRecurring && isMovableCategory && (
              <p className="rounded-xl border border-[#A6DDE0]/75 bg-[#EAF9F6]/85 px-3 py-2 text-[11px] leading-4 text-[#193B54]">
                Tip: Use <strong>Yearly</strong> for fixed Gregorian dates (like
                Christmas). For lunar festivals (Diwali, Holi, Eid), keep{" "}
                <strong>One-time</strong> so year-specific dates stay accurate.
              </p>
            )}

            {/* Official Holiday Status Switch */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-900/[0.07] bg-slate-50/80 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-xs ring-1 ring-slate-900/[0.06]"
                >
                  <ShieldCheck size={14} />
                </span>
                <div>
                  <label
                    className="block cursor-pointer text-xs font-semibold text-[#151925]"
                    htmlFor="holiday-official-toggle"
                  >
                    Official company holiday
                  </label>
                  <p className="text-[11px] text-[#6d7485]">
                    Mark as an official paid office closure for applicable
                    employees.
                  </p>
                </div>
              </div>
              <button
                aria-checked={isOfficial}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/50 disabled:opacity-50 ${
                  isOfficial
                    ? "border-emerald-500 bg-emerald-500"
                    : "border-slate-300 bg-slate-200/90"
                }`}
                disabled={isPending}
                id="holiday-official-toggle"
                onClick={() => setIsOfficial((prev) => !prev)}
                role="switch"
                type="button"
              >
                <span
                  className={`inline-block size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    isOfficial ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  className="block text-xs font-semibold text-[#394050]"
                  htmlFor="holiday-description-input"
                >
                  Description{" "}
                  <span className="font-normal text-[#858c9d]">(optional)</span>
                </label>
                <span className="text-[11px] tabular-nums text-[#8b92a3]">
                  {description.length}/1600
                </span>
              </div>
              <textarea
                className="mt-1.5 min-h-[76px] w-full resize-y rounded-xl border border-slate-900/[0.1] bg-white px-3.5 py-2.5 text-sm text-[#151925] placeholder:text-[#989fae] transition focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
                disabled={isPending}
                id="holiday-description-input"
                maxLength={1600}
                name="description"
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add observance notes, office closure details, or eligibility guidelines…"
                value={description}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-900/[0.06] bg-slate-50/75 px-5 py-3.5 sm:px-6 sm:py-4">
            <button
              className="inline-flex h-9 items-center rounded-xl border border-slate-900/[0.1] bg-white px-4 text-xs font-semibold text-[#394050] shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
              disabled={isPending}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-4 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(25,59,84,0.65)] transition hover:from-[#307c99] hover:to-[#1d4563] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isPending}
              type="submit"
            >
              {isPending && <Loader2 className="animate-spin" size={14} />}
              <span>
                {isPending
                  ? isEditing
                    ? "Saving changes…"
                    : "Saving holiday…"
                  : isEditing
                    ? "Save Changes"
                    : "Save Holiday"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
