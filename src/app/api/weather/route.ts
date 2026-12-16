import { NextRequest, NextResponse } from "next/server";
import { weatherQuerySchema, parseMetrics } from "@/schemas/weather.schema";
import { getWeatherData } from "@/services/weather.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const raw = {
      latitude: searchParams.get("latitude"),
      longitude: searchParams.get("longitude"),
      start_date: searchParams.get("start_date"),
      end_date: searchParams.get("end_date"),
      timezone: searchParams.get("timezone") ?? "Asia/Kolkata",
      resolution: searchParams.get("resolution") ?? "hourly",
      metrics: searchParams.get("metrics") ?? undefined,
    };
    const parsed = weatherQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, data: null, error: { code: "VALIDATION_ERROR", message: parsed.error.issues.map((i) => i.message).join("; ") } },
        { status: 400 }
      );
    }
    const metrics = parseMetrics(raw.metrics);
    const data = await getWeatherData({
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      startDate: parsed.data.start_date,
      endDate: parsed.data.end_date,
      timezone: parsed.data.timezone,
      resolution: parsed.data.resolution,
    });
    // Filter metrics hint in metadata (records contain all; client selects)
    return NextResponse.json(
      { success: true, data: { ...data, requestedMetrics: metrics }, error: null },
      { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } }
    );
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      return NextResponse.json({ success: false, data: null, error: { code: "ABORTED", message: "Request aborted" } }, { status: 499 });
    }
    console.error("[api/weather]", err);
    return NextResponse.json(
      { success: false, data: null, error: { code: "INTERNAL_ERROR", message: "Failed to retrieve weather data", retryable: true } },
      { status: 500 }
    );
  }
}
