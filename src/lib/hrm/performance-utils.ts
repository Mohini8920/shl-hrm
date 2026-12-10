import type { Task } from "./task-types";

import type {
  PerformanceMetrics,
  PerformanceEmployee,
  PerformanceReview,
  EmployeePerformance,
  PerformanceSummary,
  ReviewRatings,
} from "./performance-types";

function percentage(
  value: number,
  total: number
): number | null {
  if (total === 0) return null;

  return Math.round((value / total) * 100);
}

function completionDate(
  timestamp: string
): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

export function calculateOverallRating(
  ratings: ReviewRatings
): number {
  const values = Object.values(ratings);

  const total = values.reduce(
    (sum, rating) => sum + rating,
    0
  );

  return Number(
    (total / values.length).toFixed(2)
  );
}

export function calculateTaskMetrics(
  tasks: Task[],
  today: string
): PerformanceMetrics {
  const totalTasks = tasks.length;

  const completed = tasks.filter(
    (task) => task.status === "Completed"
  );

  const completedTasks = completed.length;

  const pendingTasks =
    totalTasks - completedTasks;

  const overdueTasks = tasks.filter(
    (task) =>
      task.status !== "Completed" &&
      Boolean(task.dueDate) &&
      task.dueDate < today
  ).length;

  const datedCompletions = completed.filter(
    (task) =>
      Boolean(task.completedAt) &&
      Boolean(task.dueDate) &&
      Number.isFinite(
        Date.parse(task.completedAt ?? "")
      )
  );

  const onTimeTasks = datedCompletions.filter(
    (task) =>
      completionDate(task.completedAt!) <=
      task.dueDate
  ).length;

  const lateTasks =
    datedCompletions.length - onTimeTasks;

  const totalProgress = tasks.reduce(
    (sum, task) => sum + task.progress,
    0
  );

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    onTimeTasks,
    lateTasks,

    completionRate: percentage(
      completedTasks,
      totalTasks
    ),

    onTimeRate: percentage(
      onTimeTasks,
      datedCompletions.length
    ),

    averageProgress:
      totalTasks === 0
        ? null
        : Math.round(
            totalProgress / totalTasks
          ),
  };
}

export function buildEmployeePerformance(
  employees: PerformanceEmployee[],
  tasks: Task[],
  reviews: PerformanceReview[],
  today: string
): EmployeePerformance[] {
  return employees.map((employee) => {
    const employeeTasks = tasks.filter(
      (task) =>
        task.employeeId === employee.id
    );

    const employeeReviews = reviews
      .filter(
        (review) =>
          review.employeeId === employee.id &&
          review.status === "Finalized"
      )
      .sort(
        (a, b) =>
          b.periodEnd.localeCompare(a.periodEnd) ||
          b.createdAt.localeCompare(a.createdAt)
      );

    return {
      employee,

      metrics: calculateTaskMetrics(
        employeeTasks,
        today
      ),

      latestReview:
        employeeReviews[0] ?? null,
    };
  });
}

export function calculatePerformanceSummary(
  employees: PerformanceEmployee[],
  tasks: Task[],
  reviews: PerformanceReview[],
  today: string
): PerformanceSummary {
  const metrics = calculateTaskMetrics(
    tasks,
    today
  );

  const finalizedReviews = reviews.filter(
    (review) => review.status === "Finalized"
  );

  const totalRating = finalizedReviews.reduce(
    (sum, review) =>
      sum + review.overallRating,
    0
  );

  return {
    totalEmployees: employees.length,

    totalTasks: metrics.totalTasks,

    completedTasks: metrics.completedTasks,

    overdueTasks: metrics.overdueTasks,

    completionRate: metrics.completionRate,

    onTimeRate: metrics.onTimeRate,

    averageRating:
      finalizedReviews.length === 0
        ? null
        : Number(
            (
              totalRating /
              finalizedReviews.length
            ).toFixed(2)
          ),

    totalReviews: reviews.length,
  };
}