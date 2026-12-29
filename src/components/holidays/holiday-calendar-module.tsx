"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Globe2,
  Info,
  MapPin,
  Plus,
  Printer,
  ShieldCheck,
  X,
} from "lucide-react";
import { fetchHolidaysForYearAction } from "@/app/(workspace)/holidays/actions";
import {
  buildMonthGrid,
  getAvailableYears,
  getHolidayOccurrencesForYear,
  getUpcomingHolidays,
  getUpcomingLongWeekends,
  parseIsoDate,
} from "@/lib/holidays/date-utils";
import {
  buildHolidaysCsv,
  buildHolidaysIcs,
  triggerFileDownload,
} from "@/lib/holidays/export-utils";
import {
  HOLIDAY_CATEGORIES,
  HOLIDAY_CATEGORY_META,
  type HolidayOccurrence,
  type HolidayPermissions,
  type HolidayRecord,
} from "@/lib/holidays/types";
import { AllHolidaysDrawer } from "./all-holidays-drawer";
import { CalendarGrid } from "./calendar-grid";
import {
  CalendarHeader,
  type CalendarDisplayMode,
} from "./calendar-header";
import { ConfettiBurst } from "./confetti-burst";
import { DeleteHolidayDialog } from "./delete-holiday-dialog";
import { HolidayDetailsModal } from "./holiday-details-modal";
import {
  HolidayFilters,
  type CategoryFilterValue,
  type MonthFilterValue,
  type PolicyFilterValue,
} from "./holiday-filters";
import { HolidayFormModal } from "./holiday-form-modal";
import { HolidayStatsCards } from "./holiday-stats-cards";
import { StateHolidaysModal } from "./state-holidays-modal";
import { UpcomingHolidays } from "./upcoming-holidays";
import { YearlyOverview } from "./yearly-overview";

interface HolidayCalendarModuleProps {
  holidays: HolidayRecord[];
  organizationName: string;
  timezone: string;
  todayIso: string;
  permissions: HolidayPermissions;
}

interface ToastBanner {
  id: number;
  tone: "success" | "warning" | "error";
  message: string;
}

function sortHolidays(records: HolidayRecord[]): HolidayRecord[] {
  return [...records].sort((a, b) => {
    const cmp = a.holiday_date.localeCompare(b.holiday_date);
    return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
  });
}

