"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { type HistoryEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Printer,
  TrendingUp,
  ArrowDownCircle,
  DollarSign,
  Loader2,
  Search,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format, subMonths } from "date-fns";
import { fr, es, enUS } from "date-fns/locale";
import { useTranslation } from "@/context/TranslationContext";
import AppLayout from "@/components/AppLayout";
import { cn } from "@/lib/utils";

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";
const LOGO_URL = "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

interface BilanResult {
  totalVentes: number;
  totalDepenses: number;
  bilanNet: number;
  entries: (HistoryEntry & { revenu: number })[];
  startDate: string;
  endDate: string;
}

export default function BilanClient() {
  const { user, userData } = useAuth();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [bilanResult, setBilanResult] = useState<BilanResult | null>(null);

  const dateLocale = language === "es" ? es : language === "en" ? enUS : fr;

  const handleAnalysis = async (start = startDate, end = endDate) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const historyRef = collection(db, "users", user.uid, "history");
      const q = query(
        historyRef,
        where("date", ">=", start),
        where("date", "<=", end),
        orderBy("date", "desc")
      );
      const snap = await getDocs(q);
      const entriesData = snap.docs
        .map((doc) => ({ id: doc.id, ...(doc.data() as HistoryEntry) }))
        .filter((e) => !e.isDeleted);

      let totalVentes = 0;
      let totalDepenses = 0;
      const entries = entriesData.map((e) => {
        const revenu = (e.theoreticalSales || 0) - (e.totalExpenses || 0);
        totalVentes += e.theoreticalSales || 0;
        totalDepenses += e.totalExpenses || 0;
        return { ...e, revenu };
      });

      setBilanResult({
        totalVentes,
        totalDepenses,
        bilanNet: totalVentes - totalDepenses,
        entries,
        startDate: start,
        endDate: end,
      });
    } catch (error) {
      console.error("Error fetching bilan data:", error);
      toast({ title: t("common.error"), description: "Impossible de charger le bilan.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      handleAnalysis(startDate, endDate);
    }
  }, [user]);

  const filteredEntries = useMemo(() => {
    if (!bilanResult) return [];
    if (!searchQuery.trim()) return bilanResult.entries;
    const q = searchQuery.toLowerCase().trim();
    return bilanResult.entries.filter((entry) => {
      const managerMatch = entry.managerName.toLowerCase().includes(q);
      const dateMatch = format(new Date(entry.date), "dd/MM/yyyy").includes(q);
      const salesMatch = entry.theoreticalSales.toString().includes(q);
      return managerMatch || dateMatch || salesMatch;
    });
  }, [bilanResult, searchQuery]);

  return (
    <AppLayout sectionTitle="Bilan Financier & Trésorerie">
      {/* ========================================================================= */}
      {/* FORMAT IMPRESSION OFFICIEL (CONSERVÉ STRICTEMENT INTACT)                  */}
      {/* ========================================================================= */}
      <div className="hidden print:block bg-white text-black p-10 pt-16 font-sans printable-area min-h-screen relative overflow-hidden">
        {/* Signature filigrane */}
        <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center opacity-[0.08] print:opacity-[0.12]">
          <img src={SIGNATURE_URL} alt="Watermark" className="w-1/2 h-auto object-contain -rotate-12" />
        </div>

        <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6 relative z-10">
          <div>
            <img src={LOGO_URL} alt="Logo" className="h-12 w-auto object-contain" />
            <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">
              {t("docs.report_financial")}
            </p>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-black uppercase text-black">
              {userData?.name || "VOTRE ÉTABLISSEMENT"}
            </h2>
            <p className="text-xs font-bold text-gray-600">
              {t("docs.period")} :{" "}
              {bilanResult
                ? `${format(new Date(bilanResult.startDate), "dd/MM/yyyy")} au ${format(
                    new Date(bilanResult.endDate),
                    "dd/MM/yyyy"
                  )}`
                : ""}
            </p>
          </div>
        </div>

        {bilanResult && (
          <div className="relative z-10 space-y-8">
            <div className="grid grid-cols-3 gap-4">
              <div className="border-2 border-black p-4 text-center">
                <p className="text-xs font-bold uppercase text-gray-600">{t("docs.total_sales")}</p>
                <p className="text-xl font-black">{bilanResult.totalVentes.toLocaleString()} F</p>
              </div>
              <div className="border-2 border-black p-4 text-center">
                <p className="text-xs font-bold uppercase text-gray-600">{t("docs.total_expenses")}</p>
                <p className="text-xl font-black">{bilanResult.totalDepenses.toLocaleString()} F</p>
              </div>
              <div className="border-2 border-black p-4 text-center bg-gray-100">
                <p className="text-xs font-bold uppercase text-gray-600">{t("docs.net_balance")}</p>
                <p className="text-xl font-black">{bilanResult.bilanNet.toLocaleString()} F</p>
              </div>
            </div>
            <table className="w-full text-xs border-collapse border-2 border-black">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="text-left py-2 px-3 border">{t("common.date")}</th>
                  <th className="text-right py-2 px-3 border">{t("docs.total_sales")}</th>
                  <th className="text-right py-2 px-3 border">{t("calculations.expenses")}</th>
                  <th className="text-right py-2 px-3 border">{t("docs.net_revenue")}</th>
                </tr>
              </thead>
              <tbody>
                {bilanResult.entries.map((e, i) => (
                  <tr key={i} className="border-b border-black">
                    <td className="py-2 px-3 font-bold border-x">
                      {format(new Date(e.date), "dd MMMM yyyy", { locale: dateLocale })}
                    </td>
                    <td className="text-right py-2 px-3 border-x">
                      {e.theoreticalSales.toLocaleString()}
                    </td>
                    <td className="text-right py-2 px-3 border-x">
                      {e.totalExpenses.toLocaleString()}
                    </td>
                    <td className="text-right py-2 px-3 font-black border-x">
                      {e.revenu.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ESPACE UTILISATEUR INTERACTIF                                             */}
      {/* ========================================================================= */}
      <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto no-print">
        {/* En-tête de page */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A192F] font-headline">
              Bilan Financier Global
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Synthèse des ventes théoriques, dépenses d'exploitation et résultat net d'activité
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-stretch sm:self-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              disabled={!bilanResult || bilanResult.entries.length === 0}
              className="h-10 px-4 text-xs font-semibold gap-2 border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimer le Bilan</span>
            </Button>

            <Button
              size="sm"
              onClick={() => handleAnalysis(startDate, endDate)}
              disabled={isLoading}
              className="h-10 px-4 text-xs font-semibold gap-2 bg-[#0A192F] text-white hover:bg-[#112240]"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              <span>Actualiser les Données</span>
            </Button>
          </div>
        </div>

        {/* Ligne de Filtres */}
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Filtrer par gérant, date ou montant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 bg-slate-50 border-slate-200 text-xs sm:text-sm rounded-lg"
              />
            </div>

            <div className="md:col-span-6 grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-10 bg-slate-50 border-slate-200 text-xs font-medium font-mono rounded-lg px-2.5"
                title="Date de début"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-10 bg-slate-50 border-slate-200 text-xs font-medium font-mono rounded-lg px-2.5"
                title="Date de fin"
              />
            </div>
          </div>
        </div>

        {/* 3 Cartes KPI */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 w-full">
          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Ventes Théoriques
                </span>
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tracking-tight font-headline tabular-nums text-emerald-700">
                  {bilanResult ? `${bilanResult.totalVentes.toLocaleString()} FCFA` : "0 FCFA"}
                </div>
                <p className="mt-2.5 text-xs text-slate-500">
                  Chiffre d'affaires brut généré sur la période
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Dépenses Cumulées
                </span>
                <div className="p-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                  <ArrowDownCircle className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tracking-tight font-headline tabular-nums text-rose-700">
                  {bilanResult ? `${bilanResult.totalDepenses.toLocaleString()} FCFA` : "0 FCFA"}
                </div>
                <p className="mt-2.5 text-xs text-slate-500">
                  Charges et frais déduits des encaissements
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Bilan Net Réalisé
                </span>
                <div className="p-2 rounded-lg bg-[#0A192F]/5 text-[#0A192F] border border-slate-200">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div
                  className={cn(
                    "text-2xl sm:text-3xl font-bold tracking-tight font-headline tabular-nums",
                    (bilanResult?.bilanNet ?? 0) >= 0 ? "text-[#0A192F]" : "text-rose-700"
                  )}
                >
                  {bilanResult ? `${bilanResult.bilanNet.toLocaleString()} FCFA` : "0 FCFA"}
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                      (bilanResult?.bilanNet ?? 0) >= 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    )}
                  >
                    {(bilanResult?.bilanNet ?? 0) >= 0 ? "Bilan Positif (+)" : "Bilan Négatif (-)"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tableau Récapitulatif */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0A192F] font-headline">
                Détail des Sessions & Rentrées Financières
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {filteredEntries.length} session(s) d'inventaire enregistrée(s)
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table className="w-full text-xs sm:text-sm">
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-200">
                  <TableHead className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 sm:px-6">
                    Date & Session
                  </TableHead>
                  <TableHead className="text-center sm:text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">
                    Gérant
                  </TableHead>
                  <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">
                    Ventes (FCFA)
                  </TableHead>
                  <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">
                    Dépenses (FCFA)
                  </TableHead>
                  <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 sm:px-6">
                    Revenu Net (FCFA)
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-[#0A192F]" />
                        <span className="text-xs font-medium text-slate-500">Chargement du bilan...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredEntries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                        <FileSpreadsheet className="h-10 w-10 stroke-1" />
                        <p className="text-sm font-semibold text-slate-700">Aucune donnée trouvée</p>
                        <p className="text-xs text-slate-500">
                          Ajustez vos filtres de dates pour afficher les sessions financières.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEntries.map((e) => (
                    <TableRow key={e.id} className="hover:bg-slate-50/80 transition-colors border-b border-slate-100">
                      <TableCell className="text-left font-semibold text-slate-900 py-3.5 px-4 sm:px-6">
                        {format(new Date(e.date), "dd MMMM yyyy", { locale: dateLocale })}
                      </TableCell>
                      <TableCell className="text-center sm:text-left py-3.5 px-4 font-medium text-slate-700">
                        {e.managerName}
                      </TableCell>
                      <TableCell className="text-right py-3.5 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                        {e.theoreticalSales.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right py-3.5 px-4 font-mono font-medium text-rose-700 tabular-nums">
                        {e.totalExpenses.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right py-3.5 px-4 sm:px-6">
                        <span
                          className={cn(
                            "font-mono font-bold tabular-nums",
                            e.revenu >= 0 ? "text-emerald-700" : "text-rose-700"
                          )}
                        >
                          {e.revenu.toLocaleString()} FCFA
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>
    </AppLayout>
  );
}
