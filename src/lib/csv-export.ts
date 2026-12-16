import type { WeatherRecord, AggregatedWeatherRecord } from "@/types/weather.types";

export function exportToCSV(
  records: (WeatherRecord | AggregatedWeatherRecord)[],
  resolution: string,
  filename: string = "weather-data.csv"
) {
  const headers = ["time", "temperature_C", "precipitation_mm", "wind_speed_kmh", "humidity_percent"];
  const lines = [headers.join(",")];
  for (const r of records) {
    const time = "time" in r ? r.time : "";
    const temp = r.temperature ?? "";
    const precip = r.precipitation ?? "";
    const wind = r.windSpeed ?? "";
    const hum = r.humidity ?? "";
    lines.push([time, temp, precip, wind, hum].join(","));
  }
  const csv = lines.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildCSV(records: (WeatherRecord | AggregatedWeatherRecord)[]): string {
  const headers = ["time", "temperature_C", "precipitation_mm", "wind_speed_kmh", "humidity_percent"];
  const lines = [headers.join(",")];
  for (const r of records) {
    lines.push([r.time, r.temperature ?? "", r.precipitation ?? "", r.windSpeed ?? "", r.humidity ?? ""].join(","));
  }
  return lines.join("\n");
}
