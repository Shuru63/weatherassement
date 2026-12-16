import type { WeatherFilters, WeatherApiData, ApiResponse } from "@/types/weather.types";

export async function fetchWeather(filters: WeatherFilters, signal?: AbortSignal): Promise<WeatherApiData> {
  const params = new URLSearchParams({
    latitude: String(filters.latitude),
    longitude: String(filters.longitude),
    start_date: filters.startDate,
    end_date: filters.endDate,
    timezone: filters.timezone,
    resolution: filters.resolution,
    metrics: filters.metrics.join(","),
  });
  const res = await fetch(`/api/weather?${params.toString()}`, { signal });
  const json: ApiResponse<WeatherApiData> = await res.json();
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error?.message ?? `Request failed (${res.status})`);
  }
  return json.data;
}
