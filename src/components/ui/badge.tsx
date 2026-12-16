import * as React from "react";
import { cn } from "@/lib/utils";
export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border border-[#E6EAF0] dark:border-[#2A3445] bg-[#F5F7FA] dark:bg-[#1D2635] px-2 py-0.5 text-[11px] font-medium text-[#687386] dark:text-[#9AA8BC]", className)} {...props} />;
}
