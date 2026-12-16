import type { WeatherRecord, AggregatedWeatherRecord, WeatherSummary, MetricStatistics, WeatherMetric } from "@/types/weather.types";

function computeStats(values: { value: number | null; time: string }[]): MetricStatistics {
  const valid = values.filter((v) => v.value !== null && !isNaN(v.value as number));
  if (valid.length === 0) return { min: null, max: null, avg: null, total: null, latest: null, latestTime: null, count: 0 };
  const nums = valid.map((v) => v.value as number);
  const total = nums.reduce((a, b) => a + b, 0);
  const latest = valid[valid.length - 1];
  return {
    min: Math.min(...nums), max: Math.max(...nums), avg: total / nums.length, total,
    latest: latest.value, latestTime: latest.time, count: valid.length,
  };
}

export function computeSummary(records: WeatherRecord[]): WeatherSummary {
  const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp);
  return {
    temperature: computeStats(sorted.map((r) => ({ value: r.temperature, time: r.time }))),
    precipitation: computeStats(sorted.map((r) => ({ value: r.precipitation, time: r.time }))),
    windSpeed: computeStats(sorted.map((r) => ({ value: r.windSpeed, time: r.time }))),
    humidity: computeStats(sorted.map((r) => ({ value: r.humidity, time: r.time }))),
  };
}

// Summary from daily-aggregated records (daily API fast path)
export function computeSummaryFromAggregated(records: AggregatedWeatherRecord[]): WeatherSummary {
  const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp);
  const latest = sorted[sorted.length - 1];
  const tempAvgs = sorted.map((r) => r.temperatureAvg).filter((v): v is number => v !== null);
  const precipTotals = sorted.map((r) => r.precipitationTotal).filter((v): v is number => v !== null);
  const windAvgs = sorted.map((r) => r.windSpeedAvg).filter((v): v is number => v !== null);
  const humAvgs = sorted.map((r) => r.humidityAvg).filter((v): v is number => v !== null);
  const mean = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  return {
    temperature: { min: sorted.length ? Math.min(...sorted.map((r) => r.temperatureMin ?? Infinity)) : null, max: sorted.length ? Math.max(...sorted.map((r) => r.temperatureMax ?? -Infinity)) : null, avg: mean(tempAvgs), total: null, latest: latest?.temperatureAvg ?? null, latestTime: latest?.time ?? null, count: tempAvgs.length },
    precipitation: { min: precipTotals.length ? Math.min(...precipTotals) : null, max: precipTotals.length ? Math.max(...precipTotals) : null, avg: mean(precipTotals), total: precipTotals.length ? precipTotals.reduce((a, b) => a + b, 0) : null, latest: latest?.precipitationTotal ?? null, latestTime: latest?.time ?? null, count: precipTotals.length },
    windSpeed: { min: windAvgs.length ? Math.min(...windAvgs) : null, max: sorted.length ? Math.max(...sorted.map((r) => r.windSpeedMax ?? -Infinity)) : null, avg: mean(windAvgs), total: null, latest: latest?.windSpeedAvg ?? null, latestTime: latest?.time ?? null, count: windAvgs.length },
    humidity: { min: sorted.length ? Math.min(...sorted.map((r) => r.humidityMin ?? Infinity)) : null, max: sorted.length ? Math.max(...sorted.map((r) => r.humidityMax ?? -Infinity)) : null, avg: mean(humAvgs), total: null, latest: latest?.humidityAvg ?? null, latestTime: latest?.time ?? null, count: humAvgs.length },
  };
}

export function getMetricValue(record: WeatherRecord | { temperature: number | null; precipitation: number | null; windSpeed: number | null; humidity: number | null }, metric: WeatherMetric): number | null {
  return record[metric];
}
