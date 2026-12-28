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
  const directoryRef = useRef<HTMLElement>(null);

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
    selectedType,
    selectedStatus,
    sortBy,
  ]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedDepartmentId("all");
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
    <div className="relative min-h-screen overflow-x-clip bg-[#f7f8fc]">
      {/* Scoped subtle ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top_left,_rgba(81,78,213,0.08),_transparent_55%),radial-gradient(ellipse_at_top_right,_rgba(14,165,233,0.06),_transparent_50%)]"
      />

      <main className="relative mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        {/* Page Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium text-[#7b8190]">
                HRM / Employees · {organizationName}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#e3e6f0] bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#5c6273]">
                <ShieldCheck size={12} className="text-[#514ed5]" />
                {permissions.canManage ? "HR / Admin Access" : "Directory View"}
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#1a1d27] sm:text-[28px]">
              Employee Management
            </h1>
            <p className="mt-1 text-sm text-[#6f7585]">
              Manage employee profiles, interns, reporting lines, and workforce
              records across your organization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dfe2ec] bg-white px-3.5 text-xs font-semibold text-[#343947] shadow-2xs transition hover:border-[#cfd4e2] hover:bg-[#fafbfd] disabled:opacity-50"
              disabled={filteredEmployees.length === 0}
              onClick={handleExportCsv}
              type="button"
            >
              <Download size={14} className="text-[#646a78]" />
              Export CSV
            </button>

            <button
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dfe2ec] bg-white px-3.5 text-xs font-semibold text-[#343947] shadow-2xs transition hover:border-[#514ed5]/35 hover:text-[#514ed5]"
              onClick={handleJumpToDirectory}
              type="button"
            >
              <Users size={14} className="text-[#646a78]" />
              View All
            </button>

            {permissions.canManage ? (
              <button
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#514ed5] px-4 text-xs font-semibold text-white shadow-sm shadow-[#514ed5]/25 transition hover:bg-[#4340be] active:scale-[0.99]"
                onClick={handleOpenAdd}
                type="button"
              >
                <UserPlus size={15} />
                Add Employee
              </button>
            ) : null}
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
          className="overflow-hidden rounded-2xl border border-[#e7e9f0] bg-white shadow-[0_2px_8px_-2px_rgba(16,24,40,0.05)]"
          ref={directoryRef}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceef4] px-4 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-[#1e222e]">
                Employee Directory
              </h2>
              <p className="text-xs text-[#7c8291]">
                Click any employee to view full profile details and reporting
                structure.
              </p>
            </div>
            {permissions.canManage ? (
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#514ed5]/25 bg-[#f4f3ff] px-3 text-xs font-semibold text-[#514ed5] transition hover:bg-[#eceaff]"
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
            filteredCount={filteredEmployees.length}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            onDepartmentChange={(val) => {
              setSelectedDepartmentId(val);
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