"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Plus,
  Search,
  X,
  CheckCircle,
  Star,
  UsersRound,
} from "lucide-react";

import PerformanceStats from "./performance-stats";
import EmployeeScorecard from "./employee-scorecard";
import PerformanceChart from "./performance-chart";
import ReviewForm from "./review-form";
import ReviewTable from "./review-table";

import {
  DEMO_PERFORMANCE_EMPLOYEES,
  RATING_CRITERIA,
  type PerformanceReview,
  type PerformanceReviewInput,
} from "@/lib/hrm/performance-types";

import {
  calculateOverallRating,
  calculatePerformanceSummary,
  buildEmployeePerformance,
} from "@/lib/hrm/performance-utils";

import {
  createDemoPerformanceTasks,
} from "@/lib/hrm/performance-demo";
import {
  createPerformanceReview,
  updatePerformanceReview,
  deletePerformanceReview,
  finalizePerformanceReview,
} from "@/app/(workspace)/performance/actions";
import type {
  PerformanceEmployee,
  PerformanceMode,
} from "@/lib/hrm/performance-types";
import type {
  PerformanceReviewWithPermissions,
} from "@/lib/hrm/performance-data-types";
import type { Task } from "@/lib/hrm/task-types";

interface PerformanceDashboardProps {
  today: string;
  mode: PerformanceMode;
  initialEmployees?: PerformanceEmployee[];
  initialTasks?: Task[];
  initialReviews?: PerformanceReviewWithPermissions[];
  activeEmployeeIds?: string[];
  limitation?: string | null;
}

