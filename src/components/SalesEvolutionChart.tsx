"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { format, subDays, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { TrendingUp, BarChart3, LineChart } from "lucide-react";
import { type HistoryEntry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface SalesEvolutionChartProps {
  historyEntries: HistoryEntry[];
  isLoading?: boolean;
}

interface DailySalesData {
  date: string;
  formattedDate: string;
  fullDate: string;
  sales: number;
  encaissement: number;
  sessions: number;
  managers: string[];
}

function formatCompact(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(".0", "")}M`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return value.toString();
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload || !payload.length) return null;

  const data: DailySalesData = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-md space-y-2 text-xs min-w-[210px]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
        <span className="font-bold text-slate-900 capitalize">{data.fullDate}</span>
        <span className="text-[11px] font-medium text-slate-500">
          {data.sessions} {data.sessions > 1 ? "sessions" : "session"}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-500">Ventes théoriques</span>
          <span className="font-bold font-mono text-[#0A192F] tabular-nums">
            {data.sales.toLocaleString()} FCFA
          </span>
        </div>
        {data.encaissement > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Encaissement</span>
            <span className="font-semibold font-mono text-emerald-700 tabular-nums">
              {data.encaissement.toLocaleString()} FCFA
            </span>
          </div>
        )}
        {data.managers && data.managers.length > 0 && (
          <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-500">
            Gérant : <span className="font-medium text-slate-800">{data.managers.join(", ")}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default function SalesEvolutionChart({
  historyEntries,
  isLoading = false,
}: SalesEvolutionChartProps) {
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const { chartData, totalSales, averageSales, bestDay, totalSessions } = useMemo(() => {
    if (!historyEntries || historyEntries.length === 0) {
      return {
        chartData: [] as DailySalesData[],
        totalSales: 0,
        averageSales: 0,
        bestDay: null as DailySalesData | null,
        totalSessions: 0,
      };
    }

    const now = new Date();
    const thirtyDaysAgo = subDays(startOfDay(now), 30);

    const recentEntries = historyEntries.filter((entry) => {
      if (!entry || entry.isDeleted) return false;
      const entryDate = new Date(entry.date);
      return !isNaN(entryDate.getTime()) && entryDate >= thirtyDaysAgo;
    });

    const dateMap = new Map<string, DailySalesData>();

    recentEntries.forEach((entry) => {
      const dateObj = new Date(entry.date);
      const dateKey = format(dateObj, "yyyy-MM-dd");
      const salesAmount = typeof entry.theoreticalSales === "number" ? entry.theoreticalSales : 0;
      const encaissementAmount = typeof entry.encaissement === "number" ? entry.encaissement : 0;

      const existing = dateMap.get(dateKey) || {
        date: dateKey,
        formattedDate: format(dateObj, "dd MMM", { locale: fr }),
        fullDate: format(dateObj, "d MMMM yyyy", { locale: fr }),
        sales: 0,
        encaissement: 0,
        sessions: 0,
        managers: [] as string[],
      };

      existing.sales += salesAmount;
      existing.encaissement += encaissementAmount;
      existing.sessions += 1;
      if (entry.managerName && !existing.managers.includes(entry.managerName)) {
        existing.managers.push(entry.managerName);
      }

      dateMap.set(dateKey, existing);
    });

    const sortedData = Array.from(dateMap.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const sumSales = sortedData.reduce((acc, curr) => acc + curr.sales, 0);
    const sumSessions = sortedData.reduce((acc, curr) => acc + curr.sessions, 0);
    const avg = sortedData.length > 0 ? Math.round(sumSales / sortedData.length) : 0;
    const maxDay = sortedData.reduce(
      (max, item) => (!max || item.sales > max.sales ? item : max),
      null as DailySalesData | null
    );

    return {
      chartData: sortedData,
      totalSales: sumSales,
      averageSales: avg,
      bestDay: maxDay,
      totalSessions: sumSessions,
    };
  }, [historyEntries]);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 no-print">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-8 w-32" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
        <Skeleton className="h-[250px] w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 no-print space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Évolution des ventes
            </h3>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-medium text-slate-500">30 derniers jours</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Chiffre d’affaires généré à partir des inventaires enregistrés
          </p>
        </div>

        {chartData.length > 0 && (
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setChartType("area")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap",
                chartType === "area"
                  ? "bg-white text-[#0A192F] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <LineChart className="h-3.5 w-3.5" />
              Courbe
            </button>
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap",
                chartType === "bar"
                  ? "bg-white text-[#0A192F] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Barres
            </button>
          </div>
        )}
      </div>

      {/* KPI Summary Row */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Ventes (30j)</p>
            <p className="text-lg font-bold font-mono text-[#0A192F] tabular-nums mt-0.5">
              {totalSales.toLocaleString()} <span className="text-xs font-normal text-slate-500">FCFA</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Moyenne / Jour</p>
            <p className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {averageSales.toLocaleString()} <span className="text-xs font-normal text-slate-500">FCFA</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Meilleure Journée</p>
            <p className="text-lg font-bold font-mono text-amber-700 tabular-nums mt-0.5">
              {bestDay ? (
                <>
                  {bestDay.sales.toLocaleString()}{" "}
                  <span className="text-xs font-sans font-normal text-slate-500">
                    ({bestDay.formattedDate})
                  </span>
                </>
              ) : (
                "—"
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Sessions Validées</p>
            <p className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {totalSessions}{" "}
              <span className="text-xs font-sans font-normal text-slate-500">
                {totalSessions > 1 ? "inventaires" : "inventaire"}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Chart Canvas or Empty State */}
      {chartData.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center p-10 rounded-lg bg-slate-50 border border-dashed border-slate-200 space-y-2">
          <TrendingUp className="h-6 w-6 text-slate-400" />
          <h4 className="text-sm font-semibold text-slate-900">
            Aucune vente enregistrée sur les 30 derniers jours
          </h4>
          <p className="text-xs text-slate-500 max-w-sm">
            Validez un premier inventaire dans l’onglet Calculs pour afficher la courbe d’évolution.
          </p>
        </div>
      ) : isMounted ? (
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "area" ? (
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="salesGradientNavy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0A192F" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0A192F" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="formattedDate"
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }}
                  dy={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={formatCompact}
                  dx={-4}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Ventes"
                  stroke="#0A192F"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#salesGradientNavy)"
                  activeDot={{ r: 5, fill: "#D97706", stroke: "#ffffff", strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="formattedDate"
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }}
                  dy={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={formatCompact}
                  dx={-4}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="sales"
                  name="Ventes"
                  fill="#0A192F"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      ) : (
        <Skeleton className="h-[260px] w-full rounded-lg" />
      )}
    </div>
  );
}
