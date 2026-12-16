import type { WeatherRecord, AggregatedWeatherRecord } from "@/types/weather.types";
import { chunkDateRange } from "@/lib/date-utils";

const BASE_URL = "https://archive-api.open-meteo.com/v1/archive";
const HOURLY_VARS = "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation";
const DAILY_VARS = "temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_mean";

interface OpenMeteoResponse {
  hourly?: {
    time?: string[];
    temperature_2m?: (number | null)[];
    relative_humidity_2m?: (number | null)[];
    wind_speed_10m?: (number | null)[];
    precipitation?: (number | null)[];
  };
}

export function normalizeOpenMeteoResponse(data: OpenMeteoResponse): WeatherRecord[] {
  const hourly = data.hourly;
  if (!hourly || !hourly.time || hourly.time.length === 0) return [];
  const times = hourly.time;
  const temps = hourly.temperature_2m ?? [];
  const hums = hourly.relative_humidity_2m ?? [];
  const winds = hourly.wind_speed_10m ?? [];
  const precips = hourly.precipitation ?? [];
  const records: WeatherRecord[] = [];
  for (let i = 0; i < times.length; i++) {
    const time = times[i];
    const ts = new Date(time).getTime();
    if (isNaN(ts)) continue;
    records.push({
      time,
      timestamp: ts,
      temperature: temps[i] ?? null,
      precipitation: precips[i] ?? null,
      windSpeed: winds[i] ?? null,
      humidity: hums[i] ?? null,
    });
  }
  return records;
}

async function fetchChunk(lat: number, lon: number, start: string, end: string, timezone: string, signal?: AbortSignal): Promise<WeatherRecord[]> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: start,
    end_date: end,
    hourly: HOURLY_VARS,
    timezone,
    wind_speed_unit: "kmh",
    temperature_unit: "celsius",
    precipitation_unit: "mm",
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const combinedSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  try {
    const res = await fetch(`${BASE_URL}?${params.toString()}`, { signal: combinedSignal, next: { revalidate: 3600 } });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`Open-Meteo returned ${res.status}`);
    const json: OpenMeteoResponse = await res.json();
    return normalizeOpenMeteoResponse(json);
  } catch (e) {
    clearTimeout(timeout);
    throw e;
  }
}

async function withConcurrencyLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<(T | null)[]> {
  const results: (T | null)[] = new Array(tasks.length).fill(null);
  let index = 0;
  async function worker() {
    while (index < tasks.length) {
      const current = index++;
      try { results[current] = await tasks[current](); } catch { results[current] = null; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => worker()));
  return results;
}

export interface FetchResult {
  records: WeatherRecord[];
  chunksTotal: number;
  chunksSucceeded: number;
  partialFailure: boolean;
}

export async function fetchHistoricalWeather(
  lat: number, lon: number, start: string, end: string, timezone: string, signal?: AbortSignal
): Promise<FetchResult> {
  const chunks = chunkDateRange(start, end);
  const tasks = chunks.map((c) => () => fetchChunk(lat, lon, c.start, c.end, timezone, signal));
  const results = await withConcurrencyLimit(tasks, 3);
  const succeeded = results.filter((r) => r !== null) as WeatherRecord[][];
  const allRecords = succeeded.flat().sort((a, b) => a.timestamp - b.timestamp);
  return {
    records: allRecords,
    chunksTotal: chunks.length,
    chunksSucceeded: succeeded.length,
    partialFailure: succeeded.length < chunks.length,
  };
}

// ─── Daily API fast path (24× less data than hourly) ─────────────────────────

interface OpenMeteoDailyResponse {
  daily?: {
    time?: string[];
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_sum?: (number | null)[];
    wind_speed_10m_max?: (number | null)[];
    relative_humidity_2m_mean?: (number | null)[];
  };
}

export function normalizeDailyResponse(data: OpenMeteoDailyResponse): AggregatedWeatherRecord[] {
  const daily = data.daily;
  if (!daily || !daily.time || daily.time.length === 0) return [];
  const records: AggregatedWeatherRecord[] = [];
  for (let i = 0; i < daily.time.length; i++) {
    const dateStr = daily.time[i];
    const ts = new Date(dateStr + "T00:00").getTime();
    if (isNaN(ts)) continue;
    const tMax = daily.temperature_2m_max?.[i] ?? null;
    const tMin = daily.temperature_2m_min?.[i] ?? null;
    const precip = daily.precipitation_sum?.[i] ?? null;
    const windMax = daily.wind_speed_10m_max?.[i] ?? null;
    const humidity = daily.relative_humidity_2m_mean?.[i] ?? null;
    const tempAvg = tMax !== null && tMin !== null ? (tMax + tMin) / 2 : (tMax ?? tMin);
    records.push({
      periodStart: dateStr + "T00:00",
      periodEnd: dateStr + "T23:00",
      timestamp: ts,
      time: dateStr + "T00:00",
      temperatureAvg: tempAvg,
      temperatureMin: tMin,
      temperatureMax: tMax,
      precipitationTotal: precip,
      precipitationMax: precip,
      windSpeedAvg: windMax, // daily API exposes max only — flagged in metadata
      windSpeedMax: windMax,
      humidityAvg: humidity,
      humidityMin: humidity,
      humidityMax: humidity,
      observationCount: 24,
      temperature: tempAvg,
      precipitation: precip,
      windSpeed: windMax,
      humidity,
    });
  }
  return records;
}

async function fetchDailyChunk(lat: number, lon: number, start: string, end: string, timezone: string, signal?: AbortSignal): Promise<AggregatedWeatherRecord[]> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: start,
    end_date: end,
    daily: DAILY_VARS,
    timezone,
    wind_speed_unit: "kmh",
    temperature_unit: "celsius",
    precipitation_unit: "mm",
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const combinedSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  try {
    const res = await fetch(`${BASE_URL}?${params.toString()}`, { signal: combinedSignal, next: { revalidate: 3600 } });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`Open-Meteo returned ${res.status}`);
    const json: OpenMeteoDailyResponse = await res.json();
    return normalizeDailyResponse(json);
  } catch (e) {
    clearTimeout(timeout);
    throw e;
  }
}

