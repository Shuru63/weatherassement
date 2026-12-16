"use client";
import { LayoutDashboard, LineChart, Database, MapPin, Settings, Info, CloudSun, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { section: "MAIN", items: [
    { icon: LayoutDashboard, label: "Overview", active: true },
    { icon: LineChart, label: "Historical Analytics", active: false },
    { icon: Database, label: "Data Explorer", active: false },
  ]},
  { section: "LOCATIONS", items: [
    { icon: MapPin, label: "Saved Locations", active: false },
    { icon: MapPin, label: "Add Location", active: false },
  ]},
  { section: "SYSTEM", items: [
    { icon: Settings, label: "Settings", active: false },
    { icon: Info, label: "API Information", active: false },
    { icon: Info, label: "About", active: false },
  ]},
];

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }: Props) {
  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 h-16 border-b border-[#E6EAF0] dark:border-[#2A3445] shrink-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#315CF5] text-white shadow-sm">
          <CloudSun className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight text-[#172033] dark:text-white truncate">Weather Intelligence</p>
            <p className="text-[11px] text-[#687386] dark:text-[#9AA8BC]">Climate Analytics</p>
          </div>
        )}
        <button onClick={onCloseMobile} className="ml-auto lg:hidden text-[#687386] hover:text-black dark:hover:text-white" aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV.map((group) => (
          <div key={group.section}>
            {!collapsed && <p className="px-2 mb-2 text-[10px] font-semibold tracking-[0.12em] text-[#9AA8BC]">{group.section}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.label}>
                  <a href="#" onClick={(e) => e.preventDefault()} title={collapsed ? item.label : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors relative",
                      item.active
                        ? "bg-[#315CF5]/10 text-[#315CF5] font-medium dark:bg-[#315CF5]/20 dark:text-[#7A9BFF]"
                        : "text-[#687386] dark:text-[#9AA8BC] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] hover:text-[#172033] dark:hover:text-white"
                    )}>
                    {item.active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[#315CF5]" />}
                    <item.icon className="h-[18px] w-[18px] shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-[#E6EAF0] dark:border-[#2A3445] shrink-0">
        {!collapsed && (
          <div className="rounded-xl bg-[#F5F7FA] dark:bg-[#1D2635] p-3">
            <p className="text-xs font-semibold text-[#172033] dark:text-white">Open-Meteo Archive</p>
            <p className="text-[11px] text-[#687386] dark:text-[#9AA8BC] mt-0.5 leading-relaxed">Historical hourly data · No API key required</p>
            <div className="mt-2 flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /><span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Connected</span></div>
          </div>
        )}
        <button onClick={onToggle} className="hidden lg:flex mt-2 w-full items-center justify-center gap-2 rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] py-2 text-xs text-[#687386] dark:text-[#9AA8BC] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] transition" aria-label="Toggle sidebar">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /> Collapse</>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className={cn("hidden lg:flex fixed inset-y-0 left-0 z-30 flex-col border-r border-[#E6EAF0] dark:border-[#2A3445] bg-white dark:bg-[#171D29] transition-all duration-200", collapsed ? "w-[72px]" : "w-[240px]")}>
        {content}
      </aside>
      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 w-[260px] bg-white dark:bg-[#171D29] shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}
