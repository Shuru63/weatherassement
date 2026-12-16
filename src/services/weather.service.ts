import type { WeatherRecord, AggregatedWeatherRecord, WeatherSummary, WeatherResolution, Location, WeatherApiData } from "@/types/weather.types";
import { fetchHistoricalWeather, fetchDailyFromApi, generateMockRecords, generateMockDailyRecords } from "./open-meteo.service";
import { aggregateRecords, aggregateDailyToWeekly } from "@/lib/weather-aggregation";
import { computeSummary, computeSummaryFromAggregated } from "@/lib/weather-statistics";
import { getCached, setCached, cacheKey } from "./weather-cache.service";
import { daysBetween } from "@/lib/date-utils";

// Ranges longer than 1 year in daily/weekly mode use Open-Meteo's native
// daily API (24× less data, ~10× faster). Short ranges use hourly fetch +
// server-side aggregation for maximum accuracy.
const FAST_PATH_THRESHOLD_DAYS = 366;

export async function getWeatherData(params: {
  latitude: number; longitude: number; startDate: string; endDate: string;
  timezone: string; resolution: WeatherResolution; locationName?: string; signal?: AbortSignal;
}): Promise<WeatherApiData> {
  const { latitude, longitude, startDate, endDate, timezone, resolution } = params;
  const rangeDays = daysBetween(startDate, endDate);
  const useFastPath = resolution !== "hourly" && rangeDays > FAST_PATH_THRESHOLD_DAYS;
  const key = cacheKey(latitude, longitude, startDate, endDate, timezone) + (useFastPath ? "|daily-api" : "|hourly");

  let source: "open-meteo" | "mock" = "open-meteo";
  let chunksTotal = 1, chunksSucceeded = 1, partialFailure = false;
  let summary: WeatherSummary;
  let records: (WeatherRecord | AggregatedWeatherRecord)[];
  let hourlyCount: number;

  const cached = getCached(key);
  if (cached) {
    source = cached.source;
    chunksTotal = cached.chunksTotal;
    chunksSucceeded = cached.chunksSucceeded;
    if (useFastPath) {
      const daily = cached.records as unknown as AggregatedWeatherRecord[];
      summary = computeSummaryFromAggregated(daily);
      records = resolution === "weekly" ? aggregateDailyToWeekly(daily) : daily;
      hourlyCount = daily.length * 24;
    } else {
      const hourly = cached.records;
      summary = computeSummary(hourly);
      records = aggregateRecords(hourly, resolution);
      hourlyCount = hourly.length;
    }
  } else if (useFastPath) {
    // ── Fast path: native daily API ──
    let daily: AggregatedWeatherRecord[];
    try {
      const result = await fetchDailyFromApi(latitude, longitude, startDate, endDate, timezone, params.signal);
      if (result.dailyRecords.length === 0) throw new Error("No data returned from Open-Meteo");
      daily = result.dailyRecords;
      chunksTotal = result.chunksTotal;
      chunksSucceeded = result.chunksSucceeded;
      partialFailure = result.partialFailure;
    } catch (err) {
      if ((err as Error).name === "AbortError") throw err;
      daily = generateMockDailyRecords(latitude, longitude, startDate, endDate);
      source = "mock";
    }
    setCached(key, { records: daily as unknown as WeatherRecord[], fetchedAt: Date.now(), source, chunksTotal, chunksSucceeded });
    summary = computeSummaryFromAggregated(daily);
    records = resolution === "weekly" ? aggregateDailyToWeekly(daily) : daily;
    hourlyCount = daily.length * 24;
  } else {
    // ── Accurate path: hourly fetch + server-side aggregation ──
    let hourly: WeatherRecord[];
    try {
      const result = await fetchHistoricalWeather(latitude, longitude, startDate, endDate, timezone, params.signal);
      if (result.records.length === 0) throw new Error("No data returned from Open-Meteo");
      hourly = result.records;
      chunksTotal = result.chunksTotal;
      chunksSucceeded = result.chunksSucceeded;
      partialFailure = result.partialFailure;
    } catch (err) {
      if ((err as Error).name === "AbortError") throw err;
      hourly = generateMockRecords(latitude, longitude, startDate, endDate);
      source = "mock";
    }
    // Never cache mock fallback — retry the real API on the next request
    if (source === "open-meteo") setCached(key, { records: hourly, fetchedAt: Date.now(), source, chunksTotal, chunksSucceeded });
    summary = computeSummary(hourly);
    records = aggregateRecords(hourly, resolution);
    hourlyCount = hourly.length;
  }

  const location: Location = {
    id: "custom",
    name: params.locationName ?? "Custom Location",
    latitude, longitude, timezone,
  };

  return {
    location,
    metadata: {
      source,
      recordCount: records.length,
      hourlyRecordCount: hourlyCount,
      resolution,
      completeness: chunksTotal > 0 ? chunksSucceeded / chunksTotal : 1,
      fetchedAt: new Date().toISOString(),
      chunksTotal, chunksSucceeded, partialFailure,
      timezone,
    },
    records,
    summary,
    resolution,
  };
}
