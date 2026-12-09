"use client";

import React, { useEffect, useState } from "react";
import { collectionGroup, query, where, getDocs, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { HistoryEntry } from "@/lib/types";
import { Loader2, ShieldCheck, AlertCircle, ArrowLeft, Printer, Archive, ShoppingCart, DollarSign, Calculator } from "lucide-react";
import { format } from 'date-fns';
import { fr, es, enUS } from 'date-fns/locale';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useTranslation } from "@/context/TranslationContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";
const LOGO_URL = "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

const SummaryItem = ({ label, value, className = '' }: { label: string, value: string | number, className?: string }) => (
    <div className={`flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0 ${className}`}>
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-sm font-bold text-black">{typeof value === 'number' ? value.toLocaleString() + ' FCFA' : value}</span>
    </div>
);

const SectionTitle = ({ children, icon: Icon }: { children: React.ReactNode, icon?: any }) => (
    <h3 className="text-base font-bold uppercase tracking-wider border-b-2 border-black pb-1 mb-4 text-black mt-10 flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4" />}
        {children}
    </h3>
);

const getPackagingLabel = (type: string, quantity: number, t: (p: string) => string) => {
    const isPlural = quantity > 1;
    switch (type) {
        case 'casier': return isPlural ? 'casiers' : 'casier';
        case 'carton': return isPlural ? 'cartons' : 'carton';
        case 'sachet': return isPlural ? 'sachets' : 'sachet';
        default: return isPlural ? 'unités' : 'unité';
    }
};

const getSmartComment = (sold: number, trous: number | undefined, language: string) => {
    if (!trous || trous <= 1) return null;
    const count = sold / trous;
    const isFr = language === 'fr';
    const isEs = language === 'es';

    if (sold % trous === 0) {
        if (isFr) return `(soit ${count} ${count > 1 ? 'casiers' : 'casier'})`;
        if (isEs) return `(o sea ${count} ${count > 1 ? 'cajones' : 'cajón'})`;
        return `(that is ${count} ${count > 1 ? 'cases' : 'case'})`;
    }
    if (sold % trous === trous / 2) {
        const whole = Math.floor(count);
        if (isFr) return whole === 0 ? "(soit demi casier)" : `(soit ${whole} et demi casier)`;
        if (isEs) return whole === 0 ? "(o sea medio cajón)" : `(o sea ${whole} y medio cajón)`;
        return whole === 0 ? "(that is half case)" : `(that is ${whole} and half case)`;
    }
    return null;
};

