"use client";

import React, { useMemo, useState } from "react";
import {
  LayoutDashboard,
  Package,
  Truck,
  FileBarChart2,
  Users,
  Search,
  Check,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { cn } from "@/lib/utils";

type SidebarTab = "dashboard" | "stock" | "arrivals" | "reports" | "managers";
type PeriodKey = "week" | "month" | "quarter";
type DrinkCategory = "all" | "biere" | "sucrerie";

interface DemoBeverage {
  id: string;
  name: string;
  category: "biere" | "sucrerie";
  packaging: string;
  initial: number;
  arrived: number;
  remaining: number;
  unitPrice: number;
  date: string;
}

const DEMO_BEVERAGES: DemoBeverage[] = [
  {
    id: "beninoise",
    name: "La Béninoise 65cl",
    category: "biere",
    packaging: "Casier 12",
    initial: 120,
    arrived: 48,
    remaining: 74,
    unitPrice: 700,
    date: "21/05/2026",
  },
  {
    id: "castel",
    name: "Castel Beer 65cl",
    category: "biere",
    packaging: "Casier 12",
    initial: 96,
    arrived: 36,
    remaining: 54,
    unitPrice: 750,
    date: "21/05/2026",
  },
  {
    id: "flag",
    name: "Flag Spéciale 65cl",
    category: "biere",
    packaging: "Casier 12",
    initial: 84,
    arrived: 24,
    remaining: 42,
    unitPrice: 750,
    date: "21/05/2026",
  },
  {
    id: "malta",
    name: "Malta Guinness 33cl",
    category: "sucrerie",
    packaging: "Casier 24",
    initial: 110,
    arrived: 24,
    remaining: 68,
    unitPrice: 600,
    date: "21/05/2026",
  },
  {
    id: "beaufort",
    name: "Beaufort Lager 50cl",
    category: "biere",
    packaging: "Casier 12",
    initial: 72,
    arrived: 24,
    remaining: 39,
    unitPrice: 800,
    date: "21/05/2026",
  },
];

const PERIOD_DATA: Record<
  PeriodKey,
  {
    label: string;
    totalValue: string;
    refsCount: string;
    arrivalsCount: string;
    certifiedCount: string;
    points: { label: string; value: number; baseline: number }[];
    ratios: { label: string; pct: number; color: string }[];
  }
> = {
  week: {
    label: "7 jours",
    totalValue: "2 845 000 F",
    refsCount: "158",
    arrivalsCount: "80",
    certifiedCount: "36",
    points: [
      { label: "Lun", value: 42, baseline: 34 },
      { label: "Mar", value: 48, baseline: 38 },
      { label: "Mer", value: 45, baseline: 41 },
      { label: "Jeu", value: 66, baseline: 47 },
      { label: "Ven", value: 84, baseline: 53 },
      { label: "Sam", value: 92, baseline: 58 },
      { label: "Dim", value: 78, baseline: 51 },
    ],
    ratios: [
      { label: "Point Bon", pct: 94, color: "bg-emerald-600" },
      { label: "Surplus", pct: 4, color: "bg-amber-500" },
      { label: "Manquant", pct: 2, color: "bg-rose-600" },
    ],
  },
  month: {
    label: "Mensuel",
    totalValue: "11 420 000 F",
    refsCount: "164",
    arrivalsCount: "312",
    certifiedCount: "128",
    points: [
      { label: "Jan", value: 38, baseline: 30 },
      { label: "Fév", value: 46, baseline: 36 },
      { label: "Mar", value: 52, baseline: 42 },
      { label: "Avr", value: 74, baseline: 49 },
      { label: "Mai", value: 90, baseline: 56 },
      { label: "Jun", value: 82, baseline: 54 },
      { label: "Jul", value: 88, baseline: 59 },
    ],
    ratios: [
      { label: "Point Bon", pct: 96, color: "bg-emerald-600" },
      { label: "Surplus", pct: 3, color: "bg-amber-500" },
      { label: "Manquant", pct: 1, color: "bg-rose-600" },
    ],
  },
  quarter: {
    label: "Trimestre",
    totalValue: "34 890 000 F",
    refsCount: "172",
    arrivalsCount: "940",
    certifiedCount: "384",
    points: [
      { label: "S1", value: 48, baseline: 36 },
      { label: "S2", value: 58, baseline: 42 },
      { label: "S3", value: 63, baseline: 48 },
      { label: "S4", value: 79, baseline: 55 },
      { label: "S5", value: 86, baseline: 60 },
      { label: "S6", value: 94, baseline: 64 },
      { label: "S7", value: 91, baseline: 63 },
    ],
    ratios: [
      { label: "Point Bon", pct: 95, color: "bg-emerald-600" },
      { label: "Surplus", pct: 3, color: "bg-amber-500" },
      { label: "Manquant", pct: 2, color: "bg-rose-600" },
    ],
  },
};

const NAV_ITEMS: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "stock", label: "Inventaire", icon: Package },
  { id: "arrivals", label: "Arrivages", icon: Truck },
  { id: "reports", label: "Rapports", icon: FileBarChart2 },
  { id: "managers", label: "Gérants", icon: Users },
];

