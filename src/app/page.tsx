"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowRight,
  Check,
  ShieldCheck,
  Layers,
  TrendingUp,
  FileCheck2,
  Users,
} from "lucide-react";
import Copyright from "@/components/Copyright";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useTranslation } from "@/context/TranslationContext";
import { cn } from "@/lib/utils";

const OFFICIAL_LOGO_URL =
  "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

type DemoVerdictKey = "good" | "surplus" | "missing";

const VERDICT_SCENARIOS: Record<
  DemoVerdictKey,
  {
    label: string;
    initialStock: number;
    arrivals: number;
    remainingStock: number;
    cashCollected: number;
    expenses: number;
    badgeText: string;
    badgeClass: string;
  }
> = {
  good: {
    label: "Point Bon",
    initialStock: 420000,
    arrivals: 185000,
    remainingStock: 310000,
    cashCollected: 270000,
    expenses: 25000,
    badgeText: "POINT BON ✓ · Écart 0 FCFA",
    badgeClass: "bg-[#E3F5DC] text-[#0A192F] border-[#B5E2AA]",
  },
  surplus: {
    label: "Surplus",
    initialStock: 420000,
    arrivals: 185000,
    remainingStock: 310000,
    cashCollected: 278500,
    expenses: 25000,
    badgeText: "SURPLUS · +8 500 FCFA",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
  },
  missing: {
    label: "Manquant",
    initialStock: 420000,
    arrivals: 185000,
    remainingStock: 310000,
    cashCollected: 258000,
    expenses: 25000,
    badgeText: "MANQUANT · -12 000 FCFA",
    badgeClass: "bg-rose-50 text-rose-900 border-rose-200",
  },
};

