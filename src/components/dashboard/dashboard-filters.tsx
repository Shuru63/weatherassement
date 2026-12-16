"use client";
import { useState } from "react";
import { Search, RotateCcw, SlidersHorizontal, X, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Location, WeatherFilters, WeatherMetric, WeatherResolution } from "@/types/weather.types";
import { METRIC_CONFIG } from "@/types/weather.types";
import { format, subDays } from "date-fns";

interface Props {
  filters: WeatherFilters;
  onApply: (f: WeatherFilters) => void;
  onReset: () => void;
  locations: Location[];
  isFetching: boolean;
}

const QUICK_RANGES = [
  { label: "7D", days: 7 }, { label: "30D", days: 30 }, { label: "90D", days: 90 },
  { label: "1Y", days: 365 }, { label: "3Y", days: 1095 }, { label: "6Y", days: 2190 },
];

export function DashboardFilters({ filters, onApply, onReset, locations, isFetching }: Props) {
  const [draft, setDraft] = useState<WeatherFilters>(filters);
  const [error, setError] = useState<string | null>(null);
  const [showCustom, setShowCustom] = useState(false);
  const [newLoc, setNewLoc] = useState({ name: "", latitude: "", longitude: "", timezone: "Asia/Kolkata" });

  const update = (patch: Partial<WeatherFilters>) => setDraft((d) => ({ ...d, ...patch }));

  const toggleMetric = (m: WeatherMetric) => {
    const has = draft.metrics.includes(m);
    if (has && draft.metrics.length === 1) return;
    update({ metrics: has ? draft.metrics.filter((x) => x !== m) : [...draft.metrics, m] });
  };

  const applyQuick = (days: number) => {
    const end = format(new Date(), "yyyy-MM-dd");
    const start = format(subDays(new Date(), days), "yyyy-MM-dd");
    update({ startDate: start, endDate: end });
  };

  const handleApply = () => {
    if (isNaN(draft.latitude) || draft.latitude < -90 || draft.latitude > 90) { setError("Latitude must be between -90 and 90."); return; }
    if (isNaN(draft.longitude) || draft.longitude < -180 || draft.longitude > 180) { setError("Longitude must be between -180 and 180."); return; }
    if (!draft.startDate || !draft.endDate) { setError("Both start and end dates are required."); return; }
    if (new Date(draft.startDate) > new Date(draft.endDate)) { setError("Start date must not exceed end date."); return; }
    if (draft.metrics.length === 0) { setError("Select at least one metric."); return; }
    setError(null);
    onApply(draft);
  };

  const handleLocationSelect = (id: string) => {
    const loc = locations.find((l) => l.id === id);
    if (loc) update({ latitude: loc.latitude, longitude: loc.longitude, timezone: loc.timezone, locationName: loc.name });
  };

  const handleAddLocation = async () => {
    const lat = parseFloat(newLoc.latitude), lon = parseFloat(newLoc.longitude);
    if (!newLoc.name.trim() || isNaN(lat) || isNaN(lon)) { setError("Location name, latitude and longitude are required."); return; }
    try {
      const res = await fetch("/api/locations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newLoc.name, latitude: lat, longitude: lon, timezone: newLoc.timezone }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to save location");
      update({ latitude: lat, longitude: lon, timezone: newLoc.timezone, locationName: newLoc.name });
      setNewLoc({ name: "", latitude: "", longitude: "", timezone: "Asia/Kolkata" });
      setShowCustom(false);
      setError(null);
      // trigger refetch of locations via reload of query — parent will refetch on next render; force apply
      onApply({ ...draft, latitude: lat, longitude: lon, timezone: newLoc.timezone, locationName: newLoc.name });
    } catch (e) { setError((e as Error).message); }
  };

  const activeLocation = locations.find((l) => l.latitude === draft.latitude && l.longitude === draft.longitude);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#315CF5]" />
          <h2 className="text-sm font-semibold text-[#172033] dark:text-white">Filters</h2>
        </div>
        <div className="flex flex-wrap gap-1.5 ml-auto">
          {QUICK_RANGES.map((q) => (
            <button key={q.label} onClick={() => applyQuick(q.days)} className="rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] px-2.5 py-1 text-[11px] font-medium text-[#687386] dark:text-[#9AA8BC] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] hover:text-[#315CF5] transition">{q.label}</button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <div className="sm:col-span-2">
          <Label>Location</Label>
          <div className="flex gap-2">
            <Select value={activeLocation?.id ?? "custom"} onChange={(e) => handleLocationSelect(e.target.value)}>
              <option value="custom">Custom Coordinates</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}{l.country ? `, ${l.country}` : ""}</option>)}
            </Select>
            <button onClick={() => setShowCustom(!showCustom)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635]" aria-label="Add location"><Plus className="h-4 w-4" /></button>
          </div>
        </div>
        <div><Label>Latitude</Label><Input type="number" step="0.01" value={draft.latitude} onChange={(e) => update({ latitude: parseFloat(e.target.value) })} /></div>
        <div><Label>Longitude</Label><Input type="number" step="0.01" value={draft.longitude} onChange={(e) => update({ longitude: parseFloat(e.target.value) })} /></div>
        <div><Label>Start Date</Label><Input type="date" value={draft.startDate} onChange={(e) => update({ startDate: e.target.value })} /></div>
        <div><Label>End Date</Label><Input type="date" value={draft.endDate} onChange={(e) => update({ endDate: e.target.value })} /></div>
      </div>

      {showCustom && (
        <div className="mt-4 rounded-xl border border-dashed border-[#E6EAF0] dark:border-[#2A3445] bg-[#F5F7FA] dark:bg-[#1D2635] p-4">
          <p className="text-xs font-semibold text-[#172033] dark:text-white mb-3">Add Saved Location</p>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="col-span-2"><Label>Name</Label><Input placeholder="e.g. Jaipur" value={newLoc.name} onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })} /></div>
            <div><Label>Latitude</Label><Input type="number" step="0.01" placeholder="26.91" value={newLoc.latitude} onChange={(e) => setNewLoc({ ...newLoc, latitude: e.target.value })} /></div>
            <div><Label>Longitude</Label><Input type="number" step="0.01" placeholder="75.79" value={newLoc.longitude} onChange={(e) => setNewLoc({ ...newLoc, longitude: e.target.value })} /></div>
            <div><Label>Timezone</Label><Input placeholder="Asia/Kolkata" value={newLoc.timezone} onChange={(e) => setNewLoc({ ...newLoc, timezone: e.target.value })} /></div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={handleAddLocation}>Save Location</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowCustom(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div>
          <Label>Metrics</Label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(METRIC_CONFIG) as WeatherMetric[]).map((m) => {
              const active = draft.metrics.includes(m);
              const cfg = METRIC_CONFIG[m];
              return (
                <button key={m} onClick={() => toggleMetric(m)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${active ? "border-transparent text-white" : "border-[#E6EAF0] dark:border-[#2A3445] text-[#687386] dark:text-[#9AA8BC] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635]"}`}
                  style={active ? { backgroundColor: cfg.color } : undefined}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: active ? "#fff" : cfg.color }} />
                  {cfg.label} <span className="opacity-70">{cfg.unit}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <Label>Resolution</Label>
          <div className="flex rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] overflow-hidden">
            {(["hourly", "daily", "weekly"] as WeatherResolution[]).map((r) => (
              <button key={r} onClick={() => update({ resolution: r })}
                className={`px-4 py-2 text-xs font-medium capitalize transition ${draft.resolution === r ? "bg-[#315CF5] text-white" : "bg-white dark:bg-[#1D2635] text-[#687386] dark:text-[#9AA8BC] hover:bg-[#F5F7FA] dark:hover:bg-[#232E42]"}`}>{r}</button>
            ))}
          </div>
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={() => { setDraft(filters); setError(null); }}><RotateCcw className="h-3.5 w-3.5" /> Reset</Button>
          <Button onClick={handleApply} loading={isFetching}><Search className="h-3.5 w-3.5" /> Apply Filters</Button>
        </div>
      </div>

      {error && <div className="mt-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-600 dark:text-red-400 flex items-center gap-2"><X className="h-3.5 w-3.5" />{error}</div>}

      {draft.resolution === "hourly" && (() => {
        const days = Math.round((new Date(draft.endDate).getTime() - new Date(draft.startDate).getTime()) / 86400000);
        return days > 366 ? (
          <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
            ⚡ Hourly mode over {days.toLocaleString()} days fetches ~{(days * 24).toLocaleString()} records and takes longer. Switch to <button onClick={() => update({ resolution: "daily" })} className="font-semibold underline">Daily</button> for a ~24× faster load.
          </div>
        ) : null;
      })()}

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge>{draft.locationName ?? "Custom"} · {draft.latitude.toFixed(2)}, {draft.longitude.toFixed(2)}</Badge>
        <Badge>{draft.startDate} → {draft.endDate}</Badge>
        <Badge className="capitalize">{draft.resolution} resolution</Badge>
        <Badge>{draft.metrics.length} metric{draft.metrics.length !== 1 ? "s" : ""} selected</Badge>
      </div>
    </Card>
  );
}
