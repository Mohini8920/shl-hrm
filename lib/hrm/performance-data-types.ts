import type { Task } from "./task-types";
import type {
  PerformanceEmployee,
  PerformanceReview,
} from "./performance-types";

export interface DatabasePerformanceEmployee {
  id: string;
  organization_id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  department_id: string | null;
  designation_id: string | null;
  status: "active" | "inactive" | "on_leave" | "terminated";
  departments: { name: string } | null;
  designations: { title: string } | null;
}

export interface DatabasePerformanceTask {
  id: string;
  organization_id: string;
  employee_id: string;
  title: string;
  description: string;
  priority: "Low" | "Medium" | "High" | "Urgent";
  status: "To Do" | "In Progress" | "In Review" | "Completed";
  progress: number;
  start_date: string;
  due_date: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DatabasePerformanceReview {
  id: string;
  organization_id: string;
  employee_id: string;
  reviewer_id: string;
  period_start: string;
  period_end: string;
  quality_of_work: number;
  productivity: number;
  communication: number;
  teamwork: number;
  reliability: number;
  overall_rating: number;
  strengths: string;
  improvements: string;
  feedback: string;
  goals: string;
  status: "Draft" | "Finalized";
  created_at: string;
  updated_at: string;
  finalized_at: string | null;
}

export interface PerformanceReviewPermissions {
  canEdit: boolean;
  canDelete: boolean;
  canFinalize: boolean;
}

export type PerformanceReviewWithPermissions =
  PerformanceReview & PerformanceReviewPermissions;

export type PerformanceActionResult =
  | { ok: true; success: string }
  | { ok: false; error: string };

export type PerformanceWorkspaceData =
  | {
      ok: true;
      employees: PerformanceEmployee[];
      activeEmployeeIds: string[];
      tasks: Task[];
      reviews: PerformanceReviewWithPermissions[];
      canManage: true;
      reviewerNameFallback: boolean;
      limitation: string | null;
    }
  | {
      ok: false;
      error: string;
    };