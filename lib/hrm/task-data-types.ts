
import type {
  TaskStatus,
  TaskPriority,
} from "./task-types";

export interface TaskEmployee {
  id: string;
  employeeCode: string;
  fullName: string;
}

export interface DatabaseTask {
  id: string;
  organization_id: string;
  employee_id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  progress: number;
  start_date: string;
  due_date: string;
  completed_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ManagedTask {
  id: string;
  employeeId: string;
  assignedTo: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  progress: number;
  startDate: string;
  dueDate: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskWorkspaceData =
  | {
      ok: true;
      tasks: ManagedTask[];
      employees: TaskEmployee[];
      canManage: boolean;
    }
  | {
      ok: false;
      error: string;
    };
