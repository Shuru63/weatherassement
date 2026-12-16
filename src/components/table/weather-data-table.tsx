"use client";
import { useMemo, useState } from "react";
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel,
  flexRender, type ColumnDef, type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, ArrowUp, ArrowDown, Search, Download, Eye, EyeOff, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { WeatherRecord, AggregatedWeatherRecord } from "@/types/weather.types";
import { formatDateTime } from "@/lib/date-utils";
import { exportToCSV } from "@/lib/csv-export";

interface Props {
  records: (WeatherRecord | AggregatedWeatherRecord)[];
  loading: boolean;
  resolution: string;
}

type Row = { time: string; temperature: number | null; precipitation: number | null; windSpeed: number | null; humidity: number | null };

export function WeatherDataTable({ records, loading, resolution }: Props) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "time", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageSize, setPageSize] = useState(50);
  const [visibility, setVisibility] = useState<Record<string, boolean>>({ time: true, temperature: true, precipitation: true, windSpeed: true, humidity: true });

  const data: Row[] = useMemo(() => records.map((r) => ({
    time: r.time, temperature: r.temperature, precipitation: r.precipitation, windSpeed: r.windSpeed, humidity: r.humidity,
  })), [records]);

  const columns: ColumnDef<Row>[] = useMemo(() => [
    { accessorKey: "time", header: "Date / Time", cell: (ctx) => <span className="font-mono text-xs">{formatDateTime(ctx.getValue() as string)}</span> },
    { accessorKey: "temperature", header: "Temperature", cell: (ctx) => { const v = ctx.getValue() as number | null; return <span>{v !== null ? `${v.toFixed(1)} °C` : "—"}</span>; } },
    { accessorKey: "precipitation", header: "Precipitation", cell: (ctx) => { const v = ctx.getValue() as number | null; return <span className={v !== null && v > 5 ? "font-semibold text-[#3989E8]" : ""}>{v !== null ? `${v.toFixed(2)} mm` : "—"}</span>; } },
    { accessorKey: "windSpeed", header: "Wind Speed", cell: (ctx) => { const v = ctx.getValue() as number | null; return <span className={v !== null && v > 40 ? "font-semibold text-[#18A999]" : ""}>{v !== null ? `${v.toFixed(1)} km/h` : "—"}</span>; } },
    { accessorKey: "humidity", header: "Humidity", cell: (ctx) => { const v = ctx.getValue() as number | null; return <span>{v !== null ? `${Math.round(v)}%` : "—"}</span>; } },
  ], []);

  const table = useReactTable({
    data, columns,
    state: { sorting, globalFilter, pagination: { pageIndex: 0, pageSize }, columnVisibility: visibility },
    onSortingChange: setSorting, onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater({ pageIndex: table.getState().pagination.pageIndex, pageSize }) : updater;
      setPageSize(next.pageSize);
    },
    onColumnVisibilityChange: setVisibility,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(), getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });

  const filteredCount = table.getFilteredRowModel().rows.length;

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div>
          <CardTitle>Data Explorer</CardTitle>
          <p className="text-[11px] text-[#687386] dark:text-[#9AA8BC] mt-0.5">{resolution} resolution · {filteredCount.toLocaleString()} records · paginated & sortable</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9AA8BC]" />
            <Input placeholder="Search..." value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} className="pl-8 w-44 h-8 text-xs" />
          </div>
          <Select value={String(pageSize)} onChange={(e) => setPageSize(Number(e.target.value))} className="h-8 w-24 text-xs">
            <option value="25">25 / page</option><option value="50">50 / page</option><option value="100">100 / page</option>
          </Select>
          <div className="flex gap-1">
            {columns.map((c) => {
              const id = (c as { accessorKey: string }).accessorKey;
              const visible = visibility[id] !== false;
              return (
                <button key={id} onClick={() => setVisibility((v) => ({ ...v, [id]: !visible }))}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${visible ? "border-[#315CF5]/30 bg-[#315CF5]/10 text-[#315CF5]" : "border-[#E6EAF0] dark:border-[#2A3445] text-[#9AA8BC]"}`}
                  aria-label={`Toggle ${id} column`} title={id}>
                  {visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
          <Button size="sm" variant="secondary" onClick={() => exportToCSV(table.getFilteredRowModel().rows.map((r) => r.original as unknown as WeatherRecord), resolution, `weather-${resolution}.csv`)}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
        </div>
      </CardHeader>
      <div className="overflow-x-auto">
        {loading ? (
          <div className="p-5 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Inbox className="h-8 w-8 text-[#9AA8BC]" />
            <p className="text-sm font-medium text-[#172033] dark:text-white">No records found</p>
            <p className="text-xs text-[#687386] dark:text-[#9AA8BC]">Adjust filters or search terms.</p>
          </div>
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-y border-[#E6EAF0] dark:border-[#2A3445] bg-[#F5F7FA] dark:bg-[#1D2635]">
                  {hg.headers.map((header) => (
                    <th key={header.id} className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-[#687386] dark:text-[#9AA8BC]">
                      <button onClick={header.column.getToggleSortingHandler()} className="flex items-center gap-1 hover:text-[#172033] dark:hover:text-white transition">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === "asc" ? <ArrowUp className="h-3 w-3" /> : header.column.getIsSorted() === "desc" ? <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </button>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-[#E6EAF0]/60 dark:border-[#2A3445]/60 hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635]/60 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2.5 text-[#172033] dark:text-[#F1F5FC]">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {!loading && data.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-t border-[#E6EAF0] dark:border-[#2A3445]">
          <p className="text-xs text-[#687386] dark:text-[#9AA8BC]">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()} · {filteredCount.toLocaleString()} rows
          </p>
          <div className="ml-auto flex items-center gap-1">
            <Button size="sm" variant="ghost" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><ChevronLeft className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}
    </Card>
  );
}
