"use client";
import { useState, useMemo, useCallback, useEffect } from "react";
import { AlertTriangle, Info, TrendingUp, CalendarDays, Database, Clock, Loader2, Zap } from "lucide-react";
import { format, subDays } from "date-fns";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { WeatherKpiCard } from "@/components/dashboard/weather-kpi-card";
import { WeatherChart } from "@/components/charts/weather-chart";
import { WeatherDataTable } from "@/components/table/weather-data-table";
import { KpiSkeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useWeatherData, useLocations } from "@/hooks/use-weather-data";
import type { WeatherFilters, WeatherMetric } from "@/types/weather.types";

const DEFAULT_FILTERS: WeatherFilters = {
  latitude: 28.61, longitude: 77.2, timezone: "Asia/Kolkata",
  startDate: "2020-01-01", endDate: "2025-12-31",
  metrics: ["temperature", "precipitation", "windSpeed", "humidity"],
  resolution: "hourly", locationName: "New Delhi",
};

export function DashboardContent() {
  const [filters, setFilters] = useState<WeatherFilters>(DEFAULT_FILTERS);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("wi-theme");
    if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark");
      requestAnimationFrame(() => setDark(true));
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("wi-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  const { data, isLoading, isFetching, error, refetch } = useWeatherData(filters);
  const { data: locations = [] } = useLocations();

  // Elapsed-time ticker while loading (shows the user progress, not a frozen spinner)
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!isFetching) return;
    const start = Date.now();
    const id = setInterval(() => setElapsed((Date.now() - start) / 1000), 100);
    return () => {
      clearInterval(id);
      setElapsed(0);
    };
  }, [isFetching]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const handleApply = useCallback((f: WeatherFilters) => {
    setFilters(f);
    showToast("Filters applied — loading data");
  }, []);

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    showToast("Filters reset to defaults");
  }, []);

  const dateRangeLabel = useMemo(() => `${filters.startDate} → ${filters.endDate}`, [filters]);
  const records = data?.records ?? [];
  const summary = data?.summary;
  const metadata = data?.metadata;

  const kpiCards: { metric: WeatherMetric; primaryLabel: string; primaryValue: number | null }[] = useMemo(() => [
    { metric: "temperature", primaryLabel: "Average temperature", primaryValue: summary?.temperature.avg ?? null },
    { metric: "precipitation", primaryLabel: "Total precipitation", primaryValue: summary?.precipitation.total ?? null },
    { metric: "windSpeed", primaryLabel: "Average wind speed", primaryValue: summary?.windSpeed.avg ?? null },
    { metric: "humidity", primaryLabel: "Average humidity", primaryValue: summary?.humidity.avg ?? null },
  ], [summary]);

  const visibleMetrics = filters.metrics;

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#10141D] text-[#172033] dark:text-[#F1F5FC]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className={`transition-all duration-200 ${collapsed ? "lg:pl-[72px]" : "lg:pl-[240px]"}`}>
        <Header
          locationName={filters.locationName ?? "Custom Location"}
          coords={`${filters.latitude.toFixed(2)}, ${filters.longitude.toFixed(2)} · ${filters.timezone}`}
          lastRefresh={metadata?.fetchedAt ?? null}
          isFetching={isFetching}
          onRefresh={() => { refetch(); showToast("Refreshing data..."); }}
          dark={dark}
          onToggleTheme={toggleTheme}
          onOpenMobile={() => setMobileOpen(true)}
          source={metadata?.source ?? null}
        />
        <main className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Welcome */}
          <section>
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight">Weather Intelligence</h2>
            <p className="mt-1 text-sm text-[#687386] dark:text-[#9AA8BC] max-w-2xl">Explore historical weather patterns, analyze environmental trends and uncover climate insights from up to six years of observations.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge><TrendingUp className="h-3 w-3" /> {metadata ? `${metadata.hourlyRecordCount.toLocaleString()} hourly records` : "—"}</Badge>
              <Badge><CalendarDays className="h-3 w-3" /> {dateRangeLabel}</Badge>
              <Badge><Database className="h-3 w-3" /> {metadata?.source === "mock" ? "Mock fallback data" : "Open-Meteo Archive API"}</Badge>
              <Badge><Clock className="h-3 w-3" /> {filters.resolution} resolution</Badge>
            </div>
          </section>

          {/* Banners */}
          {metadata?.source === "mock" && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-4 py-3">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">External API unavailable — showing deterministic mock data</p>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">The Open-Meteo Archive API could not be reached. Mock data is clearly flagged and is not presented as live API data. Retry when connectivity is restored.</p>
              </div>
            </div>
          )}
          {metadata?.partialFailure && (
            <div className="flex items-start gap-3 rounded-xl border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/30 px-4 py-3">
              <Info className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
              <p className="text-xs text-orange-700 dark:text-orange-400">Partial data: {metadata.chunksSucceeded} of {metadata.chunksTotal} yearly chunks loaded successfully. Results may be incomplete.</p>
            </div>
          )}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-3">
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-red-700 dark:text-red-300">Failed to load weather data</p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{error.message}</p>
              </div>
              <button onClick={() => refetch()} className="text-xs font-semibold text-[#315CF5] hover:underline shrink-0">Retry</button>
            </div>
          )}

          <DashboardFilters filters={filters} onApply={handleApply} onReset={handleReset} locations={locations} isFetching={isFetching} />

          {/* KPI Cards */}
          <section aria-label="Key performance indicators">
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)}</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {kpiCards.map((k) => (
                  <WeatherKpiCard key={k.metric} metric={k.metric} stats={summary?.[k.metric] ?? { min: null, max: null, avg: null, total: null, latest: null, latestTime: null, count: 0 }} primaryLabel={k.primaryLabel} primaryValue={k.primaryValue} dateRange={dateRangeLabel} />
                ))}
              </div>
            )}
          </section>

          {/* Charts */}
          <section aria-label="Weather charts" className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {visibleMetrics.map((m) => (
              <WeatherChart key={m} metric={m} records={records} resolution={filters.resolution} loading={isLoading} error={error?.message ?? null} dark={dark} onRetry={() => refetch()} />
            ))}
            {visibleMetrics.length === 0 && (
              <div className="xl:col-span-2 rounded-2xl border border-dashed border-[#E6EAF0] dark:border-[#2A3445] p-12 text-center">
                <p className="text-sm font-medium">No metrics selected</p>
                <p className="text-xs text-[#687386] dark:text-[#9AA8BC] mt-1">Select at least one metric in the filter panel.</p>
              </div>
            )}
          </section>

          <WeatherDataTable records={records} loading={isLoading} resolution={filters.resolution} />

          <footer className="text-center text-[11px] text-[#9AA8BC] py-4">
            Weather Intelligence · Data source: Open-Meteo Historical Weather API · Canvas-rendered charts with LTTB downsampling · TanStack Query caching
          </footer>
        </main>
      </div>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#172033] dark:bg-white text-white dark:text-[#172033] px-4 py-2.5 text-xs font-medium shadow-lg animate-in fade-in slide-in-from-bottom-2">
          {toast}
        </div>
      )}
    </div>
  );
}
