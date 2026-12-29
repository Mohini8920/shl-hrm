"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  EmployeeDepartmentOption,
  EmployeeDesignationOption,
  EmployeePermissions,
  EmployeeRecord,
  EmployeeStatus,
  EmploymentType,
} from "@/lib/employees/types";
import {
  buildEmployeesCsv,
  computeEmployeeDashboardMetrics,
} from "@/lib/employees/utils";
import { EmployeeCredentialsCard } from "@/app/(workspace)/employees/employee-credentials-card";
import { DeleteEmployeeDialog } from "./delete-employee-dialog";
import { EmployeeDashboardOverview } from "./employee-dashboard-overview";
import { EmployeeDetailsDrawer } from "./employee-details-drawer";
import { EmployeeDirectory } from "./employee-directory";
import {
  EmployeeFiltersBar,
  type DirectoryViewMode,
  type EmployeeSortOption,
} from "./employee-filters-bar";
import { EmployeeFormModal } from "./employee-form-modal";

interface EmployeeManagementModuleProps {
  employees: EmployeeRecord[];
  departments: EmployeeDepartmentOption[];
  designations: EmployeeDesignationOption[];
  hasExtendedProfileColumns: boolean;
  organizationName: string;
  todayIso: string;
  permissions: EmployeePermissions;
}

interface ToastState {
  id: number;
  message: string;
}

interface GeneratedCredentials {
  email: string;
  password: string;
}

function recomputeReportingRelations(list: EmployeeRecord[]): EmployeeRecord[] {
  const byId = new Map(list.map((e) => [e.id, e]));
  const reportCounts = new Map<string, number>();
  for (const emp of list) {
    if (emp.manager_id) {
      reportCounts.set(
        emp.manager_id,
        (reportCounts.get(emp.manager_id) ?? 0) + 1,
      );
    }
  }
  return list.map((emp) => {
    const mgr = emp.manager_id ? byId.get(emp.manager_id) : undefined;
    return {
      ...emp,
      manager_name: mgr ? mgr.full_name : null,
      manager_code: mgr ? mgr.employee_code : null,
      direct_reports_count: reportCounts.get(emp.id) ?? 0,
    };
  });
}

