import * as React from "react";
import { cn } from "@/lib/utils";
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(
      "flex h-9 w-full rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] bg-white dark:bg-[#1D2635] px-3 py-1 text-sm text-[#172033] dark:text-[#F1F5FC] placeholder:text-[#9AA8BC] focus:outline-none focus:ring-2 focus:ring-[#315CF5]/30 focus:border-[#315CF5] transition",
      className
    )} {...props} />
  )
);
Input.displayName = "Input";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select ref={ref} className={cn(
      "flex h-9 w-full rounded-lg border border-[#E6EAF0] dark:border-[#2A3445] bg-white dark:bg-[#1D2635] px-3 py-1 text-sm text-[#172033] dark:text-[#F1F5FC] focus:outline-none focus:ring-2 focus:ring-[#315CF5]/30 focus:border-[#315CF5] transition appearance-none",
      className
    )} {...props} />
  )
);
Select.displayName = "Select";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("block text-xs font-medium text-[#687386] dark:text-[#9AA8BC] mb-1.5", className)} {...props} />;
}
