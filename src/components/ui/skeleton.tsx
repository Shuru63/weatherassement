import { cn } from "@/lib/utils";
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-[#E6EAF0] dark:bg-[#2A3445]", className)} />;
}
export function ChartSkeleton() {
  return (
    <div className="flex h-[280px] flex-col gap-3 p-5">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="flex-1 w-full" />
      <div className="flex gap-2"><Skeleton className="h-3 w-16" /><Skeleton className="h-3 w-16" /><Skeleton className="h-3 w-16" /></div>
    </div>
  );
}
export function KpiSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E6EAF0] dark:border-[#2A3445] bg-white dark:bg-[#171D29] p-5 space-y-3">
      <Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-28" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" />
    </div>
  );
}
