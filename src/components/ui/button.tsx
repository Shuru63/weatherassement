import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, children, disabled, ...props }, ref) => {
    const variants = {
      primary: "bg-[#315CF5] text-white hover:bg-[#2549C9] shadow-sm",
      secondary: "bg-white dark:bg-[#1D2635] text-[#172033] dark:text-[#F1F5FC] border border-[#E6EAF0] dark:border-[#2A3445] hover:bg-[#F5F7FA] dark:hover:bg-[#232E42]",
      ghost: "text-[#687386] dark:text-[#9AA8BC] hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635] hover:text-[#172033] dark:hover:text-white",
      outline: "border border-[#E6EAF0] dark:border-[#2A3445] bg-transparent hover:bg-[#F5F7FA] dark:hover:bg-[#1D2635]",
      danger: "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900",
    };
    const sizes = { sm: "h-8 px-3 text-xs", md: "h-9 px-4 text-sm", lg: "h-10 px-5 text-sm" };
    return (
      <button ref={ref} disabled={disabled || loading} className={cn(
        "inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315CF5] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
        variants[variant], sizes[size], className
      )} {...props}>
        {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