export default function LandingPage() {
  const { t } = useTranslation();
  const [logoError, setLogoError] = useState(false);
  const [verdictScenario, setVerdictScenario] = useState<DemoVerdictKey>("good");

  const scenario = VERDICT_SCENARIOS[verdictScenario];
  const theoreticalSales = scenario.initialStock + scenario.arrivals - scenario.remainingStock;
  const accountedTotal = scenario.cashCollected + scenario.expenses;
  const gap = accountedTotal - theoreticalSales;

  return (
    <div className="flex flex-col min-h-screen bg-white text-slate-900">
      {/* TOP BAR CONTRACT: 3 Zones (Wordmark — 4 nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            {!logoError ? (
              <img
                src={OFFICIAL_LOGO_URL}
                alt="Logo Inventaire Pro"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-9 w-9 object-contain shrink-0"
              />
            ) : (
              <svg
                viewBox="0 0 40 40"
                aria-hidden="true"
                className="h-9 w-9 shrink-0"
                fill="none"
              >
                <path
                  d="M11 8H19M15 8V32M11 32H19"
                  stroke="#0A192F"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M24.5 6H27.5V11L31 15.2V31.5C31 32.9 29.9 34 28.5 34H23.5C22.1 34 21 32.9 21 31.5V15.2L24.5 11V6Z"
                  stroke="#C6922D"
                  strokeWidth="2.2"
                  fill="#F8FAFC"
                />
              </svg>
            )}
            <span className="font-headline text-lg font-extrabold tracking-tight text-[#0A192F] whitespace-nowrap shrink-0">
              Inventaire Pro
            </span>
          </Link>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#how-it-works"
              className="hover:text-[#0A192F] transition-colors whitespace-nowrap shrink-0"
            >
              Fonctionnement
            </a>
            <a
              href="#modules"
              className="hover:text-[#0A192F] transition-colors whitespace-nowrap shrink-0"
            >
              Modules
            </a>
            <a
              href="#pricing"
              className="hover:text-[#0A192F] transition-colors whitespace-nowrap shrink-0"
            >
              Tarif
            </a>
            <Link
              href="/verify"
              className="hover:text-[#0A192F] transition-colors whitespace-nowrap shrink-0"
            >
              {t("common.verify_doc")}
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link href="/login">
              <Button
                size="sm"
                className="bg-[#0A192F] text-white hover:bg-[#13294B] whitespace-nowrap shrink-0"
              >
                {t("landing.hero_login")}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO SECTION — Exact attached visual showcase + direct access actions */}
        <section className="border-b border-slate-200 bg-[#EAECEF]">
          <div className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-10 lg:px-8">
            <h1 className="sr-only">
              Inventaire Pro — {t("landing.hero_title")}
            </h1>
            <p className="sr-only">{t("landing.hero_desc")}</p>

            {/* Exact Hero Visual Banner */}
            <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-[#ECEFF3] shadow-[0_22px_50px_-20px_rgba(10,25,47,0.20)]">
              <img
                src="/assets/aistudio/Capture_d__cran_21-5-2026_10245__4a9d8d32.jpeg"
                alt="Inventaire Pro — La Solution : Une plateforme web sécurisée qui automatise, fiabilise et certifie les inventaires de boissons des établissements CHR béninois."
                className="w-full h-auto block"
              />
            </div>

            {/* Clean Action & Quantitative Trust Strip directly below the Hero graphic */}
            <div className="mt-4 sm:mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:px-6">
              <div className="grid grid-cols-3 gap-4 sm:gap-8 text-xs">
                <div>
                  <p className="font-bold font-mono text-sm sm:text-base text-[#0A192F] tabular-nums">
                    30 jours
                  </p>
                  <p className="text-slate-500 mt-0.5">Essai gratuit complet</p>
                </div>
                <div>
                  <p className="font-bold font-mono text-sm sm:text-base text-[#0A192F] tabular-nums">
                    100 %
                  </p>
                  <p className="text-slate-500 mt-0.5">Calculs automatisés</p>
                </div>
                <div>
                  <p className="font-bold font-mono text-sm sm:text-base text-[#0A192F] tabular-nums">
                    QR + ID
                  </p>
                  <p className="text-slate-500 mt-0.5">Rapports certifiés</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Link href="/register">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto gap-2 bg-[#0A192F] text-white hover:bg-[#13294B] whitespace-nowrap shrink-0"
                  >
                    {t("landing.hero_cta")}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto border-slate-300 text-[#0A192F] hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    {t("landing.hero_login")}
                  </Button>
                </Link>
                <Link
                  href="/verify"
                  className="md:hidden text-center text-xs font-semibold text-[#0A192F] hover:underline py-1"
                >
                  {t("common.verify_doc")}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS (01 - 04) */}
        <section id="how-it-works" className="border-b border-slate-200 bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                Processus terrain
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0A192F] [text-wrap:balance]">
                {t("landing.how_it_works")}
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                {t("landing.how_it_works_desc")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  num: "01",
                  title: t("landing.step1_title"),
                  desc: t("landing.step1_desc"),
                },
                {
                  num: "02",
                  title: t("landing.step2_title"),
                  desc: t("landing.step2_desc"),
                },
                {
                  num: "03",
                  title: t("landing.step3_title"),
                  desc: t("landing.step3_desc"),
                },
                {
                  num: "04",
                  title: t("landing.step4_title"),
                  desc: t("landing.step4_desc"),
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <span className="font-mono text-xs font-bold text-amber-700">
                      {step.num}.
                    </span>
                    <h3 className="text-base font-bold text-[#0A192F]">{step.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MODULES & INTERACTIVE RECONCILIATION PREVIEW */}
        <section id="modules" className="border-b border-slate-200 bg-[#F8FAFC] py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Interactive Cash Control Card */}
              <div className="lg:col-span-5">
                <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                        Contrôle de caisse
                      </p>
                      <h3 className="text-base font-bold text-[#0A192F] mt-0.5">
                        Rapprochement instantané
                      </h3>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Scénarios de clôture de caisse"
                      className="inline-flex items-center rounded-lg bg-slate-100 p-1"
                    >
                      {(Object.keys(VERDICT_SCENARIOS) as DemoVerdictKey[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={verdictScenario === key}
                          onClick={() => setVerdictScenario(key)}
                          className={cn(
                            "px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap",
                            verdictScenario === key
                              ? "bg-white text-[#0A192F] shadow-sm font-semibold"
                              : "text-slate-600 hover:text-[#0A192F]"
                          )}
                        >
                          {VERDICT_SCENARIOS[key].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-600">Stock initial valorisé</span>
                      <span className="font-mono font-semibold text-[#0A192F] tabular-nums">
                        {scenario.initialStock.toLocaleString("fr-FR")} FCFA
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-600">Arrivages réceptionnés</span>
                      <span className="font-mono font-semibold text-amber-700 tabular-nums">
                        + {scenario.arrivals.toLocaleString("fr-FR")} FCFA
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 pb-3">
                      <span className="text-slate-600">Stock physique restant</span>
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        - {scenario.remainingStock.toLocaleString("fr-FR")} FCFA
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-1">
                      <span className="font-semibold text-[#0A192F]">Vente théorique attendue</span>
                      <span className="font-mono font-bold text-[#0A192F] tabular-nums">
                        {theoreticalSales.toLocaleString("fr-FR")} FCFA
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-600">Espèces + dépenses justifiées</span>
                      <span className="font-mono font-semibold text-[#0A192F] tabular-nums">
                        {accountedTotal.toLocaleString("fr-FR")} FCFA
                      </span>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "rounded-lg border px-4 py-3 flex items-center justify-between gap-2",
                      scenario.badgeClass
                    )}
                  >
                    <span className="text-xs font-bold tracking-wide font-mono tabular-nums">
                      {scenario.badgeText}
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      {gap === 0 ? "Conforme" : gap > 0 ? "Excédent" : "À justifier"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 Capability Cards */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    Architecture modulaire
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#0A192F] [text-wrap:balance]">
                    Conçu pour les opérations quotidiennes et le contrôle promoteur
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                    <Users className="h-5 w-5 text-[#0A192F]" />
                    <h3 className="text-sm font-bold text-[#0A192F]">Profils &amp; codes PIN</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Attribuez à chaque gérant un accès restreint par PIN, question de sécurité maître et suivi horaire.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                    <TrendingUp className="h-5 w-5 text-[#0A192F]" />
                    <h3 className="text-sm font-bold text-[#0A192F]">Analyse des écarts</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Suivez la courbe des ventes sur 30 jours, les excédents ou manquants par gérant et le bilan net.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                    <Layers className="h-5 w-5 text-[#0A192F]" />
                    <h3 className="text-sm font-bold text-[#0A192F]">Catalogue sur mesure</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Configurez vos boissons, tarifs unitaires, conditionnements et règles spéciales en toute autonomie.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                    <FileCheck2 className="h-5 w-5 text-[#0A192F]" />
                    <h3 className="text-sm font-bold text-[#0A192F]">Journal d’audit &amp; PDF</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Toute correction, suppression ou anomalie négative est enregistrée et traçable dans vos rapports.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING SECTION */}
        <section id="pricing" className="border-b border-slate-200 bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Offre unique sans frais cachés
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0A192F] [text-wrap:balance]">
                  {t("landing.pricing_title")}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {t("landing.pricing_desc")}
                </p>
                <div className="pt-2">
                  <Link
                    href="/verify"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A192F] hover:underline"
                  >
                    <ShieldCheck className="h-4 w-4 text-amber-600" />
                    Vérifier l’authenticité d’un document existant
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-6">
                    <div>
                      <h3 className="text-lg font-bold text-[#0A192F]">
                        {t("landing.price_card_title")}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tout inclus · Sans limite d’articles
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-extrabold font-mono text-[#0A192F] tabular-nums">
                        5 000
                      </span>
                      <span className="ml-1.5 text-sm font-semibold text-slate-600">
                        {t("landing.price_unit")}
                      </span>
                    </div>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                    {[
                      t("landing.feat1"),
                      t("landing.feat2"),
                      t("landing.feat3"),
                      t("landing.feat4"),
                      "Rapports PDF & code QR",
                      "Gestion multi-gérants par PIN",
                    ].map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-emerald-700 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Link href="/register" className="flex-1">
                      <Button
                        className="w-full bg-[#0A192F] text-white hover:bg-[#13294B] whitespace-nowrap"
                        size="lg"
                      >
                        {t("landing.hero_cta")}
                      </Button>
                    </Link>
                    <a
                      href="https://wa.me/2290161170017"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button
                        variant="outline"
                        size="lg"
                        className="w-full sm:w-auto border-slate-300 text-[#0A192F] hover:bg-white whitespace-nowrap"
                      >
                        {t("landing.price_cta")}
                      </Button>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section id="faq" className="border-b border-slate-200 bg-[#F8FAFC] py-16 lg:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-[#0A192F]">{t("landing.faq_title")}</h2>
              <p className="text-sm text-slate-600">
                Tout savoir sur l’ouverture de compte et le fonctionnement quotidien.
              </p>
            </div>

            <Accordion
              type="single"
              collapsible
              className="bg-white rounded-xl border border-slate-200 px-6"
            >
              <AccordionItem value="item-1">
                <AccordionTrigger className="text-sm font-semibold text-[#0A192F]">
                  {t("landing.q1")}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-slate-600">
                  {t("landing.a1")}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="item-2">
                <AccordionTrigger className="text-sm font-semibold text-[#0A192F]">
                  {t("landing.q2")}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-slate-600">
                  {t("landing.a2")}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="item-3">
                <AccordionTrigger className="text-sm font-semibold text-[#0A192F]">
                  {t("landing.q3")}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-slate-600">
                  {t("landing.a3")}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="item-4">
                <AccordionTrigger className="text-sm font-semibold text-[#0A192F]">
                  {t("landing.q4")}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-slate-600">
                  {t("landing.a4")}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        {/* QUIET FINAL CTA */}
        <section className="border-b border-slate-200 bg-white py-14 lg:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A192F] [text-wrap:balance]">
              {t("landing.ready_title")}
            </h2>
            <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600">
              {t("landing.ready_desc")}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <Link href="/register">
                <Button
                  size="lg"
                  className="w-full sm:w-auto gap-2 bg-[#0A192F] text-white hover:bg-[#13294B] whitespace-nowrap"
                >
                  {t("landing.hero_cta")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a
                href="https://whatsapp.com/channel/0029VbAz1eIGk1G0jL4IPe2d"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto border-slate-300 text-[#0A192F] hover:bg-slate-50 whitespace-nowrap"
                >
                  {t("landing.whatsapp_channel")}
                </Button>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; <Copyright /> Inventaire Pro. Tous droits réservés.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/verify" className="hover:text-[#0A192F] transition-colors">
              {t("common.verify_doc")}
            </Link>
            <a
              href="https://wa.me/2290161170017"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0A192F] hover:underline"
            >
              Service Client : +229 0161170017
            </a>
            <LanguageSwitcher />
          </div>
        </div>
      </footer>
    </div>
  );
}
