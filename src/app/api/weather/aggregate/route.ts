import { NextRequest, NextResponse } from "next/server";
import { weatherQuerySchema } from "@/schemas/weather.schema";
import { getWeatherData } from "@/services/weather.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const parsed = weatherQuerySchema.safeParse({
      latitude: sp.get("latitude"), longitude: sp.get("longitude"),
      start_date: sp.get("start_date"), end_date: sp.get("end_date"),
      timezone: sp.get("timezone") ?? "Asia/Kolkata",
      resolution: sp.get("resolution") ?? "daily",
    });
    if (!parsed.success) {
      return NextResponse.json({ success: false, data: null, error: { code: "VALIDATION_ERROR", message: parsed.error.issues.map((i) => i.message).join("; ") } }, { status: 400 });
    }
    const data = await getWeatherData({
      latitude: parsed.data.latitude, longitude: parsed.data.longitude,
      startDate: parsed.data.start_date, endDate: parsed.data.end_date,
      timezone: parsed.data.timezone, resolution: parsed.data.resolution,
    });
    return NextResponse.json({ success: true, data: { records: data.records, resolution: data.resolution, metadata: data.metadata }, error: null });
  } catch {
    return NextResponse.json({ success: false, data: null, error: { code: "INTERNAL_ERROR", message: "Failed to aggregate weather data", retryable: true } }, { status: 500 });
  }
}
