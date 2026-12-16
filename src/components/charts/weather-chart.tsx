"use client";
import { useEffect, useRef, useMemo } from "react";
import * as echarts from "echarts";
import { Download, AlertCircle, Inbox } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartSkeleton } from "@/components/ui/skeleton";
import type { WeatherMetric, WeatherRecord, AggregatedWeatherRecord, WeatherResolution } from "@/types/weather.types";
import { METRIC_CONFIG } from "@/types/weather.types";
import { downsampleForChart, aggregatePrecipitationBuckets } from "@/lib/downsampling";
import { formatChartDate } from "@/lib/date-utils";

interface Props {
  metric: WeatherMetric;
  records: (WeatherRecord | AggregatedWeatherRecord)[];
  resolution: WeatherResolution;
  loading: boolean;
  error: string | null;
  dark: boolean;
  onRetry?: () => void;
}

export function WeatherChart({ metric, records, resolution, loading, error, dark, onRetry }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const cfg = METRIC_CONFIG[metric];
  const isPrecip = metric === "precipitation";

  const chartData = useMemo(() => {
    if (records.length === 0) return [];
    const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp);
    if (isPrecip) {
      const buckets = aggregatePrecipitationBuckets(sorted, (d) => d[metric], 1500);
      return buckets.map((b) => [b.timestamp, b.value]);
    }
    const downsampled = downsampleForChart(sorted, (d) => d[metric], 2000);
    return downsampled.map((d) => [d.timestamp, d[metric]]);
  }, [records, metric, isPrecip]);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!chartRef.current) {
      chartRef.current = echarts.init(containerRef.current, dark ? "dark" : undefined, { renderer: "canvas" });
    } else if (dark) {
      chartRef.current.dispose();
      chartRef.current = echarts.init(containerRef.current, "dark", { renderer: "canvas" });
    } else {
      chartRef.current.dispose();
      chartRef.current = echarts.init(containerRef.current, undefined, { renderer: "canvas" });
    }
    const chart = chartRef.current;
    const textColor = dark ? "#9AA8BC" : "#687386";
    const splitLine = dark ? "#2A3445" : "#E6EAF0";

    const option: echarts.EChartsCoreOption = {
      backgroundColor: "transparent",
      animation: true,
      animationDuration: 400,
      grid: { left: 56, right: 16, top: 36, bottom: 64 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "cross", label: { backgroundColor: cfg.color } },
        formatter: (params: unknown) => {
          const p = (params as { value: [number, number]; seriesName: string }[])[0];
          if (!p) return "";
          const date = formatChartDate(new Date(p.value[0]).toISOString(), resolution);
          const val = p.value[1] !== null && p.value[1] !== undefined ? Number(p.value[1]).toFixed(2) : "—";
          return `<div style="font-weight:600;margin-bottom:4px">${date}</div><div>${cfg.label}: <b>${val} ${cfg.unit}</b></div>`;
        },
        backgroundColor: dark ? "#1D2635" : "#fff",
        borderColor: splitLine,
        textStyle: { color: dark ? "#F1F5FC" : "#172033", fontSize: 12 },
      },
      legend: { show: true, top: 0, right: 0, textStyle: { color: textColor, fontSize: 11 }, icon: "roundRect" },
      xAxis: {
        type: "time",
        axisLabel: { color: textColor, fontSize: 11, formatter: (v: number) => formatChartDate(new Date(v).toISOString(), resolution) },
        axisLine: { lineStyle: { color: splitLine } },
        splitLine: { lineStyle: { color: splitLine, opacity: 0.5 } },
      },
      yAxis: {
        type: "value",
        name: cfg.unit,
        nameTextStyle: { color: textColor, fontSize: 11 },
        axisLabel: { color: textColor, fontSize: 11 },
        splitLine: { lineStyle: { color: splitLine, opacity: 0.5 } },
        scale: true,
      },
      dataZoom: [
        { type: "inside", xAxisIndex: 0, zoomOnMouseWheel: true, moveOnMouseMove: true, moveOnMouseWheel: false },
        { type: "slider", xAxisIndex: 0, bottom: 8, height: 20, borderColor: splitLine, fillerColor: `${cfg.color}22`, handleStyle: { color: cfg.color }, textStyle: { color: textColor, fontSize: 10 } },
      ],
      series: isPrecip
        ? [{
            name: cfg.label, type: "bar", data: chartData, itemStyle: { color: cfg.color, borderRadius: [3, 3, 0, 0] },
            barWidth: "60%", emphasis: { itemStyle: { color: "#2563EB" } },
          }]
        : [{
            name: cfg.label, type: "line", data: chartData, smooth: 0.15, symbol: "none",
            lineStyle: { color: cfg.color, width: 2 }, itemStyle: { color: cfg.color },
            areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: `${cfg.color}33` }, { offset: 1, color: `${cfg.color}00` }]) },
            sampling: "lttb", large: true, largeThreshold: 2000,
            markPoint: { data: [{ type: "max", name: "Max" }, { type: "min", name: "Min" }], label: { color: textColor, fontSize: 10 }, itemStyle: { color: cfg.color } },
          }],
    };
    chart.setOption(option, true);
    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [chartData, metric, cfg, dark, resolution, isPrecip]);

  useEffect(() => () => { chartRef.current?.dispose(); chartRef.current = null; }, []);

  const handleExport = () => {
    if (!chartRef.current) return;
    const url = chartRef.current.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: dark ? "#171D29" : "#ffffff" });
    const a = document.createElement("a");
    a.href = url; a.download = `${metric}-chart.png`; a.click();
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cfg.color }} />
            {cfg.label}
          </CardTitle>
          <p className="text-[11px] text-[#687386] dark:text-[#9AA8BC] mt-0.5">{isPrecip ? "Bar" : "Line"} chart · {cfg.unit} · {resolution} · {records.length.toLocaleString()} points</p>
        </div>
        <button onClick={handleExport} disabled={loading || !!error} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] disabled:opacity-40 transition" aria-label={`Export ${cfg.label} chart as PNG`}>
          <Download className="h-4 w-4 text-[#687386] dark:text-[#9AA8BC]" />
        </button>
      </CardHeader>
      <div className="px-2 pb-2">
        {loading ? <ChartSkeleton /> : error ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center px-6">
            <AlertCircle className="h-8 w-8 text-red-400" />
            <p className="text-sm font-medium text-[#172033] dark:text-white">Failed to load chart data</p>
            <p className="text-xs text-[#687386] dark:text-[#9AA8BC] max-w-xs">{error}</p>
            {onRetry && <button onClick={onRetry} className="text-xs font-medium text-[#315CF5] hover:underline">Retry</button>}
          </div>
        ) : records.length === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center px-6">
            <Inbox className="h-8 w-8 text-[#9AA8BC]" />
            <p className="text-sm font-medium text-[#172033] dark:text-white">No data available</p>
            <p className="text-xs text-[#687386] dark:text-[#9AA8BC]">Try adjusting the date range or location.</p>
          </div>
        ) : (
          <div ref={containerRef} className="h-[280px] w-full" role="img" aria-label={`${cfg.label} chart`} />
        )}
      </div>
    </Card>
  );
}
