import type {
  Task,
  TaskStatus,
} from "./task-types";

import {
  DEMO_PERFORMANCE_EMPLOYEES,
} from "./performance-types";

function offsetDate(
  today: string,
  offset: number
): string {
  const date = new Date(`${today}T00:00:00Z`);

  date.setUTCDate(
    date.getUTCDate() + offset
  );

  return date.toISOString().slice(0, 10);
}

export function createDemoPerformanceTasks(
  today: string
): Task[] {
  const tasks: Task[] = [];

  const completedCounts = [9, 7, 6, 8];

  for (
    let i = 0;
    i < DEMO_PERFORMANCE_EMPLOYEES.length;
    i++
  ) {
    const employee =
      DEMO_PERFORMANCE_EMPLOYEES[i];

    for (let j = 0; j < 10; j++) {
      const completed =
        j < completedCounts[i];

      const status: TaskStatus =
        completed
          ? "Completed"
          : j % 2 === 0
            ? "In Progress"
            : "To Do";

      const startDate = offsetDate(
        today,
        -30 + j
      );

      const dueDate = offsetDate(
        today,
        completed ? -10 + j : j - 8
      );

      const completedDate = offsetDate(
        dueDate,
        j % 4 === 0 ? 1 : -1
      );

      tasks.push({
        id: `demo-task-${i}-${j}`,

        employeeId: employee.id,

        assignedTo: employee.fullName,

        title: `Demo Assignment ${j + 1}`,

        description:
          "Fictional performance testing task.",

        priority:
          j % 3 === 0 ? "High" : "Medium",

        status,

        progress:
          completed
            ? 100
            : status === "In Progress"
              ? 40 + j * 5
              : 0,

        startDate,

        dueDate,

        createdAt:
          `${startDate}T09:00:00Z`,

        completedAt:
          completed
            ? `${completedDate}T09:00:00Z`
            : null,

        updatedAt:
          `${today}T00:00:00Z`,
      });
    }
  }

  return tasks;
}