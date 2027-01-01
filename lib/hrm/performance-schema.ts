import { z } from "zod";
import { REVIEW_STATUSES } from "./performance-types";

export const performanceReviewSchema = z
  .object({
    employeeId: z.string().uuid("Select a valid employee."),
    periodStart: z.iso.date("Enter a valid review start date."),
    periodEnd: z.iso.date("Enter a valid review end date."),
    ratings: z.object({
      qualityOfWork: z.number().int().min(1).max(5),
      productivity: z.number().int().min(1).max(5),
      communication: z.number().int().min(1).max(5),
      teamwork: z.number().int().min(1).max(5),
      reliability: z.number().int().min(1).max(5),
    }),
    strengths: z.string().trim().max(2000),
    improvements: z.string().trim().max(2000),
    feedback: z.string().trim().max(3000),
    goals: z.string().trim().max(2000),
    status: z.enum(REVIEW_STATUSES),
  })
  .superRefine((data, ctx) => {
    if (data.periodEnd < data.periodStart) {
      ctx.addIssue({
        code: "custom",
        path: ["periodEnd"],
        message: "Review end date cannot be before the start date.",
      });
    }

    const todayInIndia =
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());

    if (data.periodEnd > todayInIndia) {
      ctx.addIssue({
        code: "custom",
        path: ["periodEnd"],
        message: "Review period cannot end in the future.",
      });
    }

    if (data.status === "Finalized" && data.feedback.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["feedback"],
        message: "Manager feedback is required to finalize a review.",
      });
    }
  });

export const performanceReviewIdSchema = z.string().uuid();

export type ValidatedPerformanceReviewInput =
  z.infer<typeof performanceReviewSchema>;