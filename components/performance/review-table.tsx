import {
  Eye,
  Pencil,
  Trash2,
  Star,
  ClipboardCheck,
} from "lucide-react";

import type {
  PerformanceReview,
} from "@/lib/hrm/performance-types";

interface ReviewTableProps {
  reviews: Array<
    PerformanceReview & {
      canEdit?: boolean;
      canDelete?: boolean;
    }
  >;
  onView: (review: PerformanceReview) => void;
  onEdit: (review: PerformanceReview) => void;
  onDelete: (review: PerformanceReview) => void;
}

export default function ReviewTable({
  reviews,
  onView,
  onEdit,
  onDelete,
}: ReviewTableProps) {
  const sortedReviews = [...reviews].sort(
    (a, b) =>
      b.periodEnd.localeCompare(a.periodEnd) ||
      b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 p-6">
        <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-[#514ed5]">
          <ClipboardCheck size={22} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Performance Reviews
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Manage employee evaluations and feedback
          </p>
        </div>
      </div>

      {sortedReviews.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <ClipboardCheck
            size={42}
            className="text-slate-300"
          />

          <h3 className="mt-4 font-semibold text-slate-700">
            No performance reviews
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Create a review to start evaluating employee
            performance.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold text-slate-500">
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Review Period</th>
                <th className="px-6 py-4">Reviewer</th>
                <th className="px-6 py-4">Rating</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {sortedReviews.map((review) => (
                <tr
                  key={review.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-800">
                      {review.employeeName}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-xs text-slate-600">
                      {review.periodStart}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      to {review.periodEnd}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-600">
                    {review.reviewerName}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-sm font-semibold text-amber-600">
                      <Star
                        size={16}
                        className="fill-amber-400"
                      />

                      {review.overallRating.toFixed(1)}/5
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        review.status === "Finalized"
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {review.status}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        title="View review"
                        aria-label={`View review for ${review.employeeName}`}
                        onClick={() => onView(review)}
                        className="rounded-lg bg-indigo-50 p-2 text-indigo-600 hover:bg-indigo-100"
                      >
                        <Eye size={16} />
                      </button>

                      {review.status === "Draft" &&
                        (review.canEdit !== false ||
                          review.canDelete !== false) && (
                        <>
                          {review.canEdit !== false && (
                            <button
                              type="button"
                              title="Edit review"
                              aria-label={`Edit review for ${review.employeeName}`}
                              onClick={() => onEdit(review)}
                              className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                            >
                              <Pencil size={16} />
                            </button>
                          )}

                          {review.canDelete !== false && (
                            <button
                              type="button"
                              title="Delete review"
                              aria-label={`Delete review for ${review.employeeName}`}
                              onClick={() => onDelete(review)}
                              className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}