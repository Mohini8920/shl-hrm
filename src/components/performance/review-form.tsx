"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import { X, Star } from "lucide-react";

import {
  RATING_CRITERIA,
  type PerformanceEmployee,
  type PerformanceReview,
  type PerformanceReviewInput,
  type ReviewRatings,
} from "@/lib/hrm/performance-types";

import {
  calculateOverallRating,
} from "@/lib/hrm/performance-utils";

interface ReviewFormProps {
  employees: PerformanceEmployee[];
  activeEmployeeIds?: string[];
  today: string;
  selectedEmployeeId?: string;
  review?: PerformanceReview;
  onSave: (
    input: PerformanceReviewInput
  ) => void | Promise<void>;
  onClose: () => void;
}

const DEFAULT_RATINGS: ReviewRatings = {
  qualityOfWork: 0,
  productivity: 0,
  communication: 0,
  teamwork: 0,
  reliability: 0,
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function ReviewForm({
  employees,
  activeEmployeeIds,
  today,
  selectedEmployeeId,
  review,
  onSave,
  onClose,
}: ReviewFormProps) {
  const [form, setForm] =
    useState<PerformanceReviewInput>({
      employeeId:
        review?.employeeId ??
        selectedEmployeeId ??
        "",

      periodStart:
        review?.periodStart ??
        today.slice(0, 7) + "-01",

      periodEnd:
        review?.periodEnd ?? today,

      ratings:
        review?.ratings ?? { ...DEFAULT_RATINGS },

      strengths: review?.strengths ?? "",
      improvements: review?.improvements ?? "",
      feedback: review?.feedback ?? "",
      goals: review?.goals ?? "",
      status: review?.status ?? "Draft",
    });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submitting = useRef(false);

  const overallRating =
    calculateOverallRating(form.ratings);

  function updateField<
    K extends keyof PerformanceReviewInput
  >(
    key: K,
    value: PerformanceReviewInput[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  }

  function updateRating(
    key: keyof ReviewRatings,
    value: number
  ) {
    setForm((previous) => ({
      ...previous,
      ratings: {
        ...previous.ratings,
        [key]: value,
      },
    }));

    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting.current) return;

    if (review?.status === "Finalized") {
      setError("Finalized reviews cannot be edited.");
      return;
    }

    if (
      !employees.some(
        (employee) => employee.id === form.employeeId
      )
    ) {
      setError("Please select a valid employee.");
      return;
    }

    if (!form.periodStart || !form.periodEnd) {
      setError("Please select the review period.");
      return;
    }

    if (form.periodEnd < form.periodStart) {
      setError(
        "Review end date cannot be before the start date."
      );
      return;
    }

    if (form.periodEnd > today) {
      setError("Review period cannot end in the future.");
      return;
    }

    const validRatings = Object.values(
      form.ratings
    ).every(
      (rating) =>
        Number.isInteger(rating) &&
        rating >= 1 &&
        rating <= 5
    );

    if (!validRatings) {
      setError("All ratings must be between 1 and 5.");
      return;
    }

    if (
      form.status === "Finalized" &&
      !form.feedback.trim()
    ) {
      setError(
        "Manager feedback is required to finalize a review."
      );
      return;
    }

    if (
      form.status === "Finalized" &&
      !window.confirm(
        "Finalize this review? Finalized reviews cannot be edited."
      )
    ) {
      return;
    }

    submitting.current = true;
    setSaving(true);
    setError("");

    try {
      await onSave({
        ...form,
        strengths: form.strengths.trim(),
        improvements: form.improvements.trim(),
        feedback: form.feedback.trim(),
        goals: form.goals.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save review."
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-form-title"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white p-6">
          <div>
            <h2
              id="review-form-title"
              className="text-xl font-bold text-slate-900"
            >
              {review
                ? "Edit Performance Review"
                : "Create Performance Review"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Evaluate employee performance and provide feedback.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close review form"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <fieldset
            disabled={saving || review?.status === "Finalized"}
            className="space-y-6 p-6"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <label className="block text-sm font-semibold text-slate-700">
              Select Employee

              <select
                required
                value={form.employeeId}
                onChange={(event) =>
                  updateField(
                    "employeeId",
                    event.target.value
                  )
                }
                className={inputClass}
              >
                <option value="">
                  Choose an employee
                </option>

                {employees
                  .filter((employee) =>
                    activeEmployeeIds
                      ? activeEmployeeIds.includes(employee.id) ||
                        employee.id === review?.employeeId
                      : employee.status === undefined ||
                        employee.status === "active"
                  )
                  .map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                  >
                    {employee.fullName} — {employee.employeeCode}
                  </option>
                  ))}
              </select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                Period Start

                <input
                  type="date"
                  required
                  max={today}
                  value={form.periodStart}
                  onChange={(event) =>
                    updateField(
                      "periodStart",
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-semibold text-slate-700">
                Period End

                <input
                  type="date"
                  required
                  min={form.periodStart}
                  max={today}
                  value={form.periodEnd}
                  onChange={(event) =>
                    updateField(
                      "periodEnd",
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>
            </div>

            <div className="rounded-2xl border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900">
                Performance Ratings
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                1 = Needs improvement · 5 = Excellent
              </p>

              <div className="mt-5 space-y-5">
                {RATING_CRITERIA.map((criterion) => (
                  <div
                    key={criterion.key}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="text-sm font-medium text-slate-700">
                      {criterion.label}
                    </span>

                    <div
                      role="group"
                      aria-label={criterion.label}
                      className="flex items-center gap-1"
                    >
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          aria-label={`${criterion.label}: ${rating} out of 5`}
                          aria-pressed={
                            form.ratings[criterion.key] === rating
                          }
                          onClick={() =>
                            updateRating(
                              criterion.key,
                              rating
                            )
                          }
                          className="rounded p-1 transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          <Star
                            size={24}
                            className={
                              rating <= form.ratings[criterion.key]
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }
                          />
                        </button>
                      ))}

                      <span className="ml-2 text-sm font-bold text-slate-700">
                        {form.ratings[criterion.key]}/5
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl bg-indigo-50 p-5 text-center">
                <p className="text-sm font-medium text-indigo-600">
                  Overall Rating
                </p>

                <p
                  aria-live="polite"
                  className="mt-2 text-4xl font-bold text-[#514ed5]"
                >
                  {Object.values(form.ratings).every(
                    (rating) => rating >= 1
                  )
                    ? `${overallRating.toFixed(1)}/5`
                    : "Select ratings"}
                </p>
              </div>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              Key Strengths

              <textarea
                rows={3}
                maxLength={2000}
                value={form.strengths}
                onChange={(event) =>
                  updateField(
                    "strengths",
                    event.target.value
                  )
                }
                placeholder="What does the employee do well?"
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Areas for Improvement

              <textarea
                rows={3}
                maxLength={2000}
                value={form.improvements}
                onChange={(event) =>
                  updateField(
                    "improvements",
                    event.target.value
                  )
                }
                placeholder="What skills or areas need improvement?"
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Manager Feedback

              <textarea
                rows={4}
                maxLength={3000}
                required={form.status === "Finalized"}
                value={form.feedback}
                onChange={(event) =>
                  updateField(
                    "feedback",
                    event.target.value
                  )
                }
                placeholder="Provide constructive feedback..."
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Future Goals

              <textarea
                rows={3}
                maxLength={2000}
                value={form.goals}
                onChange={(event) =>
                  updateField(
                    "goals",
                    event.target.value
                  )
                }
                placeholder="Define goals for the next review period..."
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Review Status

              <select
                value={form.status}
                onChange={(event) =>
                  updateField(
                    "status",
                    event.target.value === "Finalized"
                      ? "Finalized"
                      : "Draft"
                  )
                }
                className={inputClass}
              >
                <option value="Draft">Draft</option>
                <option value="Finalized">Finalized</option>
              </select>
            </label>

            <p className="text-xs text-slate-500">
              Only finalized reviews contribute to employee ratings.
              Finalized reviews cannot be edited.
            </p>
          </fieldset>

          <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white p-5">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                review?.status === "Finalized"
              }
              className="rounded-xl bg-[#514ed5] px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : form.status === "Finalized"
                  ? "Finalize Review"
                  : "Save Draft"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}