export default function HeroLaptopShowcase() {
  const [activeTab, setActiveTab] = useState<SidebarTab>("dashboard");
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<DrinkCategory>("all");
  const [selectedDrinkId, setSelectedDrinkId] = useState<string>("beninoise");
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(4);
  const [showAuditDetail, setShowAuditDetail] = useState(false);

  const periodStats = PERIOD_DATA[period];

  const filteredDrinks = useMemo(() => {
    return DEMO_BEVERAGES.filter((item) => {
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesSearch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        item.packaging.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, searchQuery]);

  const selectedDrink =
    DEMO_BEVERAGES.find((d) => d.id === selectedDrinkId) ?? DEMO_BEVERAGES[0];

  const activeTitle = useMemo(() => {
    switch (activeTab) {
      case "stock":
        return "Stock Physique";
      case "arrivals":
        return "Arrivages Casiers";
      case "reports":
        return "Rapports Certifiés";
      case "managers":
        return "Gérants & PIN";
      default:
        return "Dashboard";
    }
  }, [activeTab]);

  // Compute crisp SVG polyline/area coordinates for Inventory Insights
  const chartCoords = useMemo(() => {
    const width = 280;
    const height = 84;
    const padX = 12;
    const padY = 10;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const pts = periodStats.points.map((pt, idx) => {
      const x = padX + (idx / (periodStats.points.length - 1)) * usableW;
      const y = padY + usableH - (pt.value / 100) * usableH;
      const by = padY + usableH - (pt.baseline / 100) * usableH;
      return { ...pt, x, y, by };
    });

    const smoothPath = (arr: { x: number; y: number }[]) => {
      if (arr.length === 0) return "";
      let d = `M ${arr[0].x} ${arr[0].y}`;
      for (let i = 0; i < arr.length - 1; i++) {
        const curr = arr[i];
        const next = arr[i + 1];
        const midX = (curr.x + next.x) / 2;
        d += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
      }
      return d;
    };

    const mainLine = smoothPath(pts.map((p) => ({ x: p.x, y: p.y })));
    const baselineLine = smoothPath(pts.map((p) => ({ x: p.x, y: p.by })));
    const areaPath = `${mainLine} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z`;

    return { width, height, pts, mainLine, baselineLine, areaPath };
  }, [periodStats]);

  const activePoint =
    hoveredPointIndex !== null && chartCoords.pts[hoveredPointIndex]
      ? chartCoords.pts[hoveredPointIndex]
      : chartCoords.pts[4];

  return (
    <div className="relative w-full max-w-[720px] mx-auto select-none">
      {/* Studio Laptop Lid */}
      <div className="relative rounded-t-[16px] sm:rounded-t-[20px] bg-[#0B1220] p-[7px] sm:p-[10px] ring-1 ring-slate-300/75 shadow-[0_24px_55px_-16px_rgba(10,25,47,0.24)]">
        {/* Top Camera Notch */}
        <div
          aria-hidden="true"
          className="absolute top-[7px] sm:top-[10px] left-1/2 -translate-x-1/2 w-14 sm:w-20 h-2.5 sm:h-3 bg-[#0B1220] rounded-b-md z-20 flex items-center justify-center"
        >
          <span className="h-1 w-1 rounded-full bg-slate-700" />
        </div>

        {/* Inner Interactive Screen */}
        <div className="bg-[#F8FAFC] rounded-[9px] sm:rounded-[11px] overflow-hidden border border-slate-200/80 flex min-h-[345px] sm:min-h-[405px]">
          {/* Simulated App Sidebar */}
          <aside className="hidden sm:flex w-[124px] bg-white border-r border-slate-200/90 flex-col justify-between py-3 px-2 shrink-0">
            <div className="space-y-3">
              <div className="px-1.5 pt-1">
                <BrandMark compact showWordmark={true} wordmarkClassName="text-[11px]" />
              </div>

              <nav aria-label="Aperçu modules tableau de bord" className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={cn(
                        "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[11px] transition-colors text-left whitespace-nowrap",
                        isActive
                          ? "bg-[#0A192F]/10 text-[#0A192F] font-semibold"
                          : "text-slate-600 hover:bg-slate-100 hover:text-[#0A192F]"
                      )}
                    >
                      <Icon className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-[#0A192F]" : "text-slate-400")} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-slate-200/80 pt-2 px-1.5 text-[10px] text-slate-500">
              <p className="font-semibold text-[#0A192F] truncate">Le Privilège</p>
              <p className="truncate">Cotonou · Bénin</p>
            </div>
          </aside>

          {/* Main Dashboard Viewport */}
          <div className="flex-1 min-w-0 p-2.5 sm:p-3.5 flex flex-col gap-2.5">
            {/* Top Inner App Toolbar */}
            <div className="flex items-center justify-between gap-2 pt-1 sm:pt-0">
              <div className="relative flex-1 max-w-[180px]">
                <Search className="h-3 w-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher..."
                  aria-label="Filtrer les boissons de la démo"
                  className="w-full h-7 pl-6 pr-2 rounded-md border border-slate-200 bg-white text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#0A192F]"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden md:inline text-[10px] font-medium text-slate-500 whitespace-nowrap">
                  Session certifiée
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPeriod((prev) =>
                      prev === "week" ? "month" : prev === "month" ? "quarter" : "week"
                    );
                  }}
                  className="h-7 px-2.5 rounded-md bg-[#0A192F] text-white text-[10px] font-semibold hover:bg-[#13294B] transition-colors whitespace-nowrap shrink-0"
                >
                  Changer période
                </button>
              </div>
            </div>

            {/* Viewport Title + Period Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-sm sm:text-[15px] font-bold text-[#0A192F] tracking-tight">
                {activeTitle}
              </h2>

              <div
                role="tablist"
                aria-label="Période des statistiques"
                className="inline-flex items-center rounded-md bg-slate-200/70 p-0.5"
              >
                {(["week", "month", "quarter"] as PeriodKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={period === key}
                    onClick={() => setPeriod(key)}
                    className={cn(
                      "px-2 py-0.5 text-[10px] font-medium rounded transition-colors whitespace-nowrap",
                      period === key
                        ? "bg-white text-[#0A192F] shadow-sm font-semibold"
                        : "text-slate-600 hover:text-[#0A192F]"
                    )}
                  >
                    {PERIOD_DATA[key].label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 KPI Sparkline Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* KPI 1 */}
              <div className="rounded-lg border border-slate-200/90 bg-white p-2 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9.5px] font-medium text-slate-500 truncate">
                    Stock Valorisé
                  </span>
                </div>
                <div className="mt-1 flex items-end justify-between gap-1.5">
                  <span className="font-mono text-[11px] sm:text-xs font-bold text-[#0A192F] tabular-nums leading-none">
                    {periodStats.totalValue}
                  </span>
                  <svg viewBox="0 0 42 16" className="w-8 h-3.5 shrink-0" aria-hidden="true">
                    <path
                      d="M1 12 Q8 6 14 10 T28 7 T41 3"
                      fill="none"
                      stroke="#16A34A"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* KPI 2 */}
              <div className="rounded-lg border border-slate-200/90 bg-white p-2 flex flex-col justify-between">
                <span className="text-[9.5px] font-medium text-slate-500 truncate">
                  Références
                </span>
                <div className="mt-1 flex items-end justify-between gap-1.5">
                  <span className="font-mono text-[11px] sm:text-xs font-bold text-[#0A192F] tabular-nums leading-none">
                    {periodStats.refsCount}
                  </span>
                  <svg viewBox="0 0 42 16" className="w-8 h-3.5 shrink-0" aria-hidden="true">
                    <path
                      d="M1 11 C9 13, 14 5, 22 8 C30 11, 34 4, 41 5"
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* KPI 3 — Mini Bar Chart Sparkline (faithful to model) */}
              <div className="rounded-lg border border-slate-200/90 bg-white p-2 flex flex-col justify-between">
                <span className="text-[9.5px] font-medium text-slate-500 truncate">
                  Casiers Arrivés
                </span>
                <div className="mt-1 flex items-end justify-between gap-1.5">
                  <span className="font-mono text-[11px] sm:text-xs font-bold text-[#0A192F] tabular-nums leading-none">
                    {periodStats.arrivalsCount}
                  </span>
                  <svg viewBox="0 0 38 16" className="w-8 h-3.5 shrink-0" aria-hidden="true">
                    {[6, 11, 8, 14, 10, 15, 9].map((h, i) => (
                      <rect
                        key={i}
                        x={i * 5.2 + 1}
                        y={16 - h}
                        width="3"
                        height={h}
                        rx="0.8"
                        fill={i === 5 ? "#0A192F" : "#94A3B8"}
                      />
                    ))}
                  </svg>
                </div>
              </div>

              {/* KPI 4 */}
              <div className="rounded-lg border border-slate-200/90 bg-white p-2 flex flex-col justify-between">
                <span className="text-[9.5px] font-medium text-slate-500 truncate">
                  Points Certifiés
                </span>
                <div className="mt-1 flex items-end justify-between gap-1.5">
                  <span className="font-mono text-[11px] sm:text-xs font-bold text-[#0A192F] tabular-nums leading-none">
                    {periodStats.certifiedCount}
                  </span>
                  <svg viewBox="0 0 42 16" className="w-8 h-3.5 shrink-0" aria-hidden="true">
                    <path
                      d="M1 13 C10 12, 16 4, 24 6 C31 8, 35 3, 41 2"
                      fill="none"
                      stroke="#16A34A"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Middle Row: Inventory Insights + Status Ratios */}
            <div className="grid grid-cols-12 gap-2">
              {/* Inventory Insights Chart */}
              <div className="col-span-12 sm:col-span-7 rounded-lg border border-slate-200/90 bg-white p-2.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold text-[#0A192F]">
                    Inventory Insights
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[#0A192F] tabular-nums">
                    {activePoint.label} · {(activePoint.value * 31500).toLocaleString("fr-FR")} F
                  </span>
                </div>

                <div className="relative">
                  <svg
                    viewBox={`0 0 ${chartCoords.width} ${chartCoords.height}`}
                    className="w-full h-[78px] overflow-visible"
                    role="img"
                    aria-label="Courbe interactive des ventes et sorties de stock"
                  >
                    <defs>
                      <linearGradient id="heroChartFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {[20, 44, 68].map((yPos) => (
                      <line
                        key={yPos}
                        x1="8"
                        y1={yPos}
                        x2={chartCoords.width - 8}
                        y2={yPos}
                        stroke="#E2E8F0"
                        strokeWidth="0.7"
                      />
                    ))}

                    <path d={chartCoords.areaPath} fill="url(#heroChartFill)" />
                    <path
                      d={chartCoords.baselineLine}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                      opacity="0.7"
                    />
                    <path
                      d={chartCoords.mainLine}
                      fill="none"
                      stroke="#0A192F"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {chartCoords.pts.map((pt, idx) => {
                      const isHovered = activePoint.label === pt.label;
                      return (
                        <g key={pt.label}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 3.8 : 2.2}
                            fill={isHovered ? "#D97706" : "#0A192F"}
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                            className="cursor-pointer transition-all"
                            onMouseEnter={() => setHoveredPointIndex(idx)}
                            onClick={() => setHoveredPointIndex(idx)}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  <div className="flex items-center justify-between px-2 pt-0.5 text-[9px] font-mono text-slate-400">
                    {chartCoords.pts.map((pt) => (
                      <span
                        key={pt.label}
                        className={cn(
                          pt.label === activePoint.label && "text-[#0A192F] font-semibold"
                        )}
                      >
                        {pt.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status Ratios */}
              <div className="col-span-12 sm:col-span-5 rounded-lg border border-slate-200/90 bg-white p-2.5 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#0A192F]">
                    Status Ratios
                  </span>
                  <span className="text-[9.5px] font-mono text-slate-500 tabular-nums">
                    Conformité
                  </span>
                </div>

                <div className="space-y-2 my-auto py-1.5">
                  {periodStats.ratios.map((ratio) => (
                    <div key={ratio.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-600 font-medium">{ratio.label}</span>
                        <span className="font-mono font-bold text-[#0A192F] tabular-nums">
                          {ratio.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={cn("h-full rounded-full transition-all duration-300", ratio.color)}
                          style={{ width: `${ratio.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Table: Beverage Inventory */}
            <div className="rounded-lg border border-slate-200/90 bg-white p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-semibold text-[#0A192F] whitespace-nowrap">
                    Beverage Inventory
                  </span>
                  <span className="hidden md:inline text-[9.5px] font-mono text-slate-400 truncate">
                    · {selectedDrink.name}:{" "}
                    {(selectedDrink.initial + selectedDrink.arrived - selectedDrink.remaining) *
                      selectedDrink.unitPrice}{" "}
                    FCFA vendus
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 rounded-md p-0.5">
                  {(
                    [
                      { id: "all", label: "Tous" },
                      { id: "biere", label: "Bières" },
                      { id: "sucrerie", label: "Sucreries" },
                    ] as { id: DrinkCategory; label: string }[]
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={cn(
                        "px-2 py-0.5 text-[9.5px] font-medium rounded transition-colors whitespace-nowrap",
                        categoryFilter === cat.id
                          ? "bg-white text-[#0A192F] font-semibold shadow-sm"
                          : "text-slate-600 hover:text-[#0A192F]"
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[9.5px] text-slate-500 font-medium">
                      <th className="py-1 pr-2 font-medium">Boisson</th>
                      <th className="py-1 px-1.5 font-medium">Cond.</th>
                      <th className="py-1 px-1.5 font-medium text-right">Initial</th>
                      <th className="py-1 px-1.5 font-medium text-right">Arrivage</th>
                      <th className="py-1 px-1.5 font-medium text-right">Restant</th>
                      <th className="py-1 pl-1.5 font-medium text-right">Valeur Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[10px]">
                    {filteredDrinks.length > 0 ? (
                      filteredDrinks.map((drink) => {
                        const stockVal = drink.remaining * drink.unitPrice;
                        const isSelected = drink.id === selectedDrinkId;
                        return (
                          <tr
                            key={drink.id}
                            onClick={() => setSelectedDrinkId(drink.id)}
                            className={cn(
                              "cursor-pointer transition-colors",
                              isSelected ? "bg-slate-100/90" : "hover:bg-slate-50"
                            )}
                          >
                            <td className="py-1.5 pr-2 font-medium text-[#0A192F] whitespace-nowrap">
                              {drink.name}
                            </td>
                            <td className="py-1.5 px-1.5 text-slate-500 whitespace-nowrap">
                              {drink.packaging}
                            </td>
                            <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-slate-600">
                              {drink.initial}
                            </td>
                            <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-amber-700 font-medium">
                              +{drink.arrived}
                            </td>
                            <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-[#0A192F] font-semibold">
                              {drink.remaining}
                            </td>
                            <td className="py-1.5 pl-1.5 text-right font-mono tabular-nums font-semibold text-[#0A192F] whitespace-nowrap">
                              {stockVal.toLocaleString("fr-FR")} F
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-3 text-center text-slate-400">
                          Aucune boisson trouvée pour « {searchQuery} »
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Mint Certification Card: POINT BON ✓ */}
      <button
        type="button"
        onClick={() => setShowAuditDetail((prev) => !prev)}
        aria-label="Statut de vérification POINT BON"
        className="relative sm:absolute sm:-right-3 md:-right-5 sm:top-[46%] z-30 mt-3 sm:mt-0 w-full sm:w-auto rounded-md border border-[#B5E2AA] bg-[#E3F5DC] px-5 py-3.5 sm:px-7 sm:py-4 shadow-[0_18px_36px_-10px_rgba(10,25,47,0.24)] sm:-rotate-2 hover:rotate-0 transition-transform duration-200 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A192F]"
      >
        <div className="flex items-center justify-between sm:justify-start gap-2.5">
          <span className="font-headline font-extrabold tracking-tight text-[#0A192F] text-lg sm:text-[1.45rem] leading-none whitespace-nowrap">
            POINT BON
          </span>
          <Check className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.75] text-[#0A192F] shrink-0" />
        </div>
        {showAuditDetail && (
          <p className="mt-1.5 text-[11px] font-medium text-emerald-950 font-mono tabular-nums">
            Écart caisse : 0 FCFA · Vérifié
          </p>
        )}
      </button>

      {/* Realistic Aluminum Laptop Deck & Shadow */}
      <div className="relative mx-[-2.5%] h-3 sm:h-4 rounded-b-[12px] bg-gradient-to-b from-[#E2E8F0] via-[#CBD5E1] to-[#94A3B8] border-t border-white/80 shadow-[0_18px_36px_-10px_rgba(10,25,47,0.34)] flex items-start justify-center">
        <div className="w-16 sm:w-24 h-1 bg-[#64748B]/40 rounded-b-md" />
      </div>
      <div
        aria-hidden="true"
        className="mx-auto mt-1 h-2.5 w-[90%] rounded-full bg-slate-900/12 blur-md"
      />
    </div>
  );
}
