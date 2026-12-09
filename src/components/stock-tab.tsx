"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter as TableFoot, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { type Boisson } from '@/lib/data';
import { Printer, Search } from 'lucide-react';
import { format } from 'date-fns';
import { fr, es, enUS } from 'date-fns/locale';
import { UserData } from '@/lib/types';
import { useTranslation } from '@/context/TranslationContext';

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";
const LOGO_URL = "https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png";

export interface StockItem {
  boisson: Boisson;
  quantity: number;
  value: number;
}

interface StockTabProps {
  onStockUpdate: (total: number, details: StockItem[]) => void;
  boissons: Boisson[];
  stockQuantities: Record<string, number>;
  onQuantityChange: (quantities: Record<string, number>) => void;
  isCorrectionMode?: boolean;
  userData?: UserData | null;
}

function calculateValue(quantity: number, boisson: Boisson): number {
    if (quantity === 0) return 0;
    if (boisson.special) {
        const rawValue = (quantity / 3) * 1000;
        return Math.ceil(rawValue / 50) * 50;
    }
    return quantity * boisson.prix;
}

export default function StockTab({ onStockUpdate, boissons, stockQuantities, onQuantityChange, isCorrectionMode = false, userData }: StockTabProps) {
  const [stockDate, setStockDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { t, language } = useTranslation();

  const dateLocale = language === 'es' ? es : language === 'en' ? enUS : fr;

  const filteredBoissons = useMemo(() => {
    if (!searchTerm) {
      if (isCorrectionMode) {
          const reloadedNoms = Object.keys(stockQuantities);
          const currentBoissonsNoms = boissons.map(b => b.nom);
          const allNoms = [...new Set([...reloadedNoms, ...currentBoissonsNoms])];
          return allNoms.map(nom => {
              const currentBoisson = boissons.find(b => b.nom === nom);
              return currentBoisson || { nom, prix: 0, type: 'unite', trous: 0 }; 
          }).sort((a, b) => a.nom.localeCompare(b.nom));
      }
      return boissons;
    }
    return boissons.filter(b => b.nom.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, boissons, isCorrectionMode, stockQuantities]);

  const stockDetails: StockItem[] = useMemo(() => {
    const allItems = boissons.map(boisson => ({ boisson, quantity: stockQuantities[boisson.nom] || 0, value: calculateValue(stockQuantities[boisson.nom] || 0, boisson) }));
    if (isCorrectionMode) {
        Object.keys(stockQuantities).forEach(nom => {
            if (!allItems.some(item => item.boisson.nom === nom)) {
                 allItems.push({ boisson: { nom, prix: 0, type: 'unite', trous: 0 }, quantity: stockQuantities[nom], value: 0 });
            }
        });
    }
    return allItems;
  }, [stockQuantities, boissons, isCorrectionMode]);

  const totalStockValue = useMemo(() => stockDetails.reduce((acc, item) => acc + item.value, 0), [stockDetails]);

  useEffect(() => {
    onStockUpdate(totalStockValue, stockDetails.filter(d => d.quantity > 0));
  }, [totalStockValue, stockDetails, onStockUpdate]);
  
  const handleQuantityChange = (nom: string, value: string) => {
    const quantity = Number(value);
    if (!isNaN(quantity) && quantity >= 0) {
        onQuantityChange({ ...stockQuantities, [nom]: quantity });
    }
  };

  return (
    <div className="space-y-6">
        <div className="hidden print:block bg-white text-black p-10 pt-16 font-sans printable-area min-h-screen relative overflow-hidden">
            {/* Signature watermark */}
            <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center opacity-[0.08] print:opacity-[0.12]">
                <img src={SIGNATURE_URL} alt="Watermark" className="w-1/2 h-auto object-contain -rotate-12" />
            </div>

            <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6 relative z-10">
                <div>
                    <img src={LOGO_URL} alt="Logo" className="h-10 w-auto object-contain" />
                    <p className="text-sm font-medium text-gray-700 italic">{t('stock.report_title')}</p>
                </div>
                <div className="text-right">
                    <h2 className="text-xl font-black uppercase text-black">{userData?.name || 'VOTRE ÉTABLISSEMENT'}</h2>
                    <p className="text-sm font-bold text-gray-800 mt-1">{format(new Date(stockDate), "d MMMM yyyy", { locale: dateLocale })}</p>
                </div>
            </div>
            
            <div className="relative z-10">
                <table className="w-full text-sm border-collapse border-2 border-black">
                    <thead>
                        <tr className="bg-gray-800 text-white">
                            <th className="text-left py-3 px-3 font-bold uppercase border border-gray-600">{t('stock.drink')}</th>
                            <th className="text-center py-3 px-3 font-bold uppercase border border-gray-600">{t('stock.quantity')}</th>
                            <th className="text-right py-3 px-3 font-bold uppercase border border-gray-600">{t('stock.value')} (FCFA)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stockDetails.filter(item => item.quantity > 0).map((item, i) => (
                            <tr key={i} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-100'}`}>
                                <td className="py-2.5 px-3 font-bold border-x border-gray-300">{item.boisson.nom}</td>
                                <td className="text-center py-2.5 px-3 font-black border-x border-gray-300">{item.quantity}</td>
                                <td className="text-right py-2.5 px-3 border-x border-gray-300">{item.value.toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-gray-200 border-t-2 border-black font-black">
                            <td colSpan={2} className="text-right py-4 px-3 text-base">{t('stock.total_stock')}</td>
                            <td className="text-right py-4 px-3 text-base">{totalStockValue.toLocaleString()} FCFA</td>
                        </tr>
                    </tfoot>
                </table>
                <footer className="mt-12 pt-4 border-t-4 border-double border-black">
                    <p className="text-center text-[7px] text-gray-400 mt-4 font-mono uppercase">ID Session: {stockDate}</p>
                </footer>
            </div>
        </div>

        <Card className="no-print">
            <CardHeader className="pb-4">
                <CardTitle>{t('stock.title')}</CardTitle>
            </CardHeader>
            <CardContent>
                 <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-end gap-4">
                    <div className="w-full sm:max-w-xs space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-600">{t('common.date')}</Label>
                        <Input type="date" value={stockDate} onChange={(e) => setStockDate(e.target.value)} disabled={isCorrectionMode} className="h-10" />
                    </div>
                     <div className="relative w-full sm:max-w-xs">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input placeholder={t('common.search')} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9 h-10" />
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card className="no-print overflow-hidden">
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                                <TableHead className="text-xs font-semibold text-slate-600">{t('stock.drink')}</TableHead>
                                <TableHead className="text-xs font-semibold text-slate-600">{t('stock.unit_price')}</TableHead>
                                <TableHead className="w-36 text-xs font-semibold text-slate-600">{t('stock.quantity')}</TableHead>
                                <TableHead className="text-right text-xs font-semibold text-slate-600">{t('stock.value')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredBoissons.map(b => {
                                const q = stockQuantities[b.nom] || 0;
                                return (
                                    <TableRow key={b.nom} className={q > 0 ? "bg-slate-50/70" : "hover:bg-slate-50/50"}>
                                        <TableCell className="font-semibold text-slate-900">{b.nom}</TableCell>
                                        <TableCell className="font-mono text-xs text-slate-600 tabular-nums">
                                            {b.special ? (language === 'fr' ? 'Béninoise' : 'Special') : `${b.prix.toLocaleString()} F`}
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min="0"
                                                value={q === 0 ? '' : q}
                                                placeholder="0"
                                                onChange={(e) => handleQuantityChange(b.nom, e.target.value)}
                                                className="h-9 font-mono font-semibold text-center tabular-nums"
                                            />
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                                            {calculateValue(q, b).toLocaleString()} F
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                        <TableFoot>
                            <TableRow className="bg-slate-50 border-t border-slate-200">
                                <TableCell colSpan={3} className="font-bold text-sm text-slate-900">{t('common.total')}</TableCell>
                                <TableCell className="text-right font-bold font-mono text-base text-[#0A192F] tabular-nums">
                                    {totalStockValue.toLocaleString()} FCFA
                                </TableCell>
                            </TableRow>
                        </TableFoot>
                    </Table>
                </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/50 py-4">
                <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" />
                    {t('common.print')}
                </Button>
            </CardFooter>
        </Card>
    </div>
  );
}
