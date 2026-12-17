export const REVIEW_STATUSES = [
  "Draft",
  "Finalized",
] as const;

export type ReviewStatus =
  (typeof REVIEW_STATUSES)[number];

export type PerformanceMode =
  "demo" | "database";

export interface PerformanceEmployee {
  id: string;
  employeeCode: string;
  fullName: string;
  department: string;
  designation: string;
  status?: "active" | "inactive" | "on_leave" | "terminated";
}

export interface PerformanceMetrics {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  onTimeTasks: number;
  lateTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageProgress: number | null;
}

export interface ReviewRatings {
  qualityOfWork: number;
  productivity: number;
  communication: number;
  teamwork: number;
  reliability: number;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  reviewerName: string;

  periodStart: string;
  periodEnd: string;

  ratings: ReviewRatings;

  overallRating: number;

  strengths: string;
  improvements: string;
  feedback: string;
  goals: string;

  status: ReviewStatus;

  createdAt: string;
  updatedAt: string;
}

export type PerformanceReviewInput = Omit<
  PerformanceReview,
  | "id"
  | "employeeName"
  | "reviewerName"
  | "overallRating"
  | "createdAt"
  | "updatedAt"
>;

export interface EmployeePerformance {
  employee: PerformanceEmployee;
  metrics: PerformanceMetrics;
  latestReview: PerformanceReview | null;
}

export interface PerformanceSummary {
  totalEmployees: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageRating: number | null;
  totalReviews: number;
}

export const RATING_CRITERIA = [
  {
    key: "qualityOfWork",
    label: "Quality of Work",
  },
  {
    key: "productivity",
    label: "Productivity",
  },
  {
    key: "communication",
    label: "Communication",
  },
  {
    key: "teamwork",
    label: "Teamwork",
  },
  {
    key: "reliability",
    label: "Reliability",
  },
] as const;

export const DEMO_PERFORMANCE_EMPLOYEES:
  PerformanceEmployee[] = [
    {
      id: "demo-01",
      employeeCode: "EMP-001",
      fullName: "Demo Employee 01",
      department: "Technology",
      designation: "Developer",
    },
    {
      id: "demo-02",
      employeeCode: "EMP-002",
      fullName: "Demo Employee 02",
      department: "Technology",
      designation: "Designer",
    },
    {
      id: "demo-03",
      employeeCode: "EMP-003",
      fullName: "Demo Employee 03",
      department: "Operations",
      designation: "Coordinator",
    },
    {
      id: "demo-04",
      employeeCode: "EMP-004",
      fullName: "Demo Employee 04",
      department: "Marketing",
      designation: "Executive",
    },
  ];