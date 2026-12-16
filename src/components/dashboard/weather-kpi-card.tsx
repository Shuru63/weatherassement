"use client";
import { Thermometer, CloudRain, Wind, Droplets } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { MetricStatistics, WeatherMetric } from "@/types/weather.types";
import { METRIC_CONFIG } from "@/types/weather.types";
import { formatDateTime } from "@/lib/date-utils";

const ICONS: Record<WeatherMetric, typeof Thermometer> = {
  temperature: Thermometer, precipitation: CloudRain, windSpeed: Wind, humidity: Droplets,
};

interface Props {
  metric: WeatherMetric;
  stats: MetricStatistics;
  primaryLabel: string;
  primaryValue: number | null;
  dateRange: string;
}

function fmt(v: number | null, decimals: number = 1): string {
  if (v === null || isNaN(v)) return "—";
  return v.toFixed(decimals);
}

export function WeatherKpiCard({ metric, stats, primaryLabel, primaryValue, dateRange }: Props) {
  const cfg = METRIC_CONFIG[metric];
  const Icon = ICONS[metric];
  return (
    <Card className="p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${cfg.color}18`, color: cfg.color }}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#687386] dark:text-[#9AA8BC]">{cfg.label}</p>
            <p className="text-[11px] text-[#9AA8BC]">{primaryLabel}</p>
          </div>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: `${cfg.color}15`, color: cfg.color }}>{cfg.unit}</span>
      </div>
      <p className="mt-4 text-[28px] leading-none font-bold tracking-tight text-[#172033] dark:text-white">
        {fmt(primaryValue)}<span className="text-sm font-medium text-[#687386] dark:text-[#9AA8BC] ml-1">{cfg.unit}</span>
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#E6EAF0] dark:border-[#2A3445] pt-3">
        <div><p className="text-[10px] uppercase tracking-wide text-[#9AA8BC]">Min</p><p className="text-xs font-semibold text-[#172033] dark:text-white mt-0.5">{fmt(stats.min)}</p></div>
        <div><p className="text-[10px] uppercase tracking-wide text-[#9AA8BC]">Max</p><p className="text-xs font-semibold text-[#172033] dark:text-white mt-0.5">{fmt(stats.max)}</p></div>
        <div><p className="text-[10px] uppercase tracking-wide text-[#9AA8BC]">Avg</p><p className="text-xs font-semibold text-[#172033] dark:text-white mt-0.5">{fmt(stats.avg)}</p></div>
      </div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-[#687386] dark:text-[#9AA8BC]">
        <span>Latest: <span className="font-medium text-[#172033] dark:text-white">{fmt(stats.latest)}</span> {cfg.unit}</span>
        <span className="truncate ml-2">{stats.latestTime ? formatDateTime(stats.latestTime) : "No data"}</span>
      </div>
      <p className="mt-2 text-[10px] text-[#9AA8BC] truncate">{dateRange} · {stats.count.toLocaleString()} obs</p>
    </Card>
  );
}