export function EmployeeManagementModule({
  employees: serverEmployees,
  departments,
  designations,
  hasExtendedProfileColumns,
  organizationName,
  todayIso,
  permissions,
}: EmployeeManagementModuleProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const directoryRef = useRef<HTMLElement>(null);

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
      el.style.setProperty("--emp-cursor-x", `${event.clientX - rect.left}px`);
      el.style.setProperty("--emp-cursor-y", `${event.clientY - rect.top}px`);
    },
    [],
  );

  const [liveEmployees, setLiveEmployees] = useState<EmployeeRecord[]>(
    () => serverEmployees,
  );
  const serverSignature = useMemo(
    () =>
      serverEmployees
        .map(
          (e) =>
            `${e.id}:${e.updated_at}:${e.employee_code}:${e.full_name}:${e.email ?? ""}:${e.phone ?? ""}:${e.hire_date ?? ""}:${e.status}:${e.employment_type}:${e.department_id ?? ""}:${e.designation_id ?? ""}:${e.manager_id ?? ""}:${e.work_location ?? ""}:${e.address ?? ""}:${e.notes ?? ""}`,
        )
        .join("|"),
    [serverEmployees],
  );
  const [syncedSignature, setSyncedSignature] = useState(serverSignature);
  if (serverSignature !== syncedSignature) {
    setSyncedSignature(serverSignature);
    setLiveEmployees(serverEmployees);
  }

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("all");
  const [selectedDesignationId, setSelectedDesignationId] = useState("all");
  const [selectedType, setSelectedType] = useState<"all" | EmploymentType>(
    "all",
  );
  const [selectedStatus, setSelectedStatus] = useState<"all" | EmployeeStatus>(
    "all",
  );
  const [sortBy, setSortBy] = useState<EmployeeSortOption>("newest");
  const [viewMode, setViewMode] = useState<DirectoryViewMode>("table");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals & Drawers
  const [viewingEmployeeId, setViewingEmployeeId] = useState<string | null>(
    null,
  );
  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    editing: EmployeeRecord | null;
    key: number;
  }>({ open: false, editing: null, key: 0 });
  const [deletingEmployee, setDeletingEmployee] =
    useState<EmployeeRecord | null>(null);
  const [createdCredentials, setCreatedCredentials] =
    useState<GeneratedCredentials | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
  }, []);

  const viewingEmployee = useMemo(
    () =>
      viewingEmployeeId
        ? (liveEmployees.find((e) => e.id === viewingEmployeeId) ?? null)
        : null,
    [liveEmployees, viewingEmployeeId],
  );

  const metrics = useMemo(
    () => computeEmployeeDashboardMetrics(liveEmployees),
    [liveEmployees],
  );

  const activeDepartmentName = useMemo(() => {
    if (selectedDepartmentId === "all") return null;
    if (selectedDepartmentId === "unassigned") return "Unassigned";
    return (
      departments.find((d) => d.id === selectedDepartmentId)?.name ?? null
    );
  }, [selectedDepartmentId, departments]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedDepartmentId !== "all" ||
    selectedDesignationId !== "all" ||
    selectedType !== "all" ||
    selectedStatus !== "all";

  const filteredEmployees = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const list = liveEmployees.filter((emp) => {
      if (selectedDepartmentId === "unassigned") {
        if (emp.department_id !== null) return false;
      } else if (
        selectedDepartmentId !== "all" &&
        emp.department_id !== selectedDepartmentId
      ) {
        return false;
      }

      if (selectedDesignationId === "unassigned") {
        if (emp.designation_id !== null) return false;
      } else if (
        selectedDesignationId !== "all" &&
        emp.designation_id !== selectedDesignationId
      ) {
        return false;
      }

      if (selectedType !== "all" && emp.employment_type !== selectedType) {
        return false;
      }

      if (selectedStatus !== "all" && emp.status !== selectedStatus) {
        return false;
      }

      if (needle) {
        const haystack = [
          emp.full_name,
          emp.employee_code,
          emp.email ?? "",
          emp.phone ?? "",
          emp.department_name ?? "",
          emp.designation_title ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case "name_asc":
          return a.full_name.localeCompare(b.full_name);
        case "name_desc":
          return b.full_name.localeCompare(a.full_name);
        case "hire_newest":
          return (b.hire_date ?? "").localeCompare(a.hire_date ?? "");
        case "hire_oldest":
          return (a.hire_date ?? "9999-99-99").localeCompare(
            b.hire_date ?? "9999-99-99",
          );
        case "code_asc":
          return a.employee_code.localeCompare(b.employee_code, undefined, {
            numeric: true,
          });
        case "newest":
        default:
          return b.created_at.localeCompare(a.created_at);
      }
    });

    return sorted;
  }, [
    liveEmployees,
    searchQuery,
    selectedDepartmentId,
    selectedDesignationId,
    selectedType,
    selectedStatus,
    sortBy,
  ]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedDepartmentId("all");
    setSelectedDesignationId("all");
    setSelectedType("all");
    setSelectedStatus("all");
    setPage(1);
  }, []);

  const handleQuickFilterDepartmentName = useCallback(
    (deptName: string) => {
      if (deptName === "Unassigned") {
        setSelectedDepartmentId((prev) =>
          prev === "unassigned" ? "all" : "unassigned",
        );
      } else {
        const match = departments.find((d) => d.name === deptName);
        if (match) {
          setSelectedDepartmentId((prev) =>
            prev === match.id ? "all" : match.id,
          );
        }
      }
      setPage(1);
      directoryRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    },
    [departments],
  );

  const handleJumpToDirectory = useCallback(() => {
    directoryRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const handleOpenAdd = useCallback(() => {
    setFormModalState((prev) => ({
      open: true,
      editing: null,
      key: prev.key + 1,
    }));
  }, []);

  const handleOpenEdit = useCallback((employee: EmployeeRecord) => {
    setFormModalState((prev) => ({
      open: true,
      editing: employee,
      key: prev.key + 1,
    }));
  }, []);

  const handleCloseForm = useCallback(() => {
    setFormModalState((prev) => ({ ...prev, open: false }));
  }, []);

  const handleEmployeeSaved = useCallback(
    (
      saved: EmployeeRecord,
      message: string,
      isEdit: boolean,
      credentials?: GeneratedCredentials,
    ) => {
      setLiveEmployees((prev) => {
        const next = isEdit
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev.filter((item) => item.id !== saved.id)];
        return recomputeReportingRelations(next);
      });
      if (!isEdit && credentials) {
        setCreatedCredentials(credentials);
      }
      showToast(message);
      router.refresh();
    },
    [router, showToast],
  );

  const handleEmployeeDeleted = useCallback(
    (deletedId: string, message: string) => {
      setLiveEmployees((prev) =>
        recomputeReportingRelations(prev.filter((e) => e.id !== deletedId)),
      );
      setViewingEmployeeId((prev) => (prev === deletedId ? null : prev));
      showToast(message);
      router.refresh();
    },
    [router, showToast],
  );

  const handleExportCsv = useCallback(() => {
    const csv = buildEmployeesCsv(filteredEmployees);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `shl-employees-${todayIso}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(
      `Exported ${filteredEmployees.length} employee ${filteredEmployees.length === 1 ? "record" : "records"} to CSV.`,
    );
  }, [filteredEmployees, todayIso, showToast]);

  return (
    <div
      className="shl-emp-root relative min-h-screen overflow-x-clip"
      onMouseMove={handleRootMouseMove}
      ref={rootRef}
    >
      <style>{`
        @keyframes shlEmpOrbA {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(18px, -12px, 0) scale(1.04); }
        }
        @keyframes shlEmpOrbB {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-16px, 14px, 0) scale(1.05); }
        }
        .shl-emp-orb-a { animation: shlEmpOrbA 18s ease-in-out infinite; }
        .shl-emp-orb-b { animation: shlEmpOrbB 22s ease-in-out infinite; }
        .shl-emp-cursor-glow {
          background: radial-gradient(
            540px circle at var(--emp-cursor-x, 50%) var(--emp-cursor-y, 18%),
            rgba(74, 167, 182, 0.11),
            rgba(40, 107, 133, 0.05) 38%,
            transparent 72%
          );
        }
        @media (hover: none), (pointer: coarse) {
          .shl-emp-cursor-glow { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .shl-emp-orb-a, .shl-emp-orb-b { animation: none !important; }
          .shl-emp-cursor-glow { display: none !important; }
        }
      `}</style>

      {/* Scoped Oceanic Liquid Glass Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-[linear-gradient(155deg,#EAF9F6_0%,#F4FCFB_38%,#E3F4F6_72%,#D8EFF3_100%)]"
      >
        <div className="shl-emp-orb-a absolute -left-24 top-0 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-[#286B85]/18 via-[#4AA7B6]/20 to-[#A6DDE0]/18 blur-3xl" />
        <div className="shl-emp-orb-b absolute -right-24 top-24 h-[440px] w-[440px] rounded-full bg-gradient-to-br from-[#4AA7B6]/24 via-[#A6DDE0]/24 to-[#EAF9F6]/20 blur-3xl" />
        <div className="shl-emp-orb-a absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-gradient-to-tr from-[#A6DDE0]/26 via-[#EAF9F6]/22 to-[#286B85]/12 blur-3xl" />
      </div>

      {/* Subtle Cursor-Responsive Aqua Spotlight */}
      <div
        aria-hidden="true"
        className="shl-emp-cursor-glow pointer-events-none absolute inset-0 -z-10"
      />

      <main className="relative mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        {/* Executive Frosted-Glass Page Header */}
        <header className="relative overflow-hidden rounded-3xl border border-[#A6DDE0]/65 bg-gradient-to-br from-[#111D2D] via-[#193B54] to-[#286B85] p-5 text-white shadow-[0_22px_54px_-24px_rgba(17,29,45,0.52)] sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-[#4AA7B6]/25 blur-3xl"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold tracking-wide text-[#A6DDE0]">
                  HRM / Employees · {organizationName}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A6DDE0]/35 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#EAF9F6] backdrop-blur-md">
                  <ShieldCheck size={12} className="text-[#A6DDE0]" />
                  {permissions.canManage ? "HR / Admin Access" : "Directory View"}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[30px]">
                Employee Management
              </h1>
              <p className="mt-1 text-sm text-[#A6DDE0]/90">
                Manage employee profiles, interns, reporting lines, and workforce
                records across your organization.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#A6DDE0]/35 bg-white/12 px-3.5 text-xs font-semibold text-[#EAF9F6] backdrop-blur-md transition hover:bg-white/20 disabled:opacity-50"
                disabled={filteredEmployees.length === 0}
                onClick={handleExportCsv}
                type="button"
              >
                <Download size={14} className="text-[#A6DDE0]" />
                Export CSV
              </button>

              <button
                className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#A6DDE0]/35 bg-white/12 px-3.5 text-xs font-semibold text-[#EAF9F6] backdrop-blur-md transition hover:bg-white/20"
                onClick={handleJumpToDirectory}
                type="button"
              >
                <Users size={14} className="text-[#A6DDE0]" />
                View All
              </button>

              {permissions.canManage ? (
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-2xl bg-gradient-to-b from-[#4AA7B6] to-[#286B85] px-4 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(234,249,246,0.4)] transition hover:-translate-y-px hover:brightness-110 active:translate-y-0"
                  onClick={handleOpenAdd}
                  type="button"
                >
                  <UserPlus size={15} />
                  Add Employee
                </button>
              ) : null}
            </div>
          </div>
        </header>

        {/* Dashboard Overview: KPIs, Workforce Distribution, Recent Activity */}
        <EmployeeDashboardOverview
          activeDepartmentName={activeDepartmentName}
          activeStatusFilter={selectedStatus}
          activeTypeFilter={selectedType}
          metrics={metrics}
          onJumpToDirectory={handleJumpToDirectory}
          onQuickFilterDepartmentName={handleQuickFilterDepartmentName}
          onQuickFilterStatus={(val) => {
            setSelectedStatus(val);
            setPage(1);
          }}
          onQuickFilterType={(val) => {
            setSelectedType(val);
            setPage(1);
          }}
          onSelectEmployee={(emp) => setViewingEmployeeId(emp.id)}
        />

        {/* Employee Directory Card */}
        <section
          aria-label="Employee directory"
          className="overflow-hidden rounded-3xl border border-[#A6DDE0]/60 bg-white/85 shadow-[0_20px_50px_-24px_rgba(17,29,45,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl"
          ref={directoryRef}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6]/80 via-white/90 to-[#A6DDE0]/20 px-4 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-[#111D2D]">
                Employee Directory
              </h2>
              <p className="text-xs text-[#4c6b7a]">
                Click any employee to view full profile details and reporting
                structure.
              </p>
            </div>
            {permissions.canManage ? (
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#286B85]/25 bg-[#EAF9F6] px-3 text-xs font-semibold text-[#193B54] transition hover:border-[#4AA7B6] hover:bg-[#A6DDE0]/35"
                onClick={handleOpenAdd}
                type="button"
              >
                <UserPlus size={14} />
                New Record
              </button>
            ) : null}
          </div>

          <EmployeeFiltersBar
            departments={departments}
            designations={designations}
            filteredCount={filteredEmployees.length}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            onDepartmentChange={(val) => {
              setSelectedDepartmentId(val);
              setPage(1);
            }}
            onDesignationChange={(val) => {
              setSelectedDesignationId(val);
              setPage(1);
            }}
            onSearchChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            onSortChange={(val) => {
              setSortBy(val);
              setPage(1);
            }}
            onStatusChange={(val) => {
              setSelectedStatus(val);
              setPage(1);
            }}
            onTypeChange={(val) => {
              setSelectedType(val);
              setPage(1);
            }}
            onViewModeChange={setViewMode}
            searchQuery={searchQuery}
            selectedDepartmentId={selectedDepartmentId}
            selectedDesignationId={selectedDesignationId}
            selectedStatus={selectedStatus}
            selectedType={selectedType}
            sortBy={sortBy}
            totalCount={liveEmployees.length}
            viewMode={viewMode}
          />

          <EmployeeDirectory
            canManage={permissions.canManage}
            employees={filteredEmployees}
            onAddEmployee={handleOpenAdd}
            onClearFilters={handleClearFilters}
            onDeleteEmployee={(emp) => setDeletingEmployee(emp)}
            onEditEmployee={handleOpenEdit}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            onViewEmployee={(emp) => setViewingEmployeeId(emp.id)}
            page={page}
            pageSize={pageSize}
            totalUnfilteredCount={liveEmployees.length}
            viewMode={viewMode}
          />
        </section>
      </main>

      {/* Profile Slide-Over Drawer */}
      <EmployeeDetailsDrawer
        allEmployees={liveEmployees}
        canManage={permissions.canManage}
        employee={viewingEmployee}
        onClose={() => setViewingEmployeeId(null)}
        onDelete={(emp) => setDeletingEmployee(emp)}
        onEdit={(emp) => handleOpenEdit(emp)}
        onSelectEmployee={(emp) => setViewingEmployeeId(emp.id)}
        todayIso={todayIso}
      />

      {/* Add / Edit Employee Modal (keyed so state cleanly resets per open/record) */}
      <EmployeeFormModal
        key={`${formModalState.editing?.id ?? "new"}-${formModalState.editing?.updated_at ?? ""}-${formModalState.key}`}
        allEmployees={liveEmployees}
        departments={departments}
        designations={designations}
        editingEmployee={formModalState.editing}
        hasExtendedProfileColumns={hasExtendedProfileColumns}
        onClose={handleCloseForm}
        onSaved={handleEmployeeSaved}
        open={formModalState.open}
      />

      {/* One-Time Employee Login Credentials Modal */}
      {createdCredentials ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-2 shadow-2xl">
            <EmployeeCredentialsCard
              email={createdCredentials.email}
              password={createdCredentials.password}
              onDone={() => setCreatedCredentials(null)}
            />
          </div>
        </div>
      ) : null}

      {/* Delete Confirmation Dialog */}
      <DeleteEmployeeDialog
        key={deletingEmployee?.id ?? "delete-none"}
        employee={deletingEmployee}
        onClose={() => setDeletingEmployee(null)}
        onDeleted={handleEmployeeDeleted}
      />

      {/* Animated Toast Notification */}
      {toast ? (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-emerald-200 bg-white/95 px-4 py-3 text-xs font-medium text-[#1e222e] shadow-xl backdrop-blur-md ring-1 ring-black/5"
          role="status"
        >
          <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
          <span className="leading-4">{toast.message}</span>
          <button
            aria-label="Dismiss notification"
            className="ml-1 rounded-md p-0.5 text-[#858a97] hover:bg-slate-100 hover:text-[#1e222e]"
            onClick={() => setToast(null)}
            type="button"
          >
            <X size={13} />
          </button>
        </div>
      ) : null}
    </div>
  );
}