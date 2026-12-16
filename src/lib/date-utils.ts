import { format, parseISO, startOfWeek, addDays } from "date-fns";

export function formatDateTime(iso: string): string {
  try { return format(parseISO(iso), "yyyy-MM-dd HH:mm"); } catch { return iso; }
}
export function formatDate(iso: string): string {
  try { return format(parseISO(iso), "yyyy-MM-dd"); } catch { return iso; }
}
export function formatChartDate(iso: string, resolution: string): string {
  try {
    const d = parseISO(iso);
    if (resolution === "hourly") return format(d, "MMM d, HH:mm");
    if (resolution === "daily") return format(d, "MMM d, yyyy");
    return format(d, "MMM d, yyyy");
  } catch { return iso; }
}
export function getMonday(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}
export function addDaysISO(dateStr: string, days: number): string {
  const d = parseISO(dateStr);
  return format(addDays(d, days), "yyyy-MM-dd");
}
export function daysBetween(start: string, end: string): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
}
export function chunkDateRange(start: string, end: string): { start: string; end: string }[] {
  const chunks: { start: string; end: string }[] = [];
  let current = new Date(start);
  const endDate = new Date(end);
  while (current <= endDate) {
    const chunkEnd = new Date(current);
    chunkEnd.setFullYear(chunkEnd.getFullYear() + 1);
    chunkEnd.setDate(chunkEnd.getDate() - 1);
    if (chunkEnd > endDate) chunkEnd.setTime(endDate.getTime());
    chunks.push({ start: format(current, "yyyy-MM-dd"), end: format(chunkEnd, "yyyy-MM-dd") });
    current = new Date(chunkEnd);
    current.setDate(current.getDate() + 1);
  }
  return chunks;
}
