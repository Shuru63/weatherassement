export type WeatherMetric = "temperature" | "precipitation" | "windSpeed" | "humidity";
export type WeatherResolution = "hourly" | "daily" | "weekly";

export interface Location {
  id: string;
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  isCustom?: boolean;
}

export interface WeatherRecord {
  time: string; // ISO string
  timestamp: number;
  temperature: number | null;
  precipitation: number | null;
  windSpeed: number | null;
  humidity: number | null;
}

export interface AggregatedWeatherRecord {
  periodStart: string;
  periodEnd: string;
  timestamp: number;
  temperatureAvg: number | null;
  temperatureMin: number | null;
  temperatureMax: number | null;
  precipitationTotal: number | null;
  precipitationMax: number | null;
  windSpeedAvg: number | null;
  windSpeedMax: number | null;
  humidityAvg: number | null;
  humidityMin: number | null;
  humidityMax: number | null;
  observationCount: number;
  // unified fields for chart/table compatibility
  temperature: number | null;
  precipitation: number | null;
  windSpeed: number | null;
  humidity: number | null;
  time: string;
}

export interface MetricStatistics {
  min: number | null;
  max: number | null;
  avg: number | null;
  total: number | null;
  latest: number | null;
  latestTime: string | null;
  count: number;
}

export interface WeatherSummary {
  temperature: MetricStatistics;
  precipitation: MetricStatistics;
  windSpeed: MetricStatistics;
  humidity: MetricStatistics;
}

export interface WeatherFilters {
  latitude: number;
  longitude: number;
  timezone: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  metrics: WeatherMetric[];
  resolution: WeatherResolution;
  locationName?: string;
}

export interface WeatherMetadata {
  source: "open-meteo" | "mock";
  recordCount: number;
  hourlyRecordCount: number;
  resolution: WeatherResolution;
  completeness: number; // 0-1
  fetchedAt: string;
  chunksTotal: number;
  chunksSucceeded: number;
  partialFailure: boolean;
  timezone: string;
}

export interface WeatherApiData {
  location: Location;
  metadata: WeatherMetadata;
  records: (WeatherRecord | AggregatedWeatherRecord)[];
  summary: WeatherSummary;
  resolution: WeatherResolution;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: { code: string; message: string; retryable?: boolean } | null;
}

export const METRIC_CONFIG: Record<WeatherMetric, { label: string; unit: string; color: string; apiVar: string }> = {
  temperature: { label: "Temperature", unit: "°C", color: "#F28B42", apiVar: "temperature_2m" },
  precipitation: { label: "Precipitation", unit: "mm", color: "#3989E8", apiVar: "precipitation" },
  windSpeed: { label: "Wind Speed", unit: "km/h", color: "#18A999", apiVar: "wind_speed_10m" },
  humidity: { label: "Humidity", unit: "%", color: "#8871D8", apiVar: "relative_humidity_2m" },
};

export const PREDEFINED_LOCATIONS: Location[] = [
  { id: "new-delhi", name: "New Delhi", country: "India", latitude: 28.61, longitude: 77.2, timezone: "Asia/Kolkata" },
  { id: "mumbai", name: "Mumbai", country: "India", latitude: 19.07, longitude: 72.87, timezone: "Asia/Kolkata" },
  { id: "bengaluru", name: "Bengaluru", country: "India", latitude: 12.97, longitude: 77.59, timezone: "Asia/Kolkata" },
  { id: "london", name: "London", country: "UK", latitude: 51.51, longitude: -0.13, timezone: "Europe/London" },
  { id: "new-york", name: "New York", country: "USA", latitude: 40.71, longitude: -74.01, timezone: "America/New_York" },
  { id: "tokyo", name: "Tokyo", country: "Japan", latitude: 35.68, longitude: 139.69, timezone: "Asia/Tokyo" },
];
