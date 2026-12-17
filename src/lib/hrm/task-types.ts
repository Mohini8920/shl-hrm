
export const TASK_STATUSES = [
  "To Do",
  "In Progress",
  "In Review",
  "Completed",
] as const;

export const TASK_PRIORITIES = [
  "Low",
  "Medium",
  "High",
  "Urgent",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export type TaskMode = "demo" | "database";

export interface Task {
  id: string;
  employeeId?: string;
  title: string;
  description: string;
  assignedTo: string;
  priority: TaskPriority;
  status: TaskStatus;
  progress: number;
  startDate: string;
  dueDate: string;
  createdAt: string;
  completedAt?: string | null;
  updatedAt?: string;
}

export type TaskInput = Omit<
  Task,
  "id" | "createdAt" | "completedAt" | "updatedAt"
>;

export const DEMO_EMPLOYEES = [
  "Demo Employee 01",
  "Demo Employee 02",
  "Demo Employee 03",
  "Demo Employee 04",
];

export function isOverdue(task: Task, today: string) {
  return (
    task.status !== "Completed" &&
    Boolean(task.dueDate) &&
    task.dueDate < today
  );
}
