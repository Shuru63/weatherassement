"use client";
import { useQuery } from "@tanstack/react-query";
import type { WeatherFilters } from "@/types/weather.types";
import { fetchWeather } from "@/lib/api-client";

export function useWeatherData(filters: WeatherFilters, enabled: boolean = true) {
  return useQuery({
    queryKey: ["weather", filters.latitude, filters.longitude, filters.startDate, filters.endDate, filters.timezone, filters.resolution, filters.metrics.join(",")],
    queryFn: ({ signal }) => fetchWeather(filters, signal),
    enabled,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
}

export function useLocations() {
  return useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      const res = await fetch("/api/locations");
      const json = await res.json();
      return json.data as import("@/types/weather.types").Location[];
    },
    staleTime: 1000 * 60 * 10,
  });
}