export function HolidayCalendarModule({
  holidays: serverHolidays,
  organizationName,
  timezone,
  todayIso,
  permissions,
}: HolidayCalendarModuleProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const todayParts = parseIsoDate(todayIso) ?? { year: 2026, month: 1, day: 1 };

  const [liveHolidays, setLiveHolidays] = useState<HolidayRecord[]>(() =>
    sortHolidays(serverHolidays),
  );
  const serverSignature = useMemo(
    () =>
      serverHolidays
        .map(
          (h) =>
            `${h.id}:${h.updated_at}:${h.holiday_date}:${h.name}:${h.category}:${h.holiday_type}:${h.region ?? ""}:${h.is_recurring}:${h.is_half_day}:${h.is_official}`,
        )
        .join("|"),
    [serverHolidays],
  );
  const [syncedSignature, setSyncedSignature] = useState(serverSignature);
  if (serverSignature !== syncedSignature) {
    setSyncedSignature(serverSignature);
    setLiveHolidays(sortHolidays(serverHolidays));
  }

  const [viewYear, setViewYear] = useState(todayParts.year);
  const [viewMonth, setViewMonth] = useState(todayParts.month);
  const [displayMode, setDisplayMode] =
    useState<CalendarDisplayMode>("calendar");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilterValue>("all");
  const [selectedMonthFilter, setSelectedMonthFilter] =
    useState<MonthFilterValue>("all");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedPolicy, setSelectedPolicy] =
    useState<PolicyFilterValue>("all");

  const [selectedOccurrence, setSelectedOccurrence] =
    useState<HolidayOccurrence | null>(null);
  const [formState, setFormState] = useState<{
    open: boolean;
    editing: HolidayRecord | null;
    defaultDate: string;
    key: number;
  }>({
    open: false,
    editing: null,
    defaultDate: todayIso,
    key: 0,
  });
  const [deletingHoliday, setDeletingHoliday] = useState<HolidayRecord | null>(
    null,
  );
  const [allDrawerOpen, setAllDrawerOpen] = useState(false);
  const [stateModalOpen, setStateModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const [isLoadingYear, startYearTransition] = useTransition();
  const latestYearRequestRef = useRef<number>(todayParts.year);
  const fetchedYearsRef = useRef<Set<number>>(new Set([todayParts.year]));

  const loadYearFromServer = useCallback((targetYear: number) => {
    latestYearRequestRef.current = targetYear;
    if (fetchedYearsRef.current.has(targetYear)) return;
    startYearTransition(async () => {
      try {
        const result = await fetchHolidaysForYearAction(targetYear);
        if (latestYearRequestRef.current !== targetYear) return;
        if (result.holidays) {
          fetchedYearsRef.current.add(targetYear);
          setLiveHolidays(sortHolidays(result.holidays));
        }
      } catch {
        // Keep currently loaded holidays cleanly if offline
      }
    });
  }, []);

  const navigateToYear = useCallback(
    (targetYear: number, targetMonth?: number) => {
      setViewYear(targetYear);
      if (typeof targetMonth === "number") {
        setViewMonth(targetMonth);
      }
      loadYearFromServer(targetYear);
    },
    [loadYearFromServer],
  );

  // Lightweight cursor-following spotlight (auto-disabled on touch & reduced motion)
  const handleRootMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const el = rootRef.current;
      if (!el) return;
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !window.matchMedia("(hover: hover) and (pointer: fine)").matches
      ) {
        return;
      }
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--cursor-x", `${event.clientX - rect.left}px`);
      el.style.setProperty("--cursor-y", `${event.clientY - rect.top}px`);
    },
    [],
  );

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExportMenuOpen(false);
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [exportMenuOpen]);

  useEffect(() => {
    if (!toast || toast.tone === "error") return;
    const timer = window.setTimeout(() => setToast(null), 5500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback(
    (tone: ToastBanner["tone"], message: string) => {
      setToast({ id: Date.now(), tone, message });
    },
    [],
  );

  const availableYears = useMemo(
    () => getAvailableYears(liveHolidays, todayParts.year),
    [liveHolidays, todayParts.year],
  );

  const allYearOccurrences = useMemo(
    () => getHolidayOccurrencesForYear(liveHolidays, viewYear),
    [liveHolidays, viewYear],
  );

  const stats = useMemo(() => {
    let national = 0;
    let optional = 0;
    let company = 0;
    for (const occ of allYearOccurrences) {
      if (occ.holiday.category === "national") {
        national += 1;
      }
      if (
        occ.holiday.category === "company" ||
        occ.holiday.holiday_type === "company_declared"
      ) {
        company += 1;
      }
      if (
        occ.holiday.category === "optional" ||
        occ.holiday.holiday_type === "restricted_optional" ||
        occ.holiday.holiday_type === "regional"
      ) {
        optional += 1;
      }
    }
    const allUpcoming = getUpcomingHolidays(liveHolidays, todayIso);
    const longWeekends = getUpcomingLongWeekends(
      allYearOccurrences,
      viewYear,
      todayIso,
    );
    return {
      total: allYearOccurrences.length,
      upcoming: allUpcoming.length,
      national,
      optional,
      company,
      upcomingList: allUpcoming,
      longWeekends,
    };
  }, [allYearOccurrences, liveHolidays, todayIso, viewYear]);

  const filteredRecords = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return liveHolidays.filter((holiday) => {
      if (selectedCategory !== "all" && holiday.category !== selectedCategory) {
        return false;
      }
      if (selectedPolicy !== "all" && holiday.holiday_type !== selectedPolicy) {
        return false;
      }
      if (selectedRegion !== "all") {
        const region = holiday.region ?? "All India";
        if (selectedRegion === "All India") {
          if (region !== "All India") return false;
        } else if (selectedRegion === "Company-specific") {
          if (
            region !== "Company-specific" &&
            holiday.category !== "company" &&
            holiday.holiday_type !== "company_declared"
          ) {
            return false;
          }
        } else if (region !== selectedRegion && region !== "All India") {
          return false;
        }
      }
      if (needle && !holiday.name.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [liveHolidays, searchQuery, selectedCategory, selectedPolicy, selectedRegion]);

  const filteredYearOccurrences = useMemo(() => {
    const projected = getHolidayOccurrencesForYear(filteredRecords, viewYear);
    if (selectedMonthFilter === "all") return projected;
    const prefix = `${String(viewYear).padStart(4, "0")}-${String(selectedMonthFilter).padStart(2, "0")}-`;
    return projected.filter((o) => o.occurrenceDate.startsWith(prefix));
  }, [filteredRecords, selectedMonthFilter, viewYear]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, todayIso),
    [viewYear, viewMonth, todayIso],
  );

  const occurrencesByDate = useMemo(() => {
    const map = new Map<string, HolidayOccurrence[]>();
    const yearsInGrid = new Set<number>([viewYear]);
    for (const cell of monthCells) {
      yearsInGrid.add(cell.year);
    }

    for (const gridYear of yearsInGrid) {
      const list =
        gridYear === viewYear
          ? filteredYearOccurrences
          : getHolidayOccurrencesForYear(filteredRecords, gridYear);
      for (const item of list) {
        const existing = map.get(item.occurrenceDate);
        if (existing) {
          existing.push(item);
        } else {
          map.set(item.occurrenceDate, [item]);
        }
      }
    }

    return map;
  }, [filteredRecords, filteredYearOccurrences, monthCells, viewYear]);

  const monthOccurrences = useMemo(() => {
    const monthPrefix = `${String(viewYear).padStart(4, "0")}-${String(viewMonth).padStart(2, "0")}-`;
    return filteredYearOccurrences.filter((item) =>
      item.occurrenceDate.startsWith(monthPrefix),
    );
  }, [filteredYearOccurrences, viewMonth, viewYear]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== "all" ||
    selectedMonthFilter !== "all" ||
    selectedRegion !== "all" ||
    selectedPolicy !== "all";

  const isCurrentMonthView =
    viewYear === todayParts.year && viewMonth === todayParts.month;

  const handleSelectMonth = useCallback((nextMonth: number) => {
    setSelectedMonthFilter("all");
    setViewMonth(nextMonth);
  }, []);

  const handleMonthFilterChange = useCallback((value: MonthFilterValue) => {
    setSelectedMonthFilter(value);
    if (value !== "all") {
      setViewMonth(value);
    }
  }, []);

  const handlePrevMonth = useCallback(() => {
    setSelectedMonthFilter("all");
    if (viewMonth === 1) {
      navigateToYear(viewYear - 1, 12);
    } else {
      setViewMonth(viewMonth - 1);
    }
  }, [navigateToYear, viewMonth, viewYear]);

  const handleNextMonth = useCallback(() => {
    setSelectedMonthFilter("all");
    if (viewMonth === 12) {
      navigateToYear(viewYear + 1, 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  }, [navigateToYear, viewMonth, viewYear]);

  const handlePrevYear = useCallback(() => {
    navigateToYear(viewYear - 1);
  }, [navigateToYear, viewYear]);

  const handleNextYear = useCallback(() => {
    navigateToYear(viewYear + 1);
  }, [navigateToYear, viewYear]);

  const handleToday = useCallback(() => {
    setSelectedMonthFilter("all");
    if (viewYear !== todayParts.year) {
      navigateToYear(todayParts.year, todayParts.month);
    } else {
      setViewMonth(todayParts.month);
    }
  }, [navigateToYear, todayParts.month, todayParts.year, viewYear]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedMonthFilter("all");
    setSelectedRegion("all");
    setSelectedPolicy("all");
  }, []);

  const openCreateForm = useCallback(
    (dateIso?: string) => {
      const targetDate =
        dateIso ??
        (isCurrentMonthView
          ? todayIso
          : `${String(viewYear).padStart(4, "0")}-${String(viewMonth).padStart(2, "0")}-01`);

      setFormState((prev) => ({
        open: true,
        editing: null,
        defaultDate: targetDate,
        key: prev.key + 1,
      }));
    },
    [isCurrentMonthView, todayIso, viewMonth, viewYear],
  );

  const openEditForm = useCallback((occurrence: HolidayOccurrence) => {
    setSelectedOccurrence(null);
    setFormState((prev) => ({
      open: true,
      editing: occurrence.holiday,
      defaultDate: occurrence.holiday.holiday_date,
      key: prev.key + 1,
    }));
  }, []);

  const openDeleteDialog = useCallback((occurrence: HolidayOccurrence) => {
    setSelectedOccurrence(null);
    setDeletingHoliday(occurrence.holiday);
  }, []);

  const handleFormSuccess = useCallback(
    (savedHoliday: HolidayRecord, message: string, isNew: boolean) => {
      setFormState((prev) => ({ ...prev, open: false, editing: null }));

      setLiveHolidays((prev) => {
        const withoutOld = prev.filter((item) => item.id !== savedHoliday.id);
        return sortHolidays([...withoutOld, savedHoliday]);
      });

      const savedDateParts = parseIsoDate(savedHoliday.holiday_date);
      if (savedDateParts) {
        if (savedDateParts.year !== viewYear) {
          navigateToYear(savedDateParts.year, savedDateParts.month);
        } else {
          setViewMonth(savedDateParts.month);
        }
      }

      setSelectedMonthFilter("all");
      setSearchQuery((prev) =>
        prev.trim() &&
        !savedHoliday.name.toLowerCase().includes(prev.trim().toLowerCase())
          ? ""
          : prev,
      );
      setSelectedCategory((prev) =>
        prev !== "all" && prev !== savedHoliday.category ? "all" : prev,
      );
      setSelectedPolicy((prev) =>
        prev !== "all" && prev !== savedHoliday.holiday_type ? "all" : prev,
      );
      setSelectedRegion((prev) =>
        prev !== "all" &&
        savedHoliday.region !== "All India" &&
        prev !== savedHoliday.region
          ? "all"
          : prev,
      );

      if (isNew) {
        setConfettiKey((prev) => prev + 1);
      }
      showToast("success", message);
      router.refresh();
    },
    [navigateToYear, router, showToast, viewYear],
  );

  const handleStateHolidayAdded = useCallback(
    (holiday: HolidayRecord, message: string) => {
      setLiveHolidays((prev) => {
        const withoutOld = prev.filter((item) => item.id !== holiday.id);
        return sortHolidays([...withoutOld, holiday]);
      });
      setConfettiKey((prev) => prev + 1);
      showToast("success", message);
      router.refresh();
    },
    [router, showToast],
  );

  const handleDeleteSuccess = useCallback(
    (deletedId: string, message: string) => {
      setDeletingHoliday(null);
      setSelectedOccurrence((prev) =>
        prev?.holiday.id === deletedId ? null : prev,
      );
      setLiveHolidays((prev) => prev.filter((item) => item.id !== deletedId));
      showToast("success", message);
      router.refresh();
    },
    [router, showToast],
  );

  const handleOfficialToggled = useCallback(
    (updatedHoliday: HolidayRecord, message: string) => {
      setLiveHolidays((prev) =>
        sortHolidays(
          prev.map((item) =>
            item.id === updatedHoliday.id ? updatedHoliday : item,
          ),
        ),
      );
      setSelectedOccurrence((prev) =>
        prev && prev.holiday.id === updatedHoliday.id
          ? { ...prev, holiday: updatedHoliday }
          : prev,
      );
      showToast("success", message);
      router.refresh();
    },
    [router, showToast],
  );

  const handleExportCsv = useCallback(() => {
    setExportMenuOpen(false);
    const list =
      filteredYearOccurrences.length > 0
        ? filteredYearOccurrences
        : allYearOccurrences;
    const csv = buildHolidaysCsv(list);
    triggerFileDownload(
      csv,
      `shl-holidays-${viewYear}.csv`,
      "text/csv;charset=utf-8",
    );
    showToast("success", `Exported ${list.length} holidays to CSV (${viewYear}).`);
  }, [allYearOccurrences, filteredYearOccurrences, showToast, viewYear]);

  const handleExportIcs = useCallback(() => {
    setExportMenuOpen(false);
    const list =
      filteredYearOccurrences.length > 0
        ? filteredYearOccurrences
        : allYearOccurrences;
    const ics = buildHolidaysIcs(list, organizationName, viewYear);
    triggerFileDownload(
      ics,
      `shl-holidays-${viewYear}.ics`,
      "text/calendar;charset=utf-8",
    );
    showToast(
      "success",
      `Downloaded shl-holidays-${viewYear}.ics for Google & Apple Calendar.`,
    );
  }, [
    allYearOccurrences,
    filteredYearOccurrences,
    organizationName,
    showToast,
    viewYear,
  ]);

  const handlePrint = useCallback(() => {
    setExportMenuOpen(false);
    window.print();
  }, []);

  return (
    <div
      className="shl-holiday-root relative min-h-screen overflow-x-clip"
      onMouseMove={handleRootMouseMove}
      ref={rootRef}
    >
      {/* Scoped pastel glass animations, cursor spotlight, and print rules */}
      <style>{`
        @keyframes shlOrbDriftA {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(20px, -14px, 0) scale(1.05); }
        }
        @keyframes shlOrbDriftB {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-16px, 16px, 0) scale(1.04); }
        }
        @keyframes shlMonthFade {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shlModalEnter {
          from { opacity: 0; transform: scale(0.965) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes shlToastSlide {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shlConfettiFall {
          0% { opacity: 1; transform: translateY(-10px) rotate(0deg); }
          85% { opacity: 0.95; }
          100% { opacity: 0; transform: translateY(240px) rotate(420deg); }
        }
        .shl-orb-a { animation: shlOrbDriftA 18s ease-in-out infinite; }
        .shl-orb-b { animation: shlOrbDriftB 22s ease-in-out infinite; }
        .shl-month-fade { animation: shlMonthFade 220ms cubic-bezier(0.22, 1, 0.36, 1); }
        .shl-modal-enter { animation: shlModalEnter 200ms cubic-bezier(0.22, 1, 0.36, 1); }
        .shl-toast-enter { animation: shlToastSlide 220ms cubic-bezier(0.22, 1, 0.36, 1); }
        .shl-confetti-piece { animation: shlConfettiFall 1250ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards; }
        .shl-cursor-glow {
          background: radial-gradient(
            520px circle at var(--cursor-x, 50%) var(--cursor-y, 20%),
            rgba(74, 167, 182, 0.11),
            rgba(40, 107, 133, 0.05) 38%,
            transparent 72%
          );
        }
        .shl-spotlight-card::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0;
          transition: opacity 220ms ease;
          background: radial-gradient(
            240px circle at var(--spot-x, 50%) var(--spot-y, 50%),
            rgba(255, 255, 255, 0.62),
            transparent 70%
          );
        }
        .shl-spotlight-card:hover::after {
          opacity: 1;
        }
        @media (hover: none), (pointer: coarse) {
          .shl-cursor-glow, .shl-spotlight-card::after { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .shl-orb-a, .shl-orb-b, .shl-month-fade, .shl-modal-enter, .shl-toast-enter {
            animation: none !important;
          }
          .shl-confetti-layer, .shl-cursor-glow { display: none !important; }
        }
        @media print {
          aside, nav, .shl-no-print, .shl-orb-a, .shl-orb-b, .shl-cursor-glow { display: none !important; }
          .shl-holiday-root { background: #ffffff !important; }
          main { max-width: 100% !important; padding: 0 !important; }
        }
      `}</style>

      {/* Oceanic Midnight Navy + Ocean Teal + Aqua + Ice Blue + Soft Mint Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-[linear-gradient(152deg,#EAF9F6_0%,#F4FCFB_34%,#E2F4F6_68%,#D7EFF2_100%)]"
      >
        <div className="shl-orb-a absolute -left-24 top-4 h-[430px] w-[430px] rounded-full bg-gradient-to-br from-[#4AA7B6]/26 via-[#A6DDE0]/24 to-[#EAF9F6]/16 blur-3xl" />
        <div className="shl-orb-b absolute -right-24 top-20 h-[450px] w-[450px] rounded-full bg-gradient-to-br from-[#286B85]/18 via-[#4AA7B6]/20 to-[#A6DDE0]/22 blur-3xl" />
        <div className="shl-orb-a absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-gradient-to-tr from-[#A6DDE0]/30 via-[#EAF9F6]/22 to-[#4AA7B6]/18 blur-3xl" />
        {/* Delicate floating liquid-glass rings */}
        <div className="shl-orb-b absolute right-[12%] top-[14%] hidden size-40 rounded-full border border-[#A6DDE0]/60 bg-white/20 backdrop-blur-xs xl:block" />
        <div className="shl-orb-a absolute bottom-[18%] left-[6%] hidden size-28 rounded-full border border-[#4AA7B6]/35 bg-[#EAF9F6]/25 backdrop-blur-xs xl:block" />
      </div>

      {/* Subtle Cursor-Following Spotlight */}
      <div
        aria-hidden="true"
        className="shl-cursor-glow pointer-events-none absolute inset-0 -z-10"
      />

      {/* Sparing Festive Confetti on Add */}
      <ConfettiBurst
        burstKey={confettiKey}
        onComplete={() => setConfettiKey(0)}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-9">
        {/* Executive Header (z-30 ensures Export menu renders above stats cards) */}
        <header className="relative z-30 overflow-visible rounded-3xl border border-[#A6DDE0]/65 bg-gradient-to-br from-white/88 via-white/80 to-[#EAF9F6]/85 p-5 shadow-[0_18px_52px_-24px_rgba(17,29,45,0.22),inset_0_1px_0_rgba(255,255,255,0.96)] ring-1 ring-[#111D2D]/[0.045] backdrop-blur-2xl sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-wide text-[#286B85]">
                  HRM / Holiday Calendar
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A6DDE0]/70 bg-[#EAF9F6]/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#193B54]">
                  <Globe2 size={10} className="text-[#286B85]" />
                  India · {timezone}
                </span>
                {permissions.mode === "authenticated-member" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#A6DDE0]/70 bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#193B54]">
                    <ShieldCheck size={10} className="text-[#286B85]" />
                    View only
                  </span>
                )}
              </div>

              <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.04em] text-[#111D2D] sm:text-[32px]">
                Holiday Calendar
              </h1>
              <p className="mt-1 text-sm text-[#436070]">
                Plan, manage and explore national, festival, company and
                state-wise optional holidays across India.
              </p>
            </div>

            {/* Header Controls */}
            <div className="shl-no-print flex flex-wrap items-center gap-2">
              <label className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#A6DDE0]/75 bg-white/90 px-3.5 text-xs font-medium text-[#286B85] shadow-xs transition focus-within:border-[#286B85] focus-within:ring-4 focus-within:ring-[#4AA7B6]/20">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4c6b7a]">
                  Year
                </span>
                <select
                  aria-label="Select calendar year"
                  className="cursor-pointer bg-transparent pr-1 text-sm font-semibold tabular-nums text-[#111D2D] outline-none"
                  onChange={(event) => navigateToYear(Number(event.target.value))}
                  value={viewYear}
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-[#A6DDE0]/75 bg-white/90 px-3.5 text-xs font-semibold text-[#193B54] shadow-xs transition-all duration-150 hover:-translate-y-px hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
                onClick={() => setStateModalOpen(true)}
                type="button"
              >
                <MapPin size={14} className="text-[#286B85]" />
                <span>State Holidays</span>
              </button>

              <div className="relative" ref={exportMenuRef}>
                <button
                  aria-expanded={exportMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#A6DDE0]/75 bg-white/90 px-3.5 text-xs font-semibold text-[#193B54] shadow-xs transition-all duration-150 hover:-translate-y-px hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                  type="button"
                >
                  <Download size={14} className="text-[#286B85]" />
                  <span>Export</span>
                  <ChevronDown
                    size={13}
                    className={`text-[#4c6b7a] transition-transform duration-150 ${
                      exportMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {exportMenuOpen && (
                  <div
                    className="shl-modal-enter absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[#A6DDE0]/80 bg-white/96 p-1.5 shadow-[0_20px_48px_-16px_rgba(17,29,45,0.28)] ring-1 ring-[#111D2D]/[0.06] backdrop-blur-2xl"
                    role="menu"
                  >
                    <button
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#111D2D] transition hover:bg-[#EAF9F6] hover:text-[#193B54]"
                      onClick={handleExportCsv}
                      role="menuitem"
                      type="button"
                    >
                      <FileSpreadsheet size={15} className="text-teal-600" />
                      <div>
                        <p className="font-semibold">Export to CSV</p>
                        <p className="text-[10px] text-[#4c6b7a]">
                          {viewYear} holiday spreadsheet
                        </p>
                      </div>
                    </button>

                    <button
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#111D2D] transition hover:bg-[#EAF9F6] hover:text-[#193B54]"
                      onClick={handleExportIcs}
                      role="menuitem"
                      type="button"
                    >
                      <CalendarPlus size={15} className="text-[#286B85]" />
                      <div>
                        <p className="font-semibold">Download ICS (.ics)</p>
                        <p className="text-[10px] text-[#4c6b7a]">
                          Google Calendar &amp; Apple Calendar
                        </p>
                      </div>
                    </button>

                    <div className="my-1 h-px bg-[#A6DDE0]/40" />

                    <button
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#111D2D] transition hover:bg-[#EAF9F6] hover:text-[#193B54]"
                      onClick={handlePrint}
                      role="menuitem"
                      type="button"
                    >
                      <Printer size={15} className="text-[#193B54]" />
                      <div>
                        <p className="font-semibold">Print Calendar</p>
                        <p className="text-[10px] text-[#4c6b7a]">
                          Print-friendly annual view
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {permissions.canManage && (
                <button
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-4 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(25,59,84,0.62),inset_0_1px_0_rgba(166,221,224,0.35)] transition-all duration-150 hover:-translate-y-px hover:from-[#307c99] hover:to-[#1d4563] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4AA7B6]/60 focus-visible:ring-offset-2"
                  onClick={() => openCreateForm()}
                  type="button"
                >
                  <Plus size={15} strokeWidth={2.3} />
                  <span>Add Holiday</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Animated Toast */}
        {toast && (
          <div
            aria-live="polite"
            className={`shl-toast-enter shl-no-print mt-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs shadow-md backdrop-blur-xl ${
              toast.tone === "error"
                ? "border-red-200 bg-red-50/92 text-red-900"
                : toast.tone === "warning"
                  ? "border-amber-300/75 bg-amber-50/90 text-amber-950"
                  : "border-emerald-200/85 bg-emerald-50/90 text-emerald-950"
            }`}
            key={toast.id}
            role="status"
          >
            <div className="flex items-center gap-2.5">
              {toast.tone === "success" ? (
                <CheckCircle2
                  className="shrink-0 text-emerald-600"
                  size={16}
                />
              ) : (
                <Info
                  className={`shrink-0 ${
                    toast.tone === "error" ? "text-red-600" : "text-amber-700"
                  }`}
                  size={16}
                />
              )}
              <p className="font-semibold">{toast.message}</p>
            </div>
            <button
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
              onClick={() => setToast(null)}
              type="button"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* 4 Essential Statistics Cards */}
        <div className="mt-5">
          <HolidayStatsCards
            nationalCount={stats.national}
            onSelectCategory={setSelectedCategory}
            onSelectPolicy={setSelectedPolicy}
            optionalCount={stats.optional}
            selectedCategory={selectedCategory}
            selectedPolicy={selectedPolicy}
            totalCount={stats.total}
            upcomingCount={stats.upcoming}
            year={viewYear}
          />
        </div>

        {/* Search & Multi-Facet Filters */}
        <div className="mt-5">
          <HolidayFilters
            hasActiveFilters={hasActiveFilters}
            onCategoryChange={setSelectedCategory}
            onClearFilters={handleClearFilters}
            onMonthFilterChange={handleMonthFilterChange}
            onPolicyChange={setSelectedPolicy}
            onRegionChange={setSelectedRegion}
            onSearchChange={setSearchQuery}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            selectedMonthFilter={selectedMonthFilter}
            selectedPolicy={selectedPolicy}
            selectedRegion={selectedRegion}
          />
        </div>

        {/* Interactive Calendar / List Hero Section */}
        <section className="mt-5 overflow-visible rounded-3xl border border-[#A6DDE0]/65 bg-white/80 shadow-[0_24px_60px_-28px_rgba(17,29,45,0.24),inset_0_1px_0_rgba(255,255,255,0.96)] ring-1 ring-[#111D2D]/[0.045] backdrop-blur-2xl">
          <CalendarHeader
            displayMode={displayMode}
            isCurrentMonthView={isCurrentMonthView}
            isLoadingYear={isLoadingYear}
            month={viewMonth}
            monthHolidayCount={monthOccurrences.length}
            onDisplayModeChange={setDisplayMode}
            onNextMonth={handleNextMonth}
            onNextYear={handleNextYear}
            onPrevMonth={handlePrevMonth}
            onPrevYear={handlePrevYear}
            onSelectMonth={handleSelectMonth}
            onToday={handleToday}
            year={viewYear}
            yearHolidayCount={filteredYearOccurrences.length}
          />

          <CalendarGrid
            canManage={permissions.canManage}
            cells={monthCells}
            displayMode={displayMode}
            month={viewMonth}
            monthOccurrences={monthOccurrences}
            occurrencesByDate={occurrencesByDate}
            onAddOnDate={openCreateForm}
            onDeleteOccurrence={openDeleteDialog}
            onEditOccurrence={openEditForm}
            onSelectOccurrence={setSelectedOccurrence}
            transitionKey={`${viewYear}-${viewMonth}`}
            year={viewYear}
          />

          {/* Accessible Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-[#A6DDE0]/45 bg-[#EAF9F6]/55 px-5 py-3.5 text-[11px] text-[#355666] sm:px-6">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {HOLIDAY_CATEGORIES.map((category) => {
                const meta = HOLIDAY_CATEGORY_META[category];
                return (
                  <span
                    className="inline-flex items-center gap-1.5 font-medium"
                    key={category}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-full ${meta.dotClass}`}
                    />
                    {meta.fullLabel}
                  </span>
                );
              })}
            </div>
            <span className="shl-no-print text-[#7c8396]">
              {permissions.canManage
                ? "Hover for preview · Click holiday for details · Click empty date to add"
                : "Hover for preview · Click any holiday to view details"}
            </span>
          </div>
        </section>

        {/* Below Calendar: Next 3 Upcoming Holidays + Annual Overview & Long Weekends */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <UpcomingHolidays
            items={stats.upcomingList}
            onSelectOccurrence={setSelectedOccurrence}
            onViewAll={() => setAllDrawerOpen(true)}
            totalCount={filteredYearOccurrences.length}
          />

          <YearlyOverview
            activeMonth={viewMonth}
            longWeekends={stats.longWeekends}
            onSelectMonth={handleSelectMonth}
            onSelectOccurrence={setSelectedOccurrence}
            summaryCounts={{
              total: stats.total,
              national: stats.national,
              optional: stats.optional,
              company: stats.company,
            }}
            year={viewYear}
            yearOccurrences={filteredYearOccurrences}
          />
        </div>
      </main>

      {/* Complete Searchable Holiday Directory Drawer */}
      <AllHolidaysDrawer
        canManage={permissions.canManage}
        isOpen={allDrawerOpen}
        occurrences={filteredYearOccurrences}
        onClose={() => setAllDrawerOpen(false)}
        onDeleteOccurrence={openDeleteDialog}
        onEditOccurrence={openEditForm}
        onSelectOccurrence={setSelectedOccurrence}
        year={viewYear}
      />

      {/* State & UT Optional Holidays Explorer */}
      <StateHolidaysModal
        canManage={permissions.canManage}
        existingHolidays={liveHolidays}
        isOpen={stateModalOpen}
        onClose={() => setStateModalOpen(false)}
        onHolidayAdded={handleStateHolidayAdded}
        year={viewYear}
      />

      {/* Holiday Details Modal */}
      <HolidayDetailsModal
        canManage={permissions.canManage}
        occurrence={selectedOccurrence}
        onClose={() => setSelectedOccurrence(null)}
        onDelete={openDeleteDialog}
        onEdit={openEditForm}
        onOfficialToggled={handleOfficialToggled}
      />

      {/* Smart Add / Edit Holiday Modal */}
      <HolidayFormModal
        defaultDate={formState.defaultDate}
        editingHoliday={formState.editing}
        existingHolidays={liveHolidays}
        isOpen={formState.open}
        key={formState.key}
        onClose={() =>
          setFormState((prev) => ({ ...prev, open: false, editing: null }))
        }
        onSuccess={handleFormSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteHolidayDialog
        holiday={deletingHoliday}
        key={deletingHoliday?.id ?? "delete-closed"}
        onClose={() => setDeletingHoliday(null)}
        onDeleted={handleDeleteSuccess}
      />
    </div>
  );
}
