import type { WeatherRecord } from "@/types/weather.types";

interface CacheEntry {
  records: WeatherRecord[];
  fetchedAt: number;
  source: "open-meteo" | "mock";
  chunksTotal: number;
  chunksSucceeded: number;
}

const cache = new Map<string, CacheEntry>();
const MAX_ENTRIES = 50;
const TTL_MS = 1000 * 60 * 30; // 30 minutes

export function cacheKey(lat: number, lon: number, start: string, end: string, timezone: string): string {
  return `${lat.toFixed(4)}|${lon.toFixed(4)}|${start}|${end}|${timezone}`;
}

export function getCached(key: string): CacheEntry | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > TTL_MS) { cache.delete(key); return null; }
  return entry;
}

export function setCached(key: string, entry: CacheEntry) {
  if (cache.size >= MAX_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, entry);
}

export function clearCache() { cache.clear(); }