export async function fetchDailyFromApi(
  lat: number, lon: number, start: string, end: string, timezone: string, signal?: AbortSignal
): Promise<FetchResult & { dailyRecords: AggregatedWeatherRecord[] }> {
  const chunks = chunkDateRange(start, end);
  const tasks = chunks.map((c) => () => fetchDailyChunk(lat, lon, c.start, c.end, timezone, signal));
  const results = await withConcurrencyLimit(tasks, 3);
  const succeeded = results.filter((r) => r !== null) as AggregatedWeatherRecord[][];
  const allRecords = succeeded.flat().sort((a, b) => a.timestamp - b.timestamp);
  return {
    records: [], // hourly records not fetched on this path
    dailyRecords: allRecords,
    chunksTotal: chunks.length,
    chunksSucceeded: succeeded.length,
    partialFailure: succeeded.length < chunks.length,
  };
}

// Deterministic mock generator for offline / API-unavailable fallback
export function generateMockRecords(lat: number, lon: number, start: string, end: string): WeatherRecord[] {
  const records: WeatherRecord[] = [];
  const startDate = new Date(start);
  const endDate = new Date(end);
  // seeded pseudo-random based on lat/lon
  let seed = Math.abs(Math.floor(lat * 1000 + lon * 1000)) + 42;
  function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  const current = new Date(startDate);
  while (current <= endDate) {
    const hour = current.getHours();
    const dayOfYear = Math.floor((current.getTime() - new Date(current.getFullYear(), 0, 0).getTime()) / 86400000);
    const seasonal = Math.sin(((dayOfYear - 80) / 365) * Math.PI * 2) * 12;
    const diurnal = Math.sin(((hour - 9) / 24) * Math.PI * 2) * 5;
    const baseTemp = 22 + seasonal + diurnal + (rand() - 0.5) * 4;
    const humidity = Math.max(10, Math.min(100, 65 - seasonal * 1.2 + (rand() - 0.5) * 20));
    const wind = Math.max(0, 10 + rand() * 18 + Math.sin(dayOfYear / 10) * 4);
    const precip = rand() > 0.92 ? +(rand() * 4).toFixed(2) : 0;
    const iso = current.toISOString().slice(0, 16);
    records.push({
      time: iso,
      timestamp: current.getTime(),
      temperature: +baseTemp.toFixed(1),
      precipitation: precip,
      windSpeed: +wind.toFixed(1),
      humidity: Math.round(humidity),
    });
    current.setHours(current.getHours() + 1);
  }
  return records;
}

// Fast daily mock generator (one record per day — avoids generating 315k hourly rows)
export function generateMockDailyRecords(lat: number, lon: number, start: string, end: string): AggregatedWeatherRecord[] {
  const records: AggregatedWeatherRecord[] = [];
  let seed = Math.abs(Math.floor(lat * 1000 + lon * 1000)) + 42;
  function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  const current = new Date(start);
  const endDate = new Date(end);
  while (current <= endDate) {
    const dayOfYear = Math.floor((current.getTime() - new Date(current.getFullYear(), 0, 0).getTime()) / 86400000);
    const seasonal = Math.sin(((dayOfYear - 80) / 365) * Math.PI * 2) * 12;
    const tAvg = 22 + seasonal + (rand() - 0.5) * 5;
    const tMax = tAvg + 4 + rand() * 3;
    const tMin = tAvg - 4 - rand() * 3;
    const precip = rand() > 0.88 ? +(rand() * 8).toFixed(2) : 0;
    const windMax = Math.max(0, 12 + rand() * 20);
    const humidity = Math.max(10, Math.min(100, 65 - seasonal * 1.2 + (rand() - 0.5) * 15));
    const dateStr = current.toISOString().slice(0, 10);
    records.push({
      periodStart: dateStr + "T00:00", periodEnd: dateStr + "T23:00",
      timestamp: current.getTime(), time: dateStr + "T00:00",
      temperatureAvg: +tAvg.toFixed(1), temperatureMin: +tMin.toFixed(1), temperatureMax: +tMax.toFixed(1),
      precipitationTotal: precip, precipitationMax: precip,
      windSpeedAvg: +windMax.toFixed(1), windSpeedMax: +windMax.toFixed(1),
      humidityAvg: Math.round(humidity), humidityMin: Math.round(humidity) - 5, humidityMax: Math.round(humidity) + 5,
      observationCount: 24,
      temperature: +tAvg.toFixed(1), precipitation: precip, windSpeed: +windMax.toFixed(1), humidity: Math.round(humidity),
    });
    current.setDate(current.getDate() + 1);
  }
  return records;
}
