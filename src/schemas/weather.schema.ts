import { z } from "zod";

export const weatherQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid start_date format, expected YYYY-MM-DD"),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid end_date format, expected YYYY-MM-DD"),
  timezone: z.string().min(1).max(64).default("Asia/Kolkata"),
  resolution: z.enum(["hourly", "daily", "weekly"]).default("hourly"),
  metrics: z.string().optional(),
}).superRefine((val, ctx) => {
  const start = new Date(val.start_date);
  const end = new Date(val.end_date);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    ctx.addIssue({ code: "custom", message: "Invalid date values", path: ["start_date"] });
    return;
  }
  if (start > end) {
    ctx.addIssue({ code: "custom", message: "Start date must not exceed end date", path: ["end_date"] });
  }
  const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays > 3650) {
    ctx.addIssue({ code: "custom", message: "Maximum allowed date range is 10 years (3650 days)", path: ["end_date"] });
  }
  if (diffDays < 0) {
    ctx.addIssue({ code: "custom", message: "Invalid date range", path: ["end_date"] });
  }
});

export const validMetrics = ["temperature", "precipitation", "windSpeed", "humidity"] as const;

export function parseMetrics(metricsParam?: string): string[] {
  if (!metricsParam) return [...validMetrics];
  const parsed = metricsParam.split(",").map((s) => s.trim()).filter(Boolean);
  const valid = parsed.filter((m) => (validMetrics as readonly string[]).includes(m));
  return valid.length > 0 ? valid : [...validMetrics];
}

export const createLocationSchema = z.object({
  name: z.string().min(1).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().min(1).max(64).default("UTC"),
  country: z.string().max(100).optional(),
});