export default function PublicVerificationPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: verificationId } = React.use(params);
    const [entry, setEntry] = useState<HistoryEntry | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { t, language } = useTranslation();

    const dateLocale = language === 'es' ? es : language === 'en' ? enUS : fr;

    useEffect(() => {
        const fetchEntry = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const historyQuery = query(collectionGroup(db, 'history'), where('id', '==', verificationId), limit(1));
                const querySnapshot = await getDocs(historyQuery);
                if (!querySnapshot.empty) {
                    setEntry(querySnapshot.docs[0].data() as HistoryEntry);
                } else {
                    setError(t('common.error'));
                }
            } catch (err: any) {
                console.error("Verification error:", err);
                setError(t('common.error'));
            } finally {
                setIsLoading(false);
            }
        };
        fetchEntry();
    }, [verificationId, t]);

    if (isLoading) {
        return (
            <div className="flex h-screen flex-col items-center justify-center bg-[#F8FAFC]">
                <Loader2 className="h-10 w-10 animate-spin text-[#0A192F]" />
                <p className="mt-4 text-sm font-medium text-slate-600">{t('common.loading')}</p>
            </div>
        );
    }

    if (error || !entry) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-4">
                <AlertCircle className="h-14 w-14 text-rose-700 mb-5" />
                <h1 className="text-xl font-bold font-headline text-rose-700 mb-3">{t('common.error')}</h1>
                <Link href="/verify"><Button variant="outline" className="border-slate-200"><ArrowLeft className="mr-2 h-4 w-4" /> {t('common.back')}</Button></Link>
            </main>
        );
    }

    const resultLabel = entry.finalResult > 0 ? t('docs.verdict_surplus') : entry.finalResult < 0 ? t('docs.verdict_missing') : t('docs.verdict_ok');
    const resultColorClass = entry.finalResult > 0 ? 'bg-green-100 border-green-600 text-green-800' : entry.finalResult < 0 ? 'bg-red-100 border-red-600 text-red-800' : 'bg-gray-100 border-gray-600 text-gray-800';

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-10">
            <header className="max-w-4xl mx-auto mb-6 flex flex-wrap gap-3 justify-between items-center no-print bg-white border border-slate-200 rounded-xl px-4 py-3">
                <Link href="/verify"><Button variant="ghost" className="text-slate-700 hover:text-[#0A192F]"><ArrowLeft className="mr-2 h-4 w-4" /> {t('common.back')}</Button></Link>
                <div className="flex items-center gap-3">
                    <LanguageSwitcher />
                    <div className="hidden md:flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-md font-semibold text-xs">
                        <ShieldCheck className="h-4 w-4" /> {t('docs.authenticity_certified')}
                    </div>
                    <Button variant="outline" className="border-slate-200 font-semibold text-xs h-9" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" /> {t('common.print')}</Button>
                </div>
            </header>

            <div className="bg-white text-black p-10 pt-16 font-sans max-w-4xl mx-auto printable-area shadow-2xl relative overflow-hidden border">
                {/* Signature Watermark - Répétée pour couvrir tout le document scrollable */}
                <div className="fixed inset-0 pointer-events-none z-0 flex flex-col items-center justify-around opacity-[0.08] print:opacity-[0.12]">
                    <img src={SIGNATURE_URL} alt="Watermark" className="w-1/2 h-auto object-contain -rotate-12" />
                    <img src={SIGNATURE_URL} alt="Watermark" className="w-1/2 h-auto object-contain -rotate-12" />
                    <img src={SIGNATURE_URL} alt="Watermark" className="w-1/2 h-auto object-contain -rotate-12" />
                </div>

                <div className="relative z-10">
                    <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <img src={LOGO_URL} alt="Logo" className="h-16 w-auto object-contain" />
                            </div>
                            <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">{t('docs.certification_title')}</p>
                            <p className="text-[10px] text-gray-800 mt-2 font-mono font-bold">{t('common.verif_id')}: {entry.id}</p>
                        </div>
                        <div className="text-right">
                            <h2 className="text-2xl font-black uppercase text-black">{t('docs.official_report')}</h2>
                            <p className="text-base font-bold text-gray-800 mt-1">{format(new Date(entry.date), "d MMMM yyyy", { locale: dateLocale })}</p>
                            <p className="text-base text-gray-700 mt-1">{t('common.manager_label')}: <span className="font-bold underline">{entry.managerName}</span></p>
                        </div>
                    </div>

                    <main>
                        {/* 1. RÉSUMÉ FINANCIER */}
                        <section className="mb-10">
                            <SectionTitle icon={DollarSign}>{t('docs.financial_summary')}</SectionTitle>
                            <div className="grid grid-cols-2 gap-x-16 bg-gray-50/80 p-6 rounded-md border border-gray-300">
                                <div className="space-y-1">
                                    <SummaryItem label={t('calculations.old_stock')} value={entry.oldStock} />
                                    <SummaryItem label={t('dashboard.arrivals_total')} value={entry.arrivalTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label={t('calculations.general_stock')} value={entry.generalStock} className="font-bold text-base" />
                                    <SummaryItem label={t('stock.value')} value={entry.currentStockTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label={t('calculations.theoretical')} value={entry.theoreticalSales} className="text-lg text-black font-black" />
                                </div>
                                <div className="space-y-1">
                                    <SummaryItem label={t('calculations.encaissement')} value={entry.encaissement} />
                                    <SummaryItem label={t('calculations.expenses')} value={entry.totalExpenses} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="RESTE FINAL" value={entry.finalReste} className="font-bold" />
                                    <SummaryItem label={t('calculations.available_cash')} value={entry.especeGerant} />
                                </div>
                            </div>
                            
                            <div className={`mt-8 p-8 border-[6px] rounded-xl text-center shadow-md ${resultColorClass}`}>
                                <p className="text-xs font-bold uppercase tracking-[0.2em] mb-2 text-gray-600">{t('docs.caisse_status')}</p>
                                <div className="text-5xl font-black tracking-tighter">
                                    {resultLabel} : {Math.abs(entry.finalResult).toLocaleString()} FCFA
                                </div>
                            </div>
                        </section>

                        {/* 2. BILAN LOGISTIQUE / VENDUS */}
                        {entry.movements && entry.movements.length > 0 && (
                            <section className="mb-10" style={{ breakInside: 'avoid' }}>
                                <SectionTitle icon={Calculator}>{t('docs.logistics_summary')}</SectionTitle>
                                <table className="w-full text-[10px] border-collapse border-2 border-black">
                                    <thead>
                                        <tr className="bg-gray-800 text-white">
                                            <th className="text-left py-2 px-2 border border-gray-600">{t('stock.drink')}</th>
                                            <th className="text-center py-2 px-2 border border-gray-600">{t('docs.initial_bt')}</th>
                                            <th className="text-center py-2 px-2 border border-gray-600">{t('docs.entries')}</th>
                                            <th className="text-center py-2 px-2 border border-gray-600">{t('docs.reste_bt')}</th>
                                            <th className="text-center py-2 px-2 border border-gray-600 bg-black text-yellow-400">{t('docs.sold_bt')}</th>
                                            <th className="text-right py-2 px-2 border border-gray-600">{t('stock.value')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entry.movements.map((m, i) => (
                                            <tr key={i} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                                <td className="py-1 px-2 font-bold">{m.nom}</td>
                                                <td className="text-center py-1 px-2">{m.initial}</td>
                                                <td className="text-center py-1 px-2">{m.arrival} {getPackagingLabel(m.type, m.arrival, t)}</td>
                                                <td className="text-center py-1 px-2 font-bold">{m.physical}</td>
                                                <td className="text-center py-1 px-2 font-black bg-gray-100">
                                                    <div className="flex flex-col">
                                                        <span>{m.sold} bt.</span>
                                                        <span className="text-[8px] italic text-gray-500">{getSmartComment(m.sold, m.trous, language)}</span>
                                                    </div>
                                                </td>
                                                <td className="text-right py-1 px-2">{m.totalValue.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </section>
                        )}

                        {/* 3. DÉTAIL STOCK PHYSIQUE (MOVED BEFORE ARRIVALS) */}
                        {entry.stockDetails && entry.stockDetails.length > 0 && (
                            <section className="mb-10" style={{ breakInside: 'avoid' }}>
                                <SectionTitle icon={Archive}>{t('docs.stock_detail')}</SectionTitle>
                                <table className="w-full text-[9px] border-collapse border border-gray-300">
                                    <thead>
                                        <tr className="bg-gray-100">
                                            <th className="text-left py-2 px-2 border">{t('stock.drink')}</th>
                                            <th className="text-center py-2 px-2 border">{t('stock.quantity')}</th>
                                            <th className="text-right py-2 px-2 border">{t('stock.value')} (F)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entry.stockDetails.filter(s => s.quantity > 0).map((s, idx) => (
                                            <tr key={idx} className="border-b">
                                                <td className="py-1 px-2 border">{s.boisson.nom}</td>
                                                <td className="text-center py-1 px-2 border font-bold">{s.quantity}</td>
                                                <td className="text-right py-1 px-2 border">{s.value.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </section>
                        )}

                        {/* 4. DÉTAIL DES ARRIVAGES */}
                        {entry.arrivalDetails && entry.arrivalDetails.length > 0 && (
                            <section className="mb-10" style={{ breakInside: 'avoid' }}>
                                <SectionTitle icon={ShoppingCart}>{t('docs.arrivals_detail')}</SectionTitle>
                                <div className="space-y-4">
                                    {entry.arrivalDetails.map((arrival, idx) => (
                                        <div key={idx} className="border border-gray-300 rounded-md p-4">
                                            <p className="text-xs font-bold mb-2 uppercase text-gray-600">Lot reçu le {format(new Date(arrival.date), 'dd/MM/yyyy')}</p>
                                            <table className="w-full text-[9px] border-collapse">
                                                <thead>
                                                    <tr className="bg-gray-100 border-b border-gray-300">
                                                        <th className="text-left py-1 px-2">Produit</th>
                                                        <th className="text-center py-1 px-2">Format</th>
                                                        <th className="text-center py-1 px-2">Quantité</th>
                                                        <th className="text-right py-1 px-2">Valeur</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {arrival.details.map((item, iIdx) => (
                                                        <tr key={iIdx} className="border-b border-gray-200">
                                                            <td className="py-1 px-2">{item.nom}</td>
                                                            <td className="text-center py-1 px-2">{item.unitesParEmballage} trous</td>
                                                            <td className="text-center py-1 px-2 font-bold">{item.quantite} {item.type}(s)</td>
                                                            <td className="text-right py-1 px-2">{item.valeur.toLocaleString()} F</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* 5. DÉTAIL DES DÉPENSES */}
                        {entry.expenseDetails && entry.expenseDetails.length > 0 && (
                            <section className="mb-10" style={{ breakInside: 'avoid' }}>
                                <SectionTitle icon={DollarSign}>{t('docs.expenses_detail')}</SectionTitle>
                                <div className="grid grid-cols-2 gap-4">
                                    {entry.expenseDetails.map((exp, idx) => (
                                        <div key={idx} className="flex justify-between items-center p-2 border-b border-gray-300 italic text-[10px]">
                                            <span>{exp.motif}</span>
                                            <span className="font-bold">{exp.montant.toLocaleString()} F</span>
                                        </div>
                                    ))}
                                    <div className="col-span-2 text-right pt-2 font-black text-xs uppercase">
                                        TOTAL DÉPENSES : {entry.totalExpenses.toLocaleString()} FCFA
                                    </div>
                                </div>
                            </section>
                        )}
                    </main>
                    
                    <footer className="mt-12 text-center pt-4 border-t-4 border-double border-black">
                        <p className="text-center text-[7px] text-gray-400 mt-4 font-mono uppercase">
                            {t('docs.generated_on')} {format(new Date(), 'd MMMM yyyy HH:mm:ss', { locale: dateLocale })} - ID: {entry.id}
                        </p>
                    </footer>
                </div>
            </div>
        </div>
    );
}
