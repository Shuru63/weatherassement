import { format, parseISO } from "date-fns";
import type { WeatherRecord, AggregatedWeatherRecord, WeatherResolution } from "@/types/weather.types";
import { getMonday } from "./date-utils";

function avg(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && !isNaN(v));
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}
function sum(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && !isNaN(v));
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0);
}
function min(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && !isNaN(v));
  return valid.length ? Math.min(...valid) : null;
}
function max(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && !isNaN(v));
  return valid.length ? Math.max(...valid) : null;
}

export function aggregateDaily(records: WeatherRecord[]): AggregatedWeatherRecord[] {
  const groups = new Map<string, WeatherRecord[]>();
  for (const r of records) {
    const key = format(parseISO(r.time), "yyyy-MM-dd");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  const result: AggregatedWeatherRecord[] = [];
  for (const [key, group] of Array.from(groups.entries()).sort()) {
    const sorted = [...group].sort((a, b) => a.timestamp - b.timestamp);
    const periodStart = sorted[0].time;
    const periodEnd = sorted[sorted.length - 1].time;
    const tempAvg = avg(sorted.map((r) => r.temperature));
    const precipTotal = sum(sorted.map((r) => r.precipitation));
    const windAvg = avg(sorted.map((r) => r.windSpeed));
    const humAvg = avg(sorted.map((r) => r.humidity));
    result.push({
      periodStart, periodEnd, timestamp: sorted[0].timestamp, time: periodStart,
      temperatureAvg: tempAvg, temperatureMin: min(sorted.map((r) => r.temperature)), temperatureMax: max(sorted.map((r) => r.temperature)),
      precipitationTotal: precipTotal, precipitationMax: max(sorted.map((r) => r.precipitation)),
      windSpeedAvg: windAvg, windSpeedMax: max(sorted.map((r) => r.windSpeed)),
      humidityAvg: humAvg, humidityMin: min(sorted.map((r) => r.humidity)), humidityMax: max(sorted.map((r) => r.humidity)),
      observationCount: sorted.length,
      temperature: tempAvg, precipitation: precipTotal, windSpeed: windAvg, humidity: humAvg,
    });
  }
  return result;
}

export function aggregateWeekly(records: WeatherRecord[]): AggregatedWeatherRecord[] {
  const groups = new Map<string, WeatherRecord[]>();
  for (const r of records) {
    const monday = getMonday(parseISO(r.time));
    const key = format(monday, "yyyy-MM-dd");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  const result: AggregatedWeatherRecord[] = [];
  for (const [key, group] of Array.from(groups.entries()).sort()) {
    const sorted = [...group].sort((a, b) => a.timestamp - b.timestamp);
    const monday = getMonday(parseISO(sorted[0].time));
    const periodStart = format(monday, "yyyy-MM-dd") + "T00:00";
    const periodEnd = sorted[sorted.length - 1].time;
    const tempAvg = avg(sorted.map((r) => r.temperature));
    const precipTotal = sum(sorted.map((r) => r.precipitation));
    const windAvg = avg(sorted.map((r) => r.windSpeed));
    const humAvg = avg(sorted.map((r) => r.humidity));
    result.push({
      periodStart, periodEnd, timestamp: monday.getTime(), time: periodStart,
      temperatureAvg: tempAvg, temperatureMin: min(sorted.map((r) => r.temperature)), temperatureMax: max(sorted.map((r) => r.temperature)),
      precipitationTotal: precipTotal, precipitationMax: max(sorted.map((r) => r.precipitation)),
      windSpeedAvg: windAvg, windSpeedMax: max(sorted.map((r) => r.windSpeed)),
      humidityAvg: humAvg, humidityMin: min(sorted.map((r) => r.humidity)), humidityMax: max(sorted.map((r) => r.humidity)),
      observationCount: sorted.length,
      temperature: tempAvg, precipitation: precipTotal, windSpeed: windAvg, humidity: humAvg,
    });
  }
  return result;
}

// Aggregate daily records into calendar weeks (Monday start)
export function aggregateDailyToWeekly(daily: AggregatedWeatherRecord[]): AggregatedWeatherRecord[] {
  const groups = new Map<string, AggregatedWeatherRecord[]>();
  for (const r of daily) {
    const monday = getMonday(parseISO(r.time));
    const key = format(monday, "yyyy-MM-dd");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  const result: AggregatedWeatherRecord[] = [];
  for (const [key, group] of Array.from(groups.entries()).sort()) {
    const sorted = [...group].sort((a, b) => a.timestamp - b.timestamp);
    const monday = getMonday(parseISO(sorted[0].time));
    const tempAvg = avg(sorted.map((r) => r.temperatureAvg));
    const precipTotal = sum(sorted.map((r) => r.precipitationTotal));
    const windAvg = avg(sorted.map((r) => r.windSpeedAvg));
    const humAvg = avg(sorted.map((r) => r.humidityAvg));
    result.push({
      periodStart: key + "T00:00", periodEnd: sorted[sorted.length - 1].time,
      timestamp: monday.getTime(), time: key + "T00:00",
      temperatureAvg: tempAvg, temperatureMin: min(sorted.map((r) => r.temperatureMin)), temperatureMax: max(sorted.map((r) => r.temperatureMax)),
      precipitationTotal: precipTotal, precipitationMax: max(sorted.map((r) => r.precipitationTotal)),
      windSpeedAvg: windAvg, windSpeedMax: max(sorted.map((r) => r.windSpeedMax)),
      humidityAvg: humAvg, humidityMin: min(sorted.map((r) => r.humidityMin)), humidityMax: max(sorted.map((r) => r.humidityMax)),
      observationCount: sorted.reduce((a, r) => a + r.observationCount, 0),
      temperature: tempAvg, precipitation: precipTotal, windSpeed: windAvg, humidity: humAvg,
    });
  }
  return result;
}

export function aggregateRecords(records: WeatherRecord[], resolution: WeatherResolution): (WeatherRecord | AggregatedWeatherRecord)[] {
  if (resolution === "hourly") return records;
  if (resolution === "daily") return aggregateDaily(records);
  return aggregateWeekly(records);
}
