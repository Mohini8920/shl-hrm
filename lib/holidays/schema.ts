import { z } from "zod";
import { HOLIDAY_CATEGORIES, HOLIDAY_POLICY_TYPES } from "./types";

export const holidayFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Holiday name is required.")
    .max(160, "Holiday name must be 160 characters or fewer."),
  holiday_date: z.iso.date("Please enter a valid date (YYYY-MM-DD)."),
  category: z.enum(HOLIDAY_CATEGORIES, {
    message: "Select a valid holiday category.",
  }),
  holiday_type: z
    .enum(HOLIDAY_POLICY_TYPES, {
      message: "Select a valid holiday policy type.",
    })
    .default("company_declared"),
  description: z
    .string()
    .trim()
    .max(1600, "Description must be 1,600 characters or fewer.")
    .default(""),
  region: z
    .string()
    .trim()
    .max(120, "Region must be 120 characters or fewer.")
    .default("All India"),
  is_recurring: z.boolean().default(false),
  is_half_day: z.boolean().default(false),
  is_official: z.boolean().default(true),
});

export const holidayIdSchema = z.string().uuid("Invalid holiday identifier.");

export type HolidayFormInput = z.infer<typeof holidayFormSchema>;
