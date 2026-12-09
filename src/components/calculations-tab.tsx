"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Trash2, Save, Printer, RefreshCw, UserPlus, ShieldAlert, AlertCircle, Sparkles, Lock, ArrowRight, RotateCcw, Calculator as CalcIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { CalculationData, Manager, UserData, HistoryEntry, StockMovement } from '@/lib/types';
import { format } from 'date-fns';
import { fr, es, enUS } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ManagerForm } from './ManagerForm';
import PasswordPromptDialog from '@/components/PasswordPromptDialog';
import type { StockItem } from './stock-tab';
import type { ArrivalItem } from './arrival-tab';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { useTranslation } from "@/context/TranslationContext";
import { doc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";
const LOGO_URL = "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

export interface Expense {
    id: number;
    motif: string;
    montant: number;
}

interface CalculationsTabProps {
    initialOldStock: number;
    setInitialOldStock: (value: number) => void;
    arrivalTotal: number;
    currentStockTotal: number;
    onSaveResults: (calculationData: CalculationData) => void;
    calculationDate: string;
    setCalculationDate: (date: string) => void;
    managerName: string;
    setManagerName: (name: string) => void;
    encaissement: number;
    setEncaissement: (value: number) => void;
    expenses: Expense[];
    setExpenses: (expenses: Expense[]) => void;
    especeGerant: number;
    setEspeceGerant: (value: number) => void;
    isCorrectionMode?: boolean;
    managers: Manager[];
    userData?: UserData | null;
    stockDetails?: StockItem[];
    arrivalDetails?: ArrivalItem[];
    historyId?: string;
    lastHistoryEntry?: HistoryEntry | null;
    stockQuantities?: Record<string, number>;
}

const SummaryItem = ({ label, value, className = '' }: { label: string, value: string | number, className?: string }) => (
    <div className={`flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0 ${className}`}>
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-sm font-bold text-black">{typeof value === 'number' ? value.toLocaleString() + ' FCFA' : value}</span>
    </div>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <h3 className="text-base font-bold uppercase tracking-wider border-b-2 border-black pb-1 mb-4 text-black mt-8">{children}</h3>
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

export default function CalculationsTab({
    initialOldStock,
    setInitialOldStock,
    arrivalTotal,
    currentStockTotal,
    onSaveResults,
    calculationDate,
    setCalculationDate,
    managerName,
    setManagerName,
    encaissement,
    setEncaissement,
    expenses,
    setExpenses,
    especeGerant,
    setEspeceGerant,
    isCorrectionMode = false,
    managers,
    userData,
    stockDetails = [],
    arrivalDetails = [],
    historyId = "",
    lastHistoryEntry = null,
    stockQuantities = {}
}: CalculationsTabProps) {
    const { user, activeProfile } = useAuth();
    const { t, language } = useTranslation();
    const [oldStockInput, setOldStockInput] = useState(initialOldStock.toString());
    const [newExpenseMotif, setNewExpenseMotif] = useState('');
    const [newExpenseAmount, setNewExpenseAmount] = useState('');
    const [showFinalResult, setShowFinalResult] = useState(false);
    const { toast } = useToast();
    const [isManagerFormOpen, setIsManagerFormOpen] = useState(false);

    const dateLocale = language === 'es' ? es : language === 'en' ? enUS : fr;

    const canSave = activeProfile?.isOwner ?? true;

    // Filtrer pour ne garder que les gérants caissiers
    const cashierManagers = useMemo(() => {
        return managers.filter(m => m.isCashier);
    }, [managers]);

    useEffect(() => { setOldStockInput(initialOldStock.toString()); }, [initialOldStock]);
    useEffect(() => { setShowFinalResult(false); }, [initialOldStock, arrivalTotal, currentStockTotal]);
    useEffect(() => { if(isCorrectionMode) setShowFinalResult(true); }, [isCorrectionMode]);

    const handleUpdateOldStock = () => {
        const newValue = Number(oldStockInput);
        if (!isNaN(newValue)) {
            setInitialOldStock(newValue);
            toast({ title: t('common.success') });
        }
    };

    const generalStock = initialOldStock + arrivalTotal;
    const theoreticalSales = generalStock - currentStockTotal;
    const resteValue = theoreticalSales - encaissement;
    const totalExpenses = expenses.reduce((acc, exp) => acc + exp.montant, 0);
    const finalResteValue = resteValue - totalExpenses;
    const finalResultValue = especeGerant - finalResteValue;

    const movements: StockMovement[] = useMemo(() => {
        const uniqueBoissons = new Set([
            ...(lastHistoryEntry?.stockDetails.map(s => s.boisson.nom) || []),
            ...Object.keys(stockQuantities),
            ...arrivalDetails.flatMap(a => a.details.map(d => d.nom))
        ]);

        return Array.from(uniqueBoissons).map(nom => {
            const initial = lastHistoryEntry?.stockDetails.find(s => s.boisson.nom === nom)?.quantity || 0;
            const arrivalUnits = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === nom);
                return acc + (item?.totalUnites || 0);
            }, 0);
            const physical = stockQuantities[nom] || 0;
            const theoretical = initial + arrivalUnits;
            const sold = theoretical - physical;
            const boisson = stockDetails.find(s => s.boisson.nom === nom)?.boisson || lastHistoryEntry?.stockDetails.find(s => s.boisson.nom === nom)?.boisson;
            return {
                nom, initial, theoretical, physical, sold,
                arrival: arrivalDetails.reduce((acc, a) => acc + (a.details.find(d => d.nom === nom)?.quantite || 0), 0),
                unitPrice: boisson?.prix || 0,
                totalValue: sold * (boisson?.prix || 0),
                type: boisson?.type || 'unite',
                trous: boisson ? (Array.isArray(boisson.trous) ? boisson.trous[0] : boisson.trous) : undefined
            };
        }).filter(m => m.theoretical > 0 || m.physical > 0 || m.sold !== 0);
    }, [lastHistoryEntry, stockQuantities, arrivalDetails, stockDetails]);

    const anomalies = movements.filter(m => m.sold < 0);

    const handleClearGhostItem = async (nom: string) => {
        if (!user) return;
        try {
            const docRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
            await updateDoc(docRef, { [nom]: deleteField() });
            toast({ title: "Article supprimé", description: `${nom} a été retiré de l'inventaire en cours.` });
        } catch (error) {
            toast({ title: "Erreur", description: "Impossible de supprimer l'article.", variant: "destructive" });
        }
    };

    const addExpense = () => {
        const montant = parseFloat(newExpenseAmount);
        if (newExpenseMotif && !isNaN(montant)) {
            setExpenses(prev => [...prev, { id: Date.now(), motif: newExpenseMotif, montant }]);
            setNewExpenseMotif(''); setNewExpenseAmount('');
        }
    };

    const handleSave = () => {
        if (!canSave) return;
        if (anomalies.length > 0) {
            toast({ 
                title: "Calcul Impossible", 
                description: "Veuillez corriger les vendus négatifs avant d'enregistrer.",
                variant: "destructive" 
            });
            return;
        }
        onSaveResults({
            date: calculationDate, managerName, oldStock: initialOldStock, arrivalTotal, generalStock,
            currentStockTotal, theoreticalSales, encaissement, reste: resteValue, totalExpenses,
            finalReste: finalResteValue, especeGerant, finalResult: finalResultValue
        });
        setShowFinalResult(false);
    }

    const formattedDate = format(new Date(calculationDate), 'd MMMM yyyy', { locale: dateLocale });
    const resultLabel = finalResultValue > 0 ? t('docs.verdict_surplus') : finalResultValue < 0 ? t('docs.verdict_missing') : t('docs.verdict_ok');
    const resultColorClass = finalResultValue > 0 ? 'bg-green-100 border-green-600 text-green-800' : finalResultValue < 0 ? 'bg-red-100 border-red-600 text-red-800' : 'bg-gray-100 border-gray-600 text-gray-800';
    
    const verificationUrl = typeof window !== 'undefined' ? `${window.location.origin}/v/${historyId}` : '';
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(verificationUrl)}`;

    return (
        <>
            <div className="hidden print:block bg-white text-black p-10 pt-16 font-sans max-w-4xl mx-auto printable-area min-h-screen relative overflow-hidden" style={{ width: '210mm' }}>
                <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center opacity-[0.08] print:opacity-[0.12]">
                    <img src={SIGNATURE_URL} alt="Watermark" className="w-1/2 h-auto object-contain -rotate-12" />
                </div>

                <div className="relative z-10">
                    <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6">
                        <div className="flex gap-4">
                            <div className="bg-black p-2 rounded"><img src={qrCodeUrl} alt="Verify" className="w-20 h-20 invert" /></div>
                            <div>
                                <img src={LOGO_URL} alt="Logo" className="h-16 w-auto object-contain" />
                                <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">{t('docs.certification_title')}</p>
                                <p className="text-[10px] text-gray-800 mt-2 font-mono font-bold">{t('common.verif_id')}: {historyId}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <h2 className="text-2xl font-black uppercase text-black">{userData?.name || 'VOTRE ÉTABLISSEMENT'}</h2>
                            <p className="text-base font-bold text-gray-800 mt-1">{t('docs.official_report')} {formattedDate.toUpperCase()}</p>
                            <p className="text-base text-gray-700 mt-1">{t('common.manager_label')}: <span className="font-bold underline">{managerName || '...'}</span></p>
                        </div>
                    </div>

                    <main>
                        <section className="mb-8">
                            <SectionTitle>{t('docs.financial_summary')}</SectionTitle>
                            <div className="grid grid-cols-2 gap-x-16 bg-gray-50/80 p-6 rounded-md border border-gray-300">
                                <div className="space-y-1">
                                    <SummaryItem label={t('calculations.old_stock')} value={initialOldStock} />
                                    <SummaryItem label={t('dashboard.arrivals_total')} value={arrivalTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label={t('calculations.general_stock')} value={generalStock} className="font-bold text-base" />
                                    <SummaryItem label={t('stock.value')} value={currentStockTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label={t('calculations.theoretical')} value={theoreticalSales} className="text-lg text-black font-black" />
                                </div>
                                <div className="space-y-1">
                                    <SummaryItem label={t('calculations.encaissement')} value={encaissement} />
                                    <SummaryItem label={t('calculations.expenses')} value={totalExpenses} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="RESTE FINAL" value={finalResteValue} className="font-bold" />
                                    <SummaryItem label={t('calculations.available_cash')} value={especeGerant} />
                                </div>
                            </div>
                            <div className={`mt-8 p-8 border-[6px] rounded-xl text-center shadow-md ${resultColorClass}`}>
                                <p className="text-xs font-bold uppercase tracking-[0.2em] mb-2 text-gray-600">{t('docs.caisse_status')}</p>
                                <div className="text-5xl font-black tracking-tighter">{resultLabel} : {Math.abs(finalResultValue).toLocaleString()} FCFA</div>
                            </div>
                        </section>
                    </main>
                    
                    <footer className="mt-12 pt-4 border-t-4 border-double border-black">
                        <p className="text-center text-[7px] text-gray-400 mt-4 font-mono uppercase">
                            {t('docs.generated_on')} {format(new Date(), 'd MMMM yyyy HH:mm:ss', { locale: dateLocale })} - ID: {historyId}
                        </p>
                    </footer>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
                <div className="space-y-6">
                    {anomalies.length > 0 && (
                        <Card className="border-red-300 bg-red-50/40 overflow-hidden">
                            <div className="bg-red-700 text-white px-5 py-3.5 flex items-center gap-2.5">
                                <ShieldAlert className="h-5 w-5" />
                                <span className="font-bold text-sm">{t('common.error')} : Vendus négatifs détectés</span>
                            </div>
                            <CardContent className="pt-5 px-5 space-y-3">
                                <p className="text-xs text-red-800 font-medium">Le stock physique compté dépasse le stock théorique disponible.</p>
                                {anomalies.map((anom, idx) => (
                                    <div key={idx} className="flex flex-col gap-2 p-3.5 rounded-lg bg-white border border-red-200">
                                        <div className="flex justify-between items-start gap-3">
                                            <div className="flex gap-2.5">
                                                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                                                <div>
                                                    <div className="text-sm font-bold text-red-800">{anom.nom}</div>
                                                    <div className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                                                        {anom.theoretical} (Dépôt) - {anom.physical} (Compté) = <span className="font-bold text-red-700">{anom.sold} bouteilles</span>
                                                    </div>
                                                </div>
                                            </div>
                                            {!stockDetails.some(s => s.boisson.nom === anom.nom) && (
                                                <Button 
                                                    variant="ghost" 
                                                    size="sm" 
                                                    className="h-8 text-xs text-red-700 hover:bg-red-50 shrink-0"
                                                    onClick={() => handleClearGhostItem(anom.nom)}
                                                >
                                                    <RotateCcw className="h-3.5 w-3.5" /> Nettoyer
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader className="border-b border-slate-100 pb-4">
                            <CardTitle>{t('calculations.summary')}</CardTitle>
                            <CardDescription>{t('common.date')} : {formattedDate}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-5">
                             <div className="space-y-1.5">
                                 <Label htmlFor="managerName">{t('common.manager')}</Label>
                                 <Select value={managerName} onValueChange={setManagerName}>
                                    <SelectTrigger id="managerName"><SelectValue placeholder="Choisir le caissier responsable..." /></SelectTrigger>
                                    <SelectContent>
                                        {cashierManagers.length === 0 ? (
                                            <div className="p-2 text-xs text-slate-500 italic">Aucun gérant caissier configuré.</div>
                                        ) : (
                                            cashierManagers.map(m => <SelectItem key={m.id} value={m.nom}>{m.nom}</SelectItem>)
                                        )}
                                        <Separator className="my-1" />
                                        <div onMouseDown={(e) => { e.preventDefault(); setIsManagerFormOpen(true); }} className="relative flex cursor-pointer items-center rounded-sm py-1.5 pl-8 pr-2 text-sm hover:bg-slate-100"><UserPlus className="absolute left-2 h-4 w-4" /> {t('common.admin')}</div>
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-1.5">
                                <Label htmlFor="calculationDate">{t('common.date')}</Label>
                                <Input id="calculationDate" type="date" value={calculationDate} onChange={(e) => setCalculationDate(e.target.value)} disabled={isCorrectionMode} />
                            </div>
                            <div className="flex gap-2 items-end">
                                <div className="flex-grow space-y-1.5">
                                    <Label htmlFor="oldStockInput">{t('calculations.old_stock')} (FCFA)</Label>
                                    <Input type="number" id="oldStockInput" value={oldStockInput} onChange={(e) => setOldStockInput(e.target.value)} className="font-mono tabular-nums" />
                                </div>
                                <PasswordPromptDialog trigger={<Button variant="outline"><RefreshCw className="h-4 w-4"/> {t('calculations.update_btn')}</Button>} onSuccess={handleUpdateOldStock} actionDescription="update" />
                            </div>
                            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 font-mono tabular-nums">
                                <SummaryItem label={t('calculations.old_stock')} value={`${initialOldStock.toLocaleString()} FCFA`} />
                                <SummaryItem label={t('dashboard.arrivals_total')} value={`${arrivalTotal.toLocaleString()} FCFA`} />
                                <Separator />
                                <SummaryItem label={t('calculations.general_stock')} value={`${generalStock.toLocaleString()} FCFA`} />
                                <SummaryItem label={t('stock.value')} value={`${currentStockTotal.toLocaleString()} FCFA`} />
                                <Separator />
                                <SummaryItem label={t('calculations.theoretical')} value={`${theoreticalSales.toLocaleString()} FCFA`} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3"><CardTitle>{t('calculations.encaissement')}</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <Input type="number" value={encaissement || ''} onChange={(e) => setEncaissement(Number(e.target.value))} placeholder="0" className="h-11 font-mono font-semibold tabular-nums" />
                            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 font-mono tabular-nums">
                                <SummaryItem label={t('calculations.reste')} value={`${resteValue.toLocaleString()} FCFA`} />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader className="border-b border-slate-100 pb-4">
                            <CardTitle className="flex items-center gap-2">
                                <CalcIcon className="h-4 w-4 text-[#0A192F]" />
                                {t('calculations.expenses')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-5">
                            <form onSubmit={(e) => { e.preventDefault(); addExpense(); }} className="flex flex-col md:flex-row gap-2 mb-5">
                                <Input 
                                    value={newExpenseMotif} 
                                    onChange={e => setNewExpenseMotif(e.target.value)} 
                                    placeholder={t('calculations.motif')} 
                                    className="h-10"
                                />
                                <Input 
                                    type="number" 
                                    value={newExpenseAmount} 
                                    onChange={e => setNewExpenseAmount(e.target.value)} 
                                    placeholder={t('calculations.amount')} 
                                    className="md:w-36 h-10 font-mono tabular-nums" 
                                />
                                <Button type="submit" className="h-10 px-4">
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            </form>
                            
                            <div className="space-y-2 mb-5 max-h-60 overflow-y-auto scrollbar-visible pr-1">
                                {expenses.length === 0 ? (
                                    <p className="text-center text-slate-500 text-xs py-6 border border-dashed border-slate-200 rounded-lg bg-slate-50/60">
                                        Aucune dépense saisie.
                                    </p>
                                ) : (
                                    expenses.map(exp => (
                                        <div key={exp.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-200 group">
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-sm text-slate-900">{exp.motif}</span>
                                                <span className="text-xs font-mono font-bold text-[#0A192F] tabular-nums">{exp.montant.toLocaleString()} FCFA</span>
                                            </div>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-700 hover:bg-red-50" onClick={() => setExpenses(expenses.filter(e => e.id !== exp.id))}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))
                                )}
                            </div>

                            {expenses.length > 0 && (
                                <div className="p-4 rounded-lg bg-[#0A192F] text-white flex justify-between items-center">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">{t('history.total_expenses')}</span>
                                    <span className="text-lg font-bold font-mono tabular-nums text-amber-400">{totalExpenses.toLocaleString()} FCFA</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                    
                    <Card>
                        <CardHeader className="border-b border-slate-100 pb-4">
                            <CardTitle>{t('calculations.final_result')}</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-5">
                            <div className="flex gap-2 items-end">
                                <div className="flex-grow space-y-1.5">
                                    <Label>{t('calculations.available_cash')}</Label>
                                    <Input type="number" value={especeGerant || ''} onChange={(e) => setEspeceGerant(Number(e.target.value))} placeholder="0" className="h-11 font-mono font-semibold tabular-nums" />
                                </div>
                                <Button onClick={() => setShowFinalResult(true)} className="h-11">{t('calculations.calculate_btn')}</Button>
                            </div>
                            {showFinalResult && (
                                <div className="mt-4 text-center p-5 rounded-lg border border-slate-200 bg-slate-50">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t('calculations.final_result')} · {managerName || 'Gérant'}</h3>
                                    <div className={cn(
                                        "text-3xl font-bold font-mono tabular-nums mt-2",
                                        finalResultValue > 0 ? 'text-emerald-700' : finalResultValue < 0 ? 'text-red-700' : 'text-[#0A192F]'
                                    )}>
                                        {finalResultValue > 0 ? '+' : finalResultValue < 0 ? '-' : ''}{Math.abs(finalResultValue).toLocaleString()} FCFA
                                    </div>
                                    <p className="text-xs font-medium text-slate-600 mt-1">{resultLabel}</p>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter className="flex flex-col sm:flex-row justify-end gap-2 border-t border-slate-200 bg-slate-50/50 py-4">
                            {!canSave ? (
                                <Alert className="bg-amber-50 border-amber-200 py-2"><Lock className="h-4 w-4 text-amber-700" /> <AlertDescription className="text-xs font-semibold text-amber-900">{language === 'fr' ? 'Accès Propriétaire Requis' : 'Owner access required'}</AlertDescription></Alert>
                            ) : (
                                <Button onClick={handleSave} variant={anomalies.length > 0 ? "destructive" : "default"} className="w-full sm:w-auto">
                                    <Save className="h-4 w-4" /> {isCorrectionMode ? t('common.correct') : t('calculations.save_btn')}
                                </Button>
                            )}
                            <Button variant="outline" onClick={() => window.print()} className="w-full sm:w-auto">
                                <Printer className="h-4 w-4" />{t('calculations.report_print')}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
            <ManagerForm isOpen={isManagerFormOpen} setIsOpen={setIsManagerFormOpen} onManagerAdded={setManagerName} />
        </>
    );
}
