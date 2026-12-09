"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useManagers } from "@/hooks/useManagers";
import { useAuth } from "@/context/AuthContext";
import { type HistoryEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Printer,
  Search,
  Users,
  Calendar,
  Loader2,
  TrendingUp,
  TrendingDown,
  Scale,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format, subMonths } from "date-fns";
import { fr, es, enUS } from "date-fns/locale";
import { useTranslation } from "@/context/TranslationContext";
import AppLayout from "@/components/AppLayout";
import { cn } from "@/lib/utils";

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";
const LOGO_URL = "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

interface AnalysisResult {
  netBalance: number;
  totalMissing: number;
  totalSurplus: number;
  entries: HistoryEntry[];
  managerName: string;
  startDate: string;
  endDate: string;
}

export default function AnalysisClient() {
  const { managers, isLoading: managersLoading } = useManagers();
  const { user, userData } = useAuth();
  const { toast } = useToast();
  const { t, language } = useTranslation();

  const [selectedManagerId, setSelectedManagerId] = useState<string>("all");
  const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const dateLocale = language === "es" ? es : language === "en" ? enUS : fr;

  const performAnalysis = async (managerId = selectedManagerId, start = startDate, end = endDate) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const historyRef = collection(db, "users", user.uid, "history");
      const selectedManager = managers.find((m) => m.id === managerId);
      const q = query(
        historyRef,
        where("date", ">=", start),
        where("date", "<=", end),
        orderBy("date", "desc")
      );
      const snap = await getDocs(q);
      let entries = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as HistoryEntry) }))
        .filter((e) => !e.isDeleted);

      if (managerId !== "all" && selectedManager) {
        entries = entries.filter((e) => e.managerName.toLowerCase() === selectedManager.nom.toLowerCase());
      }

      let netBalance = 0;
      let totalMissing = 0;
      let totalSurplus = 0;

      entries.forEach((e) => {
        netBalance += e.finalResult;
        if (e.finalResult < 0) {
          totalMissing += Math.abs(e.finalResult);
        } else {
          totalSurplus += e.finalResult;
        }
      });

      setAnalysisResult({
        netBalance,
        totalMissing,
        totalSurplus,
        entries,
        managerName: selectedManager?.nom || t("common.total") || "Tous les Gérants",
        startDate: start,
        endDate: end,
      });
    } catch (error) {
      console.error("Error executing analysis:", error);
      toast({ title: t("common.error"), description: "Erreur lors du calcul de l'analyse.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  // Run initial analysis automatically on load
  useEffect(() => {
    if (user) {
      performAnalysis("all", startDate, endDate);
    }
  }, [user]);

  // Filtered entries according to search query
  const filteredEntries = useMemo(() => {
    if (!analysisResult) return [];
    if (!searchQuery.trim()) return analysisResult.entries;
    const q = searchQuery.toLowerCase().trim();
    return analysisResult.entries.filter((entry) => {
      const managerMatch = entry.managerName.toLowerCase().includes(q);
      const dateMatch = format(new Date(entry.date), "dd/MM/yyyy").includes(q);
      const resultMatch = entry.finalResult.toString().includes(q);
      return managerMatch || dateMatch || resultMatch;
    });
  }, [analysisResult, searchQuery]);

  return (
    <AppLayout sectionTitle="Performances & Décisions">
      {/* ========================================================================= */}
      {/* DOCUMENT IMPRIMABLE OFFICIEL (CONSERVÉ INTACT)                             */}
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
              {t("docs.report_performance")}
            </p>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-black uppercase text-black">
              {userData?.name || "VOTRE ÉTABLISSEMENT"}
            </h2>
            <p className="text-sm font-bold text-gray-800 mt-1">
              {t("docs.target")} : {analysisResult?.managerName}
            </p>
            <p className="text-xs font-bold text-gray-600">
              {t("docs.period")} :{" "}
              {analysisResult
                ? `${format(new Date(analysisResult.startDate), "dd/MM/yyyy")} au ${format(
                    new Date(analysisResult.endDate),
                    "dd/MM/yyyy"
                  )}`
                : ""}
            </p>
          </div>
        </div>

        {analysisResult && (
          <div className="relative z-10 space-y-8">
            <div className="grid grid-cols-3 gap-4">
              <div className="border-2 border-black p-4 text-center">
                <p className="text-xs font-bold uppercase text-gray-600">{t("docs.net_balance")}</p>
                <p className="text-xl font-black">{analysisResult.netBalance.toLocaleString()} F</p>
              </div>
              <div className="border-2 border-black p-4 text-center">
                <p className="text-xs font-bold uppercase text-gray-600">{t("docs.total_missing")}</p>
                <p className="text-xl font-black text-red-600">
                  {analysisResult.totalMissing.toLocaleString()} F
                </p>
              </div>
              <div className="border-2 border-black p-4 text-center">
                <p className="text-xs font-bold uppercase text-gray-600">{t("docs.total_surplus")}</p>
                <p className="text-xl font-black text-green-600">
                  {analysisResult.totalSurplus.toLocaleString()} F
                </p>
              </div>
            </div>
            <table className="w-full text-xs border-collapse border-2 border-black">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="text-left py-2 px-3 border">{t("common.date")}</th>
                  <th className="text-left py-2 px-3 border">{t("common.manager")}</th>
                  <th className="text-right py-2 px-3 border">{t("calculations.final_result")}</th>
                </tr>
              </thead>
              <tbody>
                {analysisResult.entries.map((entry, i) => (
                  <tr key={i} className="border-b border-black">
                    <td className="py-2 px-3 font-bold border-x">
                      {format(new Date(entry.date), "dd MMMM yyyy", { locale: dateLocale })}
                    </td>
                    <td className="py-2 px-3 border-x">{entry.managerName}</td>
                    <td
                      className={`text-right py-2 px-3 font-black border-x ${
                        entry.finalResult < 0 ? "text-red-600" : "text-green-600"
                      }`}
                    >
                      {entry.finalResult.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ESPACE UTILISATEUR INTERACTIF (NO PRINT)                                  */}
      {/* ========================================================================= */}
      <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto no-print">
        {/* En-tête de page */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A192F] font-headline">
              Analyse des Performances
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Audit décisionnel, contrôle des écarts de caisse et solvabilité par gérant
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-stretch sm:self-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              disabled={!analysisResult || analysisResult.entries.length === 0}
              className="h-10 px-4 text-xs font-semibold gap-2 border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimer le Rapport</span>
            </Button>

            <Button
              size="sm"
              onClick={() => performAnalysis(selectedManagerId, startDate, endDate)}
              disabled={isLoading}
              className="h-10 px-4 text-xs font-semibold gap-2 bg-[#0A192F] text-white hover:bg-[#112240]"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              <span>Calculer l'Analyse</span>
            </Button>
          </div>
        </div>

        {/* Barre de filtres */}
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-4 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Rechercher par date, gérant ou montant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 bg-slate-50 border-slate-200 text-xs sm:text-sm rounded-lg"
              />
            </div>

            <div className="md:col-span-3">
              <Select
                value={selectedManagerId}
                onValueChange={(val) => {
                  setSelectedManagerId(val);
                  performAnalysis(val, startDate, endDate);
                }}
              >
                <SelectTrigger className="h-10 bg-slate-50 border-slate-200 text-xs sm:text-sm font-medium rounded-lg">
                  <div className="flex items-center gap-2 truncate">
                    <Users className="h-4 w-4 text-slate-500 shrink-0" />
                    <SelectValue placeholder="Tous les Gérants" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les Gérants (Cumul Global)</SelectItem>
                  {managers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-5 grid grid-cols-2 gap-2">
              <div className="relative">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-10 bg-slate-50 border-slate-200 text-xs font-medium font-mono rounded-lg px-2.5"
                  title="Date de début"
                />
              </div>
              <div className="relative">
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
        </div>

        {/* 3 Cartes KPI */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 w-full">
          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Solde Net Global
                </span>
                <div
                  className={cn(
                    "p-2 rounded-lg border",
                    (analysisResult?.netBalance ?? 0) >= 0
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  )}
                >
                  <Scale className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div
                  className={cn(
                    "text-2xl sm:text-3xl font-bold tracking-tight font-headline tabular-nums",
                    (analysisResult?.netBalance ?? 0) > 0
                      ? "text-emerald-700"
                      : (analysisResult?.netBalance ?? 0) < 0
                      ? "text-rose-700"
                      : "text-[#0A192F]"
                  )}
                >
                  {analysisResult ? `${analysisResult.netBalance.toLocaleString()} FCFA` : "--- FCFA"}
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                      (analysisResult?.netBalance ?? 0) > 0
                        ? "border-emerald-200 text-emerald-700 bg-emerald-50"
                        : (analysisResult?.netBalance ?? 0) < 0
                        ? "border-rose-200 text-rose-700 bg-rose-50"
                        : "border-slate-200 text-slate-600 bg-slate-50"
                    )}
                  >
                    {(analysisResult?.netBalance ?? 0) > 0
                      ? "Excédentaire (+)"
                      : (analysisResult?.netBalance ?? 0) < 0
                      ? "Déficitaire (-)"
                      : "Parfaitement Équilibré"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Manquants
                </span>
                <div className="p-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                  <TrendingDown className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tracking-tight font-headline tabular-nums text-rose-700">
                  {analysisResult ? `${analysisResult.totalMissing.toLocaleString()} FCFA` : "0 FCFA"}
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Pertes ou écarts négatifs constatés</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Surplus
                </span>
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tracking-tight font-headline tabular-nums text-emerald-700">
                  {analysisResult ? `${analysisResult.totalSurplus.toLocaleString()} FCFA` : "0 FCFA"}
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Surplus ou excédents enregistrés</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tableau des écarts */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0A192F] font-headline">
                Historique des Écarts & Clôtures d'Inventaires
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {filteredEntries.length} enregistrement(s) trouvé(s) pour la période sélectionnée
              </p>
            </div>

            {analysisResult && (
              <Badge variant="outline" className="bg-white border-slate-200 text-slate-700 text-xs font-semibold rounded-md self-start sm:self-auto">
                {analysisResult.managerName}
              </Badge>
            )}
          </div>

          <div className="overflow-x-auto">
            <Table className="w-full text-xs sm:text-sm">
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-200">
                  <TableHead className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 sm:px-6 w-[25%]">
                    Date
                  </TableHead>
                  <TableHead className="text-center sm:text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 w-[40%]">
                    Gérant Responsable
                  </TableHead>
                  <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 sm:px-6 w-[35%]">
                    Résultat Final (Écart)
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-[#0A192F]" />
                        <span className="text-xs font-medium text-slate-500">Chargement des données...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredEntries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                        <FileSpreadsheet className="h-10 w-10 stroke-1" />
                        <p className="text-sm font-semibold text-slate-700">Aucun inventaire correspondant</p>
                        <p className="text-xs text-slate-500 max-w-sm">
                          Modifiez vos critères de dates ou de recherche pour afficher les résultats.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEntries.map((entry) => {
                    const isMissing = entry.finalResult < 0;
                    const isSurplus = entry.finalResult > 0;
                    return (
                      <TableRow
                        key={entry.id}
                        className="hover:bg-slate-50/80 transition-colors border-b border-slate-100"
                      >
                        <TableCell className="text-left font-semibold text-slate-900 py-3.5 px-4 sm:px-6">
                          <div className="flex flex-col">
                            <span>{format(new Date(entry.date), "dd MMMM yyyy", { locale: dateLocale })}</span>
                            <span className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                              ID: {entry.id.substring(0, 8)}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="text-center sm:text-left py-3.5 px-4 font-medium text-slate-700">
                          <div className="inline-flex items-center gap-2 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md text-xs font-medium text-slate-800">
                            <Users className="h-3.5 w-3.5 text-slate-500" />
                            <span>{entry.managerName}</span>
                          </div>
                        </TableCell>

                        <TableCell className="text-right py-3.5 px-4 sm:px-6">
                          <div className="flex items-center justify-end gap-2.5">
                            <span
                              className={cn(
                                "font-bold font-mono text-sm sm:text-base tabular-nums",
                                isMissing
                                  ? "text-rose-700"
                                  : isSurplus
                                  ? "text-emerald-700"
                                  : "text-slate-900"
                              )}
                            >
                              {entry.finalResult > 0 ? "+" : ""}
                              {entry.finalResult.toLocaleString()} FCFA
                            </span>

                            <span
                              className={cn(
                                "rounded-md border text-[10px] font-semibold uppercase px-2 py-0.5 hidden sm:inline-flex",
                                isMissing
                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                  : isSurplus
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-slate-50 text-slate-700"
                              )}
                            >
                              {isMissing ? "Manquant" : isSurplus ? "Surplus" : "Conforme"}
                            </span>

                            <Link href={`/history?id=${entry.id}`}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-400 hover:text-[#0A192F] hover:bg-slate-100 rounded-lg"
                                title="Voir le détail de l'inventaire"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>
    </AppLayout>
  );
}