export default function PerformanceDashboard({
  today,
  mode,
  initialEmployees,
  initialTasks,
  initialReviews,
  activeEmployeeIds = [],
  limitation,
}: PerformanceDashboardProps) {
  const router = useRouter();
  const isDatabaseMode = mode === "database";

  const employees =
    isDatabaseMode
      ? initialEmployees ?? []
      : DEMO_PERFORMANCE_EMPLOYEES;

  const tasks =
    isDatabaseMode
      ? initialTasks ?? []
      : createDemoPerformanceTasks(today);

  const [demoReviews, setDemoReviews] =
    useState<PerformanceReview[]>([]);

  const reviews =
    isDatabaseMode
      ? initialReviews ?? []
      : demoReviews;

  const [search, setSearch] = useState("");

  const [department, setDepartment] =
    useState("All");

  const [reviewStatus, setReviewStatus] =
    useState("All");

  const [showForm, setShowForm] =
    useState(false);

  const [selectedEmployeeId, setSelectedEmployeeId] =
    useState("");

  const [editingReview, setEditingReview] =
    useState<PerformanceReview | undefined>();

  const [viewingReview, setViewingReview] =
    useState<PerformanceReview | null>(null);

  const [success, setSuccess] = useState("");

  const departments = [
    "All",
    ...new Set(
      employees.map((employee) => employee.department)
    ),
  ];

  const filteredEmployees = employees.filter(
    (employee) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        employee.fullName.toLowerCase().includes(query) ||
        employee.employeeCode.toLowerCase().includes(query) ||
        employee.designation.toLowerCase().includes(query);

      const matchesDepartment =
        department === "All" ||
        employee.department === department;

      return matchesSearch && matchesDepartment;
    }
  );

  const employeeIds = new Set(
    filteredEmployees.map((employee) => employee.id)
  );

  const filteredTasks = tasks.filter(
    (task) =>
      task.employeeId &&
      employeeIds.has(task.employeeId)
  );

  const scopedReviews = reviews.filter(
    (review) => employeeIds.has(review.employeeId)
  );

  const filteredReviews = scopedReviews.filter(
    (review) =>
      reviewStatus === "All" ||
      review.status === reviewStatus
  );

  const summary = calculatePerformanceSummary(
    filteredEmployees,
    filteredTasks,
    scopedReviews,
    today
  );

  const performances = buildEmployeePerformance(
    filteredEmployees,
    filteredTasks,
    scopedReviews,
    today
  );

  function openCreateForm(employeeId = "") {
    setEditingReview(undefined);
    setSelectedEmployeeId(employeeId);
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingReview(undefined);
    setSelectedEmployeeId("");
  }

  function editReview(review: PerformanceReview) {
    if (
      review.status === "Finalized" ||
      ("canEdit" in review &&
        review.canEdit === false)
    ) return;

    setEditingReview(review);
    setSelectedEmployeeId(review.employeeId);
    setSuccess("");
    setShowForm(true);
  }

  async function saveReview(input: PerformanceReviewInput) {
    const employee = employees.find(
      (item) => item.id === input.employeeId
    );

    if (!employee) {
      throw new Error("Employee not found.");
    }

    if (editingReview?.status === "Finalized") {
      throw new Error(
        "Finalized reviews cannot be edited."
      );
    }

    if (
      isDatabaseMode &&
      input.employeeId !== editingReview?.employeeId &&
      !activeEmployeeIds.includes(input.employeeId)
    ) {
      throw new Error(
        "Select an active employee for this review."
      );
    }

    const duplicate = reviews.some(
      (review) =>
        review.id !== editingReview?.id &&
        review.employeeId === input.employeeId &&
        review.periodStart === input.periodStart &&
        review.periodEnd === input.periodEnd
    );

    if (duplicate) {
      throw new Error(
        "A review already exists for this employee and period."
      );
    }

    if (isDatabaseMode) {
      const result =
        editingReview
          ? input.status === "Finalized"
            ? await finalizePerformanceReview(
                editingReview.id,
                input,
                editingReview.updatedAt
              )
            : await updatePerformanceReview(
                editingReview.id,
                input,
                editingReview.updatedAt
              )
          : await createPerformanceReview(input);

      if (!result.ok) {
        throw new Error(result.error);
      }

      setSuccess(result.success);
      closeForm();
      router.refresh();
      return;
    }

    const timestamp = new Date().toISOString();

    const review: PerformanceReview = {
      ...input,

      id:
        editingReview?.id ??
        crypto.randomUUID(),

      employeeName: employee.fullName,

      reviewerName: "Demo Manager",

      overallRating:
        calculateOverallRating(input.ratings),

      createdAt:
        editingReview?.createdAt ?? timestamp,

      updatedAt: timestamp,
    };

    if (editingReview) {
      setDemoReviews((previous) =>
        previous.map((item) =>
          item.id === editingReview.id
            ? review
            : item
        )
      );

      setSuccess(
        input.status === "Finalized"
          ? "Performance review finalized successfully."
          : "Performance review updated successfully."
      );
    } else {
      setDemoReviews((previous) => [
        review,
        ...previous,
      ]);

      setSuccess(
        input.status === "Finalized"
          ? "Performance review finalized successfully."
          : "Performance review draft created successfully."
      );
    }

    closeForm();
  }

  async function deleteReview(review: PerformanceReview) {
    if (
      review.status === "Finalized" ||
      ("canDelete" in review &&
        review.canDelete === false)
    ) return;

    const confirmed = window.confirm(
      `Delete the draft review for ${review.employeeName}?`
    );

    if (!confirmed) return;

    if (isDatabaseMode) {
      const result = await deletePerformanceReview(review.id);
      if (!result.ok) {
        setSuccess("");
        window.alert(result.error);
        return;
      }
      setSuccess(result.success);
      router.refresh();
      return;
    }

    setDemoReviews((previous) =>
      previous.filter((item) => item.id !== review.id)
    );
    setSuccess("Draft review deleted successfully.");
  }

  function resetFilters() {
    setSearch("");
    setDepartment("All");
    setReviewStatus("All");
  }

  return (
    <main className="min-h-screen bg-[#f8f9fc] p-4 md:p-8">
      {/* Page Header */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Performance Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor, evaluate and improve employee performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateForm()}
          className="flex items-center gap-2 rounded-xl bg-[#514ed5] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={19} />
          New Review
        </button>
      </div>

      {/* Demo Warning */}

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        {isDatabaseMode
          ? "Live database mode: task metrics are current snapshots and manager reviews are persisted in Supabase."
          : "Demo mode: fictional employees, tasks and temporary reviews are not saved to Supabase."}
      </div>

      {isDatabaseMode && limitation && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          {limitation}
        </div>
      )}

      {/* Success Message */}

      {success && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <CheckCircle size={20} />

          <span className="flex-1">
            {success}
          </span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setSuccess("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Filters */}

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search employees"
              placeholder="Search employee name, code or designation..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={department}
            onChange={(event) =>
              setDepartment(event.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none"
          >
            {departments.map((item) => (
              <option key={item} value={item}>
                {item === "All"
                  ? "All Departments"
                  : item}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* Statistics */}

      <PerformanceStats summary={summary} />

      {/* Performance Chart */}

      <div className="mt-6">
        <PerformanceChart
          performances={performances}
        />
      </div>

      {/* Employee Scorecards */}

      <section className="mt-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Employee Scorecards
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Individual employee performance overview
            </p>
          </div>

          <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
            {performances.length} Employees
          </span>
        </div>

        {performances.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <UsersRound
              size={42}
              className="mx-auto text-slate-300"
            />

            <p className="mt-4 font-semibold text-slate-700">
              No matching employees
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or department filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {performances.map((performance) => (
              <EmployeeScorecard
                key={performance.employee.id}
                performance={performance}
                onReview={openCreateForm}
                canReview={
                  !isDatabaseMode ||
                  activeEmployeeIds.includes(
                    performance.employee.id
                  )
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Review History */}

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">
            Review History
          </h2>

          <select
            aria-label="Filter review status"
            value={reviewStatus}
            onChange={(event) =>
              setReviewStatus(event.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700"
          >
            <option value="All">
              All Reviews
            </option>

            <option value="Draft">
              Draft Reviews
            </option>

            <option value="Finalized">
              Finalized Reviews
            </option>
          </select>
        </div>

        <ReviewTable
          reviews={filteredReviews}
          onView={setViewingReview}
          onEdit={editReview}
          onDelete={deleteReview}
        />
      </section>

      {/* Create / Edit Review Modal */}

      {showForm && (
        <ReviewForm
          employees={employees}
          activeEmployeeIds={
            isDatabaseMode ? activeEmployeeIds : undefined
          }
          today={today}
          selectedEmployeeId={selectedEmployeeId}
          review={editingReview}
          onSave={saveReview}
          onClose={closeForm}
        />
      )}

      {/* View Review Modal */}

      {viewingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-details-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 flex items-start justify-between border-b border-slate-200 bg-white p-6">
              <div>
                <h2
                  id="review-details-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Performance Review Details
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {viewingReview.employeeName}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close review details"
                onClick={() => setViewingReview(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="rounded-xl bg-indigo-50 p-5 text-center">
                <Star
                  size={30}
                  className="mx-auto fill-amber-400 text-amber-400"
                />

                <p className="mt-2 text-4xl font-bold text-[#514ed5]">
                  {viewingReview.overallRating.toFixed(1)}/5
                </p>

                <p className="mt-2 text-sm text-slate-600">
                  {viewingReview.status} Review
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">
                    Review Period
                  </p>

                  <p className="mt-1 text-sm font-semibold">
                    {viewingReview.periodStart} to{" "}
                    {viewingReview.periodEnd}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Reviewed By
                  </p>

                  <p className="mt-1 text-sm font-semibold">
                    {viewingReview.reviewerName}
                  </p>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                {RATING_CRITERIA.map((criterion) => (
                  <div
                    key={criterion.key}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-sm text-slate-700">
                      {criterion.label}
                    </span>

                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <Star
                          key={rating}
                          size={17}
                          aria-hidden="true"
                          className={
                            rating <=
                            viewingReview.ratings[criterion.key]
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }
                        />
                      ))}

                      <span className="ml-2 text-xs font-semibold text-slate-600">
                        {viewingReview.ratings[criterion.key]}/5
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {[
                {
                  title: "Key Strengths",
                  value: viewingReview.strengths,
                },
                {
                  title: "Areas for Improvement",
                  value: viewingReview.improvements,
                },
                {
                  title: "Manager Feedback",
                  value: viewingReview.feedback,
                },
                {
                  title: "Future Goals",
                  value: viewingReview.goals,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl bg-slate-50 p-4"
                >
                  <h3 className="text-sm font-semibold text-slate-800">
                    {item.title}
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>

            <div className="sticky bottom-0 flex justify-end border-t border-slate-200 bg-white p-5">
              <button
                type="button"
                onClick={() => setViewingReview(null)}
                className="rounded-xl bg-[#514ed5] px-6 py-3 text-sm font-semibold text-white"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}