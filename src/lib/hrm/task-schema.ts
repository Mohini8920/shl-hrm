
import { z } from "zod";

import {
  TASK_STATUSES,
  TASK_PRIORITIES,
} from "./task-types";

export const taskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Task title is required.")
      .max(150, "Title cannot exceed 150 characters."),

    description: z
      .string()
      .trim()
      .max(2000, "Description is too long."),

    employeeId: z
      .string()
      .uuid("Select a valid employee."),

    priority: z.enum(TASK_PRIORITIES),

    status: z.enum(TASK_STATUSES),

    progress: z
      .number()
      .int()
      .min(0)
      .max(100),

    startDate: z.iso.date(),

    dueDate: z.iso.date(),
  })
  .superRefine((data, ctx) => {
    if (data.dueDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Deadline cannot be before the start date.",
      });
    }

    if (
      data.status === "Completed" &&
      data.progress !== 100
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["progress"],
        message: "Completed tasks must have 100% progress.",
      });
    }

    if (
      data.status !== "Completed" &&
      data.progress === 100
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["progress"],
        message: "Set the task status to Completed.",
      });
    }
  });

export const taskIdSchema = z.string().uuid();

export const taskStatusSchema = z.enum(TASK_STATUSES);

export type ValidatedTaskInput = z.infer<typeof taskSchema>;
