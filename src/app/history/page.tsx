"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { collection, onSnapshot, query, orderBy, doc, updateDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowLeft, Eye, Trash2, Pencil, History as HistoryIcon, ScrollText, PlusCircle, MinusCircle, ArrowRight, PackagePlus, PackageMinus, PackageSearch, Printer, Search, Calendar, User as UserIcon, X, TrendingUp, Archive, DollarSign, Calculator, ShoppingCart } from "lucide-react";
import { HistoryEntry, ChangeLog } from "@/lib/types";
import { Separator } from "@/components/ui/separator";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow, startOfDay, endOfDay } from 'date-fns';
import { fr, es, enUS } from 'date-fns/locale';
import { useMediaQuery } from "@/hooks/use-media-query";
import PasswordPromptDialog from "@/components/PasswordPromptDialog";
import { useTranslation } from "@/context/TranslationContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

import AppLayout from "@/components/AppLayout";

const SummaryItem = ({ label, value, className = '' }: { label: string, value: string, className?: string }) => (
    <div className={`flex justify-between items-center py-2 ${className}`}>
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value}</span>
    </div>
);

const getPackagingLabel = (type: string, quantity: number, t: any) => {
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

export default function HistoryPage() {
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<HistoryEntry | null>(null);
    const { user, activeProfile } = useAuth();
    const { t, language } = useTranslation();
    const [isLoading, setIsLoading] = useState(true);
    const [entryToDelete, setEntryToDelete] = useState<HistoryEntry | null>(null);
    const [isDeletePasswordPromptOpen, setIsDeletePasswordPromptOpen] = useState(false);
    
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [searchManager, setSearchManager] = useState("");

    const router = useRouter();
    const searchParams = useSearchParams();
    const targetId = searchParams.get('id');
    const { toast } = useToast();
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const isDesktop = useMediaQuery("(min-width: 768px)");

    const dateLocale = language === 'es' ? es : language === 'en' ? enUS : fr;

    useEffect(() => {
        if (!user) {
            setIsLoading(false);
            return;
        };

        const historyColRef = collection(db, 'users', user.uid, 'history');
        const q = query(historyColRef, orderBy('date', 'desc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const historyData = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() } as HistoryEntry))
                .filter(entry => !entry.isDeleted);
            setHistory(historyData);
            setIsLoading(false);
            
            if (targetId && !isDetailsOpen) {
                const entry = historyData.find(h => h.id === targetId);
                if (entry) {
                    setSelectedEntry(entry);
                    setIsDetailsOpen(true);
                }
            }
        }, (error) => {
            console.error("Erreur de lecture de l'historique:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, targetId]);

    const filteredHistory = useMemo(() => {
        return history.filter(entry => {
            const entryDate = startOfDay(new Date(entry.date));
            const start = startDate ? startOfDay(new Date(startDate)) : null;
            const end = endDate ? endOfDay(new Date(endDate)) : null;
            
            const dateMatch = (!start || entryDate >= start) && (!end || entryDate <= end);
            const managerMatch = !searchManager || entry.managerName.toLowerCase().includes(searchManager.toLowerCase());
            
            return dateMatch && managerMatch;
        });
    }, [history, startDate, endDate, searchManager]);

    const clearFilters = () => {
        setStartDate("");
        setEndDate("");
        setSearchManager("");
    };

    const handleSoftDelete = async () => {
        if (!user || !entryToDelete) return;
        try {
            const docRef = doc(db, 'users', user.uid, 'history', entryToDelete.id);
            await updateDoc(docRef, { 
                isDeleted: true,
                deletedAt: Timestamp.now(),
                deletedBy: activeProfile?.nom || 'Propriétaire'
            });
            toast({ title: t('common.archived') });
        } catch (error: any) {
            toast({ title: t('common.error'), variant: "destructive" });
        } finally {
            setEntryToDelete(null); 
        }
    };
    
    const handleRecharge = (entry: HistoryEntry) => {
        sessionStorage.setItem('correctionData', JSON.stringify(entry));
        router.push('/dashboard');
    }
    
    const openDetails = (entry: HistoryEntry) => {
        setSelectedEntry(entry);
        setIsDetailsOpen(true);
    };

    return (
        <AppLayout sectionTitle="Historique & Audits">
            <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A192F] font-headline">
                            {t('history.title')}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                            {t('history.subtitle')}
                        </p>
                    </div>
                </div>

                <Card className="no-print border-slate-200 bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100">
                        <CardTitle className="text-sm font-bold text-[#0A192F] flex items-center gap-2 font-headline">
                            <Search className="h-4 w-4 text-slate-500" /> {t('history.filters')}
                        </CardTitle>
                        <CardDescription className="text-xs">{t('history.filters_desc')}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="space-y-1.5">
                                <Label htmlFor="startDate" className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    <Calendar className="h-3.5 w-3.5" /> {t('history.from')}
                                </Label>
                                <Input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-10 text-xs font-medium font-mono bg-slate-50 border-slate-200" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="endDate" className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    <Calendar className="h-3.5 w-3.5" /> {t('history.to')}
                                </Label>
                                <Input id="endDate" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-10 text-xs font-medium font-mono bg-slate-50 border-slate-200" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="manager" className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    <UserIcon className="h-3.5 w-3.5" /> {t('common.manager')}
                                </Label>
                                <Input id="manager" placeholder={t('common.search')} value={searchManager} onChange={(e) => setSearchManager(e.target.value)} className="h-10 text-xs bg-slate-50 border-slate-200" />
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" className="flex-1 h-10 text-xs font-semibold border-slate-200" onClick={clearFilters} disabled={!startDate && !endDate && !searchManager}>
                                    <X className="mr-2 h-4 w-4" /> {t('history.reset')}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 bg-white overflow-hidden">
                    <CardHeader className="bg-slate-50/70 border-b border-slate-200 py-4">
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="text-base font-bold text-[#0A192F] font-headline">{t('history.certified_records')}</CardTitle>
                                <CardDescription className="text-xs tabular-nums">
                                    {filteredHistory.length} {t('history.records_found')}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {isLoading ? (
                            <p className="text-center text-slate-500 py-12 text-sm">{t('common.loading')}</p>
                        ) : filteredHistory.length === 0 ? (
                            <div className="text-center text-slate-500 py-12 text-sm">
                                <p>{t('history.no_records')}</p>
                                {(startDate || endDate || searchManager) && (
                                    <Button variant="link" onClick={clearFilters}>{t('history.clear_filters')}</Button>
                                )}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="bg-slate-50">
                                        <TableRow className="border-b border-slate-200">
                                            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 sm:px-6">{t('history.status_date')}</TableHead>
                                            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">{t('common.manager')}</TableHead>
                                            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">{t('calculations.final_result')}</TableHead>
                                            <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 sm:px-6">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredHistory.map(entry => (
                                            <TableRow key={entry.id} className="hover:bg-slate-50/80 transition-colors border-b border-slate-100">
                                                <TableCell className="whitespace-nowrap py-3.5 px-4 sm:px-6">
                                                    <div className="flex flex-col">
                                                        <span className="font-semibold text-slate-900">{format(new Date(entry.date), 'd MMMM yyyy', { locale: dateLocale })}</span>
                                                        {entry.modifieLe && (
                                                            <span className="inline-flex items-center w-fit mt-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                                                <HistoryIcon className="h-3 w-3 mr-1" />
                                                                {t('history.corrected')} {formatDistanceToNow(new Date(entry.modifieLe), { locale: dateLocale, addSuffix: true })}
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap py-3.5 px-4 font-medium text-slate-700">{entry.managerName}</TableCell>
                                                <TableCell className={`whitespace-nowrap font-mono font-bold tabular-nums py-3.5 px-4 ${entry.finalResult > 0 ? 'text-emerald-700' : entry.finalResult < 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                                                    {entry.finalResult > 0 ? `${t('common.surplus')} ${entry.finalResult.toLocaleString()} F` : entry.finalResult < 0 ? `${t('common.missing')} ${Math.abs(entry.finalResult).toLocaleString()} F` : t('common.point_good')}
                                                </TableCell>
                                                <TableCell className="text-right space-x-1.5 whitespace-nowrap py-3.5 px-4 sm:px-6">
                                                    <Button variant="outline" size="sm" onClick={() => openDetails(entry)} className="h-8 text-xs font-semibold border-slate-200">
                                                        <Eye className="mr-1.5 h-3.5 w-3.5" /> {t('common.details')}
                                                    </Button>
                                                    <PasswordPromptDialog
                                                        trigger={
                                                            <Button variant="outline" size="sm" className="h-8 text-xs font-semibold border-slate-200">
                                                                <Pencil className="mr-1.5 h-3.5 w-3.5" /> {t('common.correct')}
                                                            </Button>
                                                        }
                                                        onSuccess={() => handleRecharge(entry)}
                                                        actionDescription={`correction ${entry.date}`}
                                                    />
                                                     <Link href={`/history/${entry.id}/print`} target="_blank">
                                                        <Button variant="outline" size="sm" className="h-8 text-xs font-semibold border-slate-200">
                                                            <Printer className="mr-1.5 h-3.5 w-3.5" /> {t('common.print')}
                                                        </Button>
                                                    </Link>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg" onClick={() => { setEntryToDelete(entry); setIsDeletePasswordPromptOpen(true); }}>
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>

            {entryToDelete && (
                <PasswordPromptDialog
                    isOpen={isDeletePasswordPromptOpen}
                    setIsOpen={setIsDeletePasswordPromptOpen}
                    onSuccess={handleSoftDelete}
                    actionDescription={`delete ${entryToDelete.date}`}
                />
            )}

            <HistoryDetails isOpen={isDetailsOpen} setIsOpen={setIsDetailsOpen} entry={selectedEntry} isDesktop={isDesktop} />
        </AppLayout>
    );
}

interface HistoryDetailsProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    entry: HistoryEntry | null;
    isDesktop: boolean;
}

function HistoryDetails({ isOpen, setIsOpen, entry, isDesktop }: HistoryDetailsProps) {
    const { t, language } = useTranslation();
    if (!entry) return null;
    
    const dateLocale = language === 'es' ? es : language === 'en' ? enUS : fr;
    const title = `${t('history.details_title')} - ${format(new Date(entry.date), 'd MMMM yyyy', { locale: dateLocale })}`;

    const content = <HistoryDetailsContent entry={entry} />;

    if (isDesktop) {
        return (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="max-w-5xl border-slate-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="font-headline text-lg font-bold text-[#0A192F]">{title}</DialogTitle>
                        <DialogDescription>{t('common.manager')}: {entry.managerName}</DialogDescription>
                    </DialogHeader>
                    {content}
                    <DialogFooter>
                        <Button variant="outline" className="border-slate-200" onClick={() => setIsOpen(false)}>{t('common.close')}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }
    
    return (
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
            <DrawerContent>
                <DrawerHeader className="text-left">
                    <DrawerTitle className="font-headline text-lg font-bold text-[#0A192F]">{title}</DrawerTitle>
                    <DialogDescription>{t('common.manager')}: {entry.managerName}</DialogDescription>
                </DrawerHeader>
                <div className="px-4">{content}</div>
                <DrawerFooter className="pt-2">
                    <DrawerClose asChild>
                        <Button variant="outline">{t('common.close')}</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}

function HistoryDetailsContent({ entry }: { entry: HistoryEntry }) {
    const { t, language } = useTranslation();
    const dateLocale = language === 'es' ? es : language === 'en' ? enUS : fr;

    const renderChange = (change: ChangeLog) => {
        switch (change.type) {
            case 'stock': return <>{change.champ}: {change.ancienneValeur} ➔ {change.nouvelleValeur}</>;
            case 'field': return <>{change.champ}: {change.ancienneValeur} ➔ {change.nouvelleValeur}</>;
            default: return <>{change.champ}: {change.ancienneValeur} ➔ {change.nouvelleValeur}</>;
        }
    };

    return (
        <div className="max-h-[70vh] overflow-y-auto p-1 pr-4 scrollbar-visible">
            <Accordion type="multiple" className="w-full" defaultValue={['summary', 'movements', 'stock', 'arrivals', 'expenses']}>
                <AccordionItem value="summary">
                    <AccordionTrigger className="text-base font-semibold text-[#0A192F]">
                        <div className="flex items-center gap-2"><Calculator className="h-4 w-4 text-[#0A192F]" /> {t('history.summary_calculations')}</div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-2 tabular-nums">
                        <SummaryItem label={t('calculations.old_stock')} value={`${entry.oldStock.toLocaleString()} FCFA`} />
                        <SummaryItem label={t('dashboard.arrivals_total')} value={`${entry.arrivalTotal.toLocaleString()} FCFA`} />
                        <Separator />
                        <SummaryItem label={t('calculations.general_stock')} value={`${entry.generalStock.toLocaleString()} FCFA`} />
                        <SummaryItem label={t('stock.value')} value={`${entry.currentStockTotal.toLocaleString()} FCFA`} />
                        <Separator />
                        <SummaryItem label={t('history.theoretical_sales')} value={`${entry.theoreticalSales.toLocaleString()} FCFA`} />
                        <SummaryItem label={t('calculations.encaissement')} value={`${entry.encaissement.toLocaleString()} FCFA`} />
                        <SummaryItem label={t('calculations.reste')} value={`${entry.reste.toLocaleString()} FCFA`} />
                        <SummaryItem label={t('history.total_expenses')} value={`${entry.totalExpenses.toLocaleString()} FCFA`} />
                        <Separator />
                        <SummaryItem label={t('history.reste_final')} value={`${entry.finalReste.toLocaleString()} FCFA`} />
                        <SummaryItem label={t('history.available_cash_short')} value={`${entry.especeGerant.toLocaleString()} FCFA`} />
                        <Separator />
                         <div className={`text-lg font-bold font-mono tabular-nums mt-2 p-4 rounded-lg border text-center ${entry.finalResult > 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : entry.finalResult < 0 ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-900'}`}>
                            {entry.finalResult > 0 ? t('common.surplus') : entry.finalResult < 0 ? t('common.missing') : t('common.point_good')} : {Math.abs(entry.finalResult).toLocaleString()} FCFA
                        </div>
                    </AccordionContent>
                </AccordionItem>

                {entry.movements && (
                    <AccordionItem value="movements">
                        <AccordionTrigger className="text-base font-semibold text-[#0A192F]">
                            <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-[#0A192F]" /> {t('calculations.logistics_title')}</div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="border border-slate-200 rounded-lg overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-slate-50">
                                            <TableHead className="font-semibold uppercase text-[11px] text-slate-500">{t('stock.drink')}</TableHead>
                                            <TableHead className="text-center font-semibold uppercase text-[11px] text-slate-500">{t('docs.initial_bt')}</TableHead>
                                            <TableHead className="text-center font-semibold uppercase text-[11px] text-slate-500">{t('docs.entries')}</TableHead>
                                            <TableHead className="text-center font-semibold uppercase text-[11px] text-slate-500">{t('docs.reste_bt')}</TableHead>
                                            <TableHead className="text-center bg-[#0A192F]/5 font-semibold uppercase text-[11px] text-[#0A192F]">{t('docs.sold_bt')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {entry.movements.map((m, i) => (
                                            <TableRow key={i}>
                                                <TableCell className="font-semibold text-sm">{m.nom}</TableCell>
                                                <TableCell className="text-center text-sm font-mono tabular-nums">{m.initial}</TableCell>
                                                <TableCell className="text-center text-sm tabular-nums">{m.arrival} {getPackagingLabel(m.type, m.arrival, t)}</TableCell>
                                                <TableCell className="text-center font-semibold text-sm font-mono tabular-nums">{m.physical}</TableCell>
                                                <TableCell className="text-center bg-[#0A192F]/5">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold font-mono tabular-nums text-[#0A192F]">{m.sold} bt.</span>
                                                        <span className="text-[10px] italic text-slate-500">{getSmartComment(m.sold, m.trous, language)}</span>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}

                {entry.stockDetails && entry.stockDetails.length > 0 && (
                    <AccordionItem value="stock">
                        <AccordionTrigger className="text-base font-semibold text-[#0A192F]">
                            <div className="flex items-center gap-2"><Archive className="h-4 w-4 text-[#0A192F]" /> {t('history.stock_details')}</div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="border border-slate-200 rounded-lg overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-slate-50">
                                            <TableHead className="font-semibold uppercase text-[11px] text-slate-500">{t('stock.drink')}</TableHead>
                                            <TableHead className="text-center font-semibold uppercase text-[11px] text-slate-500">{t('stock.quantity')}</TableHead>
                                            <TableHead className="text-right font-semibold uppercase text-[11px] text-slate-500">{t('stock.value')} (F)</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {entry.stockDetails.filter(s => s.quantity > 0).map((s, idx) => (
                                            <TableRow key={idx}>
                                                <TableCell className="py-2 text-sm font-semibold">{s.boisson.nom}</TableCell>
                                                <TableCell className="py-2 text-center text-sm font-mono font-bold tabular-nums">{s.quantity}</TableCell>
                                                <TableCell className="py-2 text-right text-sm font-mono tabular-nums">{s.value.toLocaleString()}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}

                {entry.arrivalDetails && entry.arrivalDetails.length > 0 && (
                    <AccordionItem value="arrivals">
                        <AccordionTrigger className="text-base font-semibold text-[#0A192F]">
                            <div className="flex items-center gap-2"><ShoppingCart className="h-4 w-4 text-[#0A192F]" /> {t('history.arrival_details')}</div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="space-y-4">
                                {entry.arrivalDetails.map((arrival, idx) => (
                                    <div key={idx} className="border border-slate-200 rounded-lg p-3 bg-slate-50/70">
                                        <p className="text-xs font-semibold mb-2 uppercase tracking-wider text-slate-500">Lot du {new Date(arrival.date).toLocaleDateString()}</p>
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-white">
                                                    <TableHead className="font-semibold uppercase text-[10px] text-slate-500">{t('stock.drink')}</TableHead>
                                                    <TableHead className="text-center font-semibold uppercase text-[10px] text-slate-500">Format</TableHead>
                                                    <TableHead className="text-right font-semibold uppercase text-[10px] text-slate-500">Valeur</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {arrival.details.map((item, iIdx) => (
                                                    <TableRow key={iIdx}>
                                                        <td className="py-2 text-xs font-semibold">{item.nom}</td>
                                                        <td className="py-2 text-center text-xs font-medium tabular-nums">{item.quantite} {getPackagingLabel(item.type, item.quantite, t)}</td>
                                                        <td className="py-2 text-right text-xs font-mono tabular-nums">{item.valeur.toLocaleString()} F</td>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}

                {entry.expenseDetails && entry.expenseDetails.length > 0 && (
                    <AccordionItem value="expenses">
                        <AccordionTrigger className="text-base font-semibold text-[#0A192F]">
                            <div className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-[#0A192F]" /> {t('history.expense_details')}</div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {entry.expenseDetails.map((exp, idx) => (
                                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-200">
                                        <span className="text-sm font-medium text-slate-800">{exp.motif}</span>
                                        <span className="text-sm font-mono font-bold text-[#0A192F] tabular-nums">{exp.montant.toLocaleString()} F</span>
                                    </div>
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
                
                {entry.modificationLog && entry.modificationLog.length > 0 && (
                    <AccordionItem value="audit-log">
                        <AccordionTrigger className="text-base font-semibold text-[#0A192F]">
                            <div className="flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-[#0A192F]" /> {t('history.audit_log')}</div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="space-y-4">
                                {entry.modificationLog.slice().reverse().map((log, index) => (
                                    <div key={index} className="border p-4 rounded-lg bg-amber-50/70 border-amber-200">
                                        <h4 className="font-semibold text-sm mb-2 text-amber-900">
                                            {t('history.correction_at')} {format(new Date(log.dateModification), 'd MMMM yyyy à HH:mm', { locale: dateLocale })}
                                        </h4>
                                        <ul className="space-y-1 text-xs font-medium text-amber-950">
                                            {log.changements.map((change, cIndex) => (
                                                <li key={cIndex} className="flex items-center gap-2">
                                                    <ArrowRight className="h-3 w-3 text-amber-700" /> {renderChange(change)}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
            </Accordion>
        </div>
    );
}
