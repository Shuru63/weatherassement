import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/providers/query-provider";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Weather Intelligence — Historical Weather Analytics",
  description: "Explore six years of hourly historical weather data with interactive charts, KPI statistics and a high-performance data explorer powered by the Open-Meteo Archive API.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} bg-[#F5F7FA] dark:bg-[#10141D] text-[#172033] dark:text-[#F1F5FC] antialiased`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
