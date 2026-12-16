"use client";
import { Sun, Moon, RefreshCw, Menu, MapPin, Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Props {
  locationName: string;
  coords: string;
  lastRefresh: string | null;
  isFetching: boolean;
  onRefresh: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  onOpenMobile: () => void;
  source: string | null;
}

export function Header({ locationName, coords, lastRefresh, isFetching, onRefresh, dark, onToggleTheme, onOpenMobile, source }: Props) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[#E6EAF0] dark:border-[#2A3445] bg-white/90 dark:bg-[#10141D]/90 backdrop-blur px-4 sm:px-6 lg:px-8">
      <button onClick={onOpenMobile} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635]" aria-label="Open menu"><Menu className="h-5 w-5 text-[#172033] dark:text-white" /></button>
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs text-[#687386] dark:text-[#9AA8BC]">
          <span>Dashboard</span><span>/</span><span className="text-[#172033] dark:text-white font-medium truncate">Overview</span>
        </div>
        <h1 className="text-base sm:text-lg font-bold text-[#172033] dark:text-white leading-tight truncate">Weather Intelligence</h1>
      </div>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="hidden md:flex items-center gap-2 rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] bg-[#F5F7FA] dark:bg-[#1D2635] px-3 py-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#315CF5]" />
          <div className="leading-tight">
            <p className="text-xs font-semibold text-[#172033] dark:text-white">{locationName}</p>
            <p className="text-[10px] text-[#687386] dark:text-[#9AA8BC]">{coords}</p>
          </div>
        </div>
        <Badge className="hidden sm:inline-flex"><Database className="h-3 w-3" /> {source === "mock" ? "Mock Data (API unavailable)" : "Open-Meteo Historical Data"}</Badge>
        <span className="hidden xl:block text-[11px] text-[#687386] dark:text-[#9AA8BC]">
          {lastRefresh ? `Updated ${new Date(lastRefresh).toLocaleTimeString()}` : "Not yet loaded"}
        </span>
        <button onClick={onRefresh} disabled={isFetching} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] transition disabled:opacity-50" aria-label="Refresh data">
          <RefreshCw className={`h-4 w-4 text-[#687386] dark:text-[#9AA8BC] ${isFetching ? "animate-spin" : ""}`} />
        </button>
        <button onClick={onToggleTheme} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] transition" aria-label="Toggle theme">
          {dark ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-[#687386]" />}
        </button>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#315CF5] text-white text-xs font-bold shrink-0">WI</div>
      </div>
    </header>
  );
}
