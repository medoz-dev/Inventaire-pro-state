
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { collection, onSnapshot, addDoc, doc, deleteDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Boisson } from '@/lib/data';
import { Trash2, PlusCircle, Save, Eye, Search, Pencil } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerClose } from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTranslation } from "@/context/TranslationContext";


export interface ArrivalItem {
  id: string; 
  date: string;
  total: number;
  details: {
    nom: string;
    quantite: number; 
    valeur: number;
    unitesParEmballage: number; 
    totalUnites: number; 
    type: string;
  }[];
}

interface ArrivalTabProps {
  onArrivalUpdate: (total: number, details: ArrivalItem[]) => void;
  boissons: Boisson[];
  initialArrivals?: ArrivalItem[] | null;
}

export default function ArrivalTab({ onArrivalUpdate, boissons, initialArrivals = null }: ArrivalTabProps) {
  const [allArrivals, setAllArrivals] = useState<ArrivalItem[]>(initialArrivals || []);
  const [selectedArrival, setSelectedArrival] = useState<ArrivalItem | null>(null);
  const [editingArrival, setEditingArrival] = useState<ArrivalItem | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  const { toast } = useToast();
  const { user, activeProfile } = useAuth();
  const { t } = useTranslation();
  const isCorrectionMode = !!initialArrivals;
  const isDesktop = useMediaQuery("(min-width: 768px)");

  useEffect(() => {
    if (isCorrectionMode) {
      setAllArrivals(initialArrivals || []);
      return;
    }

    if (!user) {
      setAllArrivals([]);
      return;
    }

    const arrivalsColRef = collection(db, 'users', user.uid, 'currentArrivals');
    const unsubscribe = onSnapshot(arrivalsColRef, (snapshot) => {
      const arrivalsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ArrivalItem));
      setAllArrivals(arrivalsData);
    }, (error) => {
      console.error("Erreur de lecture des arrivages:", error);
    });

    return () => unsubscribe();
  }, [user, isCorrectionMode, initialArrivals]);
  
  useEffect(() => {
    const total = allArrivals.reduce((acc, arrival) => acc + arrival.total, 0);
    onArrivalUpdate(total, allArrivals);
  }, [allArrivals, onArrivalUpdate]);
  
   useEffect(() => {
        if (!isDetailsOpen) {
            setSelectedArrival(null);
        }
    }, [isDetailsOpen]);

    useEffect(() => {
        if (!isFormOpen) {
            setEditingArrival(null);
        }
    }, [isFormOpen]);


  const handleAddArrival = async (newArrival: Omit<ArrivalItem, 'id'>, id?: string) => {
    if (isCorrectionMode) {
        if (id && id.startsWith('temp-')) {
            setAllArrivals(prev => prev.map(a => a.id === id ? { ...newArrival, id } : a));
        } else {
            const arrivalWithId = { ...newArrival, id: `temp-${Date.now()}` };
            setAllArrivals(prev => [...prev, arrivalWithId]);
        }
        toast({ title: t('common.success') });
        return;
    }

    if (!user) return;
    const arrivalsColRef = collection(db, 'users', user.uid, 'currentArrivals');
    
    try {
        if (id) {
            const docRef = doc(db, 'users', user.uid, 'currentArrivals', id);
            await updateDoc(docRef, newArrival);
            
            // Log de sécurité
            const logsRef = collection(db, 'users', user.uid, 'security_logs');
            await addDoc(logsRef, {
                timestamp: Timestamp.now(),
                type: 'correction',
                managerName: activeProfile?.nom || 'Propriétaire',
                message: `MODIFICATION ARRIVAGE : L'arrivage du ${new Date(newArrival.date).toLocaleDateString()} a été modifié (Nouveau total: ${newArrival.total} F).`,
                severity: 'low'
            });

            toast({ title: t('common.success'), description: "L'arrivage a été mis à jour." });
        } else {
            await addDoc(arrivalsColRef, newArrival);
            toast({ title: t('common.success'), description: "L'arrivage a été enregistré." });
        }
    } catch (error: any) {
        toast({ title: t('common.error'), description: error.message, variant: "destructive" });
    }
  };

  const handleDeleteArrival = async (id: string) => {
    if (isCorrectionMode) {
      setAllArrivals(prev => prev.filter(a => a.id !== id));
      toast({ title: "Arrivage supprimé" });
      return;
    }

    if (!user) return;
    const arrivalDocRef = doc(db, 'users', user.uid, 'currentArrivals', id);
    await deleteDoc(arrivalDocRef);
    toast({ title: t('common.success'), description: "Arrivage supprimé." });
  };
  
  const openDetails = (arrival: ArrivalItem) => {
    setSelectedArrival(arrival);
    setIsDetailsOpen(true);
  }

  const openEdit = (arrival: ArrivalItem) => {
      setEditingArrival(arrival);
      setIsFormOpen(true);
  }

  const totalArrivalValue = useMemo(() => {
    return allArrivals.reduce((acc, arrival) => acc + arrival.total, 0);
  }, [allArrivals]);

  return (
    <>
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <CardTitle>{t('arrival.title')}</CardTitle>
              <CardDescription>{t('arrival.desc')}</CardDescription>
            </div>
            <NewArrivalDialog 
                boissons={boissons} 
                onAddArrival={handleAddArrival} 
                isDesktop={isDesktop} 
                isOpen={isFormOpen}
                setIsOpen={setIsFormOpen}
                editingArrival={editingArrival}
            />
          </CardHeader>
          <CardContent className="pt-6">
            {allArrivals.length === 0 ? (
              <div className="text-center py-10 rounded-lg border border-dashed border-slate-200 bg-slate-50/70">
                <p className="text-sm font-medium text-slate-600">Aucun arrivage enregistré pour le moment.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {allArrivals.map(arrival => (
                  <div key={arrival.id} className="p-4 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900 text-sm">Arrivage du {new Date(arrival.date).toLocaleDateString()}</span>
                          <span>·</span>
                          <span className="text-emerald-700 font-medium">Réceptionné</span>
                        </div>
                        <p className="text-base font-bold font-mono text-[#0A192F] tabular-nums">{arrival.total.toLocaleString()} FCFA</p>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <Button variant="outline" size="sm" onClick={() => openEdit(arrival)} className="h-8 text-xs">
                        <Pencil className="h-3.5 w-3.5" /> {t('common.correct')}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openDetails(arrival)} className="h-8 text-xs">
                        <Eye className="h-3.5 w-3.5" /> {t('arrival.details_btn')}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteArrival(arrival.id)} className="h-8 w-8 text-slate-400 hover:text-red-700 hover:bg-red-50" title="Supprimer">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-end items-center gap-4 border-t border-slate-200 bg-slate-50/60 py-4 mt-4">
            <span className="text-xs font-semibold text-slate-500">{t('arrival.total_arrivals')} :</span>
            <span className="text-xl font-bold font-mono text-[#0A192F] tabular-nums">{totalArrivalValue.toLocaleString()} FCFA</span>
          </CardFooter>
        </Card>
      </div>
      <ArrivalDetailsDialog
        isOpen={isDetailsOpen}
        setIsOpen={setIsDetailsOpen}
        arrival={selectedArrival}
        isDesktop={isDesktop}
      />
    </>
  );
}


function calculateArrivalValue(quantity: number, boisson: Boisson, caseSize?: number): number {
    const selectedCaseSize = Array.isArray(boisson.trous) 
        ? (caseSize ?? boisson.trous[0]) 
        : (boisson.trous as number);

    if (boisson.type === 'unite') {
        return quantity * boisson.prix;
    }

    const totalUnits = quantity * selectedCaseSize;
    if (totalUnits === 0) return 0;

    if (boisson.special) {
        const rawValue = (totalUnits / 3) * 1000;
        return Math.ceil(rawValue / 50) * 50;
    }
    
    return totalUnits * boisson.prix;
}


interface NewArrivalDialogProps {
    boissons: Boisson[];
    onAddArrival: (newArrival: Omit<ArrivalItem, 'id'>, id?: string) => Promise<void>;
    isDesktop: boolean;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    editingArrival?: ArrivalItem | null;
}

function NewArrivalDialog({ boissons, onAddArrival, isDesktop, isOpen, setIsOpen, editingArrival }: NewArrivalDialogProps) {
    const { t } = useTranslation();
    const title = editingArrival ? "Modifier l'Arrivage" : t('arrival.add_title');
    const description = editingArrival ? "Appliquez vos corrections ci-dessous." : t('arrival.add_desc');

    if (isDesktop) {
        return (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                {!editingArrival && (
                    <DialogTrigger asChild>
                        <Button><PlusCircle className="h-4 w-4" /> {t('arrival.new_btn')}</Button>
                    </DialogTrigger>
                )}
                <DialogContent className="max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <NewArrivalForm boissons={boissons} onAddArrival={onAddArrival} setIsOpen={setIsOpen} editingArrival={editingArrival} />
                </DialogContent>
            </Dialog>
        );
    }
    
    return (
         <Drawer open={isOpen} onOpenChange={setIsOpen}>
            {!editingArrival && (
                <DrawerTrigger asChild>
                    <Button><PlusCircle className="h-4 w-4" /> {t('arrival.new_btn')}</Button>
                </DrawerTrigger>
            )}
            <DrawerContent>
                 <DrawerHeader className="text-left">
                    <DrawerTitle className="text-2xl font-black uppercase">{title}</DrawerTitle>
                    <DrawerDescription>{description}</DrawerDescription>
                </DrawerHeader>
                 <div className="px-4">
                    <NewArrivalForm boissons={boissons} onAddArrival={onAddArrival} setIsOpen={setIsOpen} editingArrival={editingArrival} />
                </div>
                 <DrawerFooter className="pt-2">
                    <DrawerClose asChild>
                        <Button variant="outline">{t('common.close')}</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}

interface NewArrivalFormProps {
    boissons: Boisson[];
    onAddArrival: (newArrival: Omit<ArrivalItem, 'id'>, id?: string) => Promise<void>;
    setIsOpen: (open: boolean) => void;
    editingArrival?: ArrivalItem | null;
}

function NewArrivalForm({ boissons, onAddArrival, setIsOpen, editingArrival }: NewArrivalFormProps) {
    const [arrivalDate, setArrivalDate] = useState(editingArrival?.date || new Date().toISOString().split('T')[0]);
    const [arrivalQuantities, setArrivalQuantities] = useState<Record<string, { quantity: number; caseSize?: number }>>({});
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();
    const { t } = useTranslation();
    const [entryOrder, setEntryOrder] = useState<string[]>([]);
    
    const boissonsMap = useMemo(() => new Map(boissons.map(b => [b.nom, b])), [boissons]);

    // Initialisation si on est en mode édition
    useEffect(() => {
        if (editingArrival) {
            const initialQuantities: Record<string, { quantity: number; caseSize?: number }> = {};
            const initialOrder: string[] = [];

            editingArrival.details.forEach(item => {
                initialQuantities[item.nom] = { 
                    quantity: item.quantite, 
                    caseSize: item.unitesParEmballage 
                };
                initialOrder.push(item.nom);
            });

            setArrivalQuantities(initialQuantities);
            setEntryOrder(initialOrder);
            setArrivalDate(editingArrival.date);
        }
    }, [editingArrival]);

    const filteredBoissons = useMemo(() => {
        if (!searchTerm) {
          return boissons;
        }
        return boissons.filter(b =>
          b.nom.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, boissons]);

    const arrivalDetails = useMemo(() => {
        return entryOrder.map(nom => {
            const boisson = boissonsMap.get(nom);
            if (!boisson) return null;

            const { quantity = 0, caseSize } = arrivalQuantities[nom] || {};
            if(quantity === 0) return null;

            const value = calculateArrivalValue(quantity, boisson, caseSize);
            return { boisson, quantity, caseSize, value };
        }).filter((item): item is NonNullable<typeof item> => item !== null);
    }, [arrivalQuantities, entryOrder, boissonsMap]);

    const totalArrivalValue = useMemo(() => {
        return arrivalDetails.reduce((acc, item) => acc + item.value, 0);
    }, [arrivalDetails]);

    const handleQuantityChange = (nom: string, value: string) => {
        const quantity = Number(value);
        if (!isNaN(quantity) && quantity >= 0) {
            setArrivalQuantities(prev => ({ ...prev, [nom]: { ...prev[nom], quantity } }));
            
            if (quantity > 0 && !entryOrder.includes(nom)) {
                setEntryOrder(prev => [...prev, nom]);
            } else if (quantity === 0 && entryOrder.includes(nom)) {
                setEntryOrder(prev => prev.filter(n => n !== nom));
            }
        }
    };

    const handleCaseSizeChange = (nom: string, value: string) => {
        const caseSize = Number(value);
        setArrivalQuantities(prev => ({ ...prev, [nom]: { ...prev[nom], caseSize } }));
    };

    const handleSubmit = async () => {
        const finalArrivalDetails = entryOrder.map(nom => {
             const boisson = boissonsMap.get(nom);
             if (!boisson) return null;
             const { quantity = 0, caseSize } = arrivalQuantities[nom] || {};
             if (quantity === 0) return null;

             const selectedCaseSize = Array.isArray(boisson.trous) 
                ? (caseSize ?? boisson.trous[0]) 
                : boisson.trous;

             return {
                nom,
                quantite: quantity,
                valeur: calculateArrivalValue(quantity, boisson, caseSize),
                unitesParEmballage: selectedCaseSize,
                totalUnites: quantity * selectedCaseSize,
                type: boisson.type
             };
        }).filter((item): item is NonNullable<typeof item> => item !== null);

        if (finalArrivalDetails.length === 0) {
            toast({ title: t('common.error'), description: "Veuillez ajouter au moins une boisson.", variant: "destructive" });
            return;
        }

        const total = finalArrivalDetails.reduce((acc, item) => acc + item.valeur, 0);

        await onAddArrival({
            date: arrivalDate,
            total: total,
            details: finalArrivalDetails
        }, editingArrival?.id);

        setIsOpen(false);
        if (!editingArrival) {
            setArrivalQuantities({});
            setSearchTerm('');
            setEntryOrder([]);
        }
    };
    
    return (
        <>
            <div className="grid gap-4 py-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                        <div className="w-full md:max-w-sm">
                            <Label htmlFor="arrivalDate" className="font-semibold text-xs uppercase tracking-wider text-slate-500 mb-1.5 block">{t('common.date')}</Label>
                            <Input type="date" id="arrivalDate" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} className="h-10 font-mono font-medium border-slate-200 bg-slate-50" />
                        </div>
                        <div className="relative w-full md:max-w-xs">
                           <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                           <Input
                               type="text"
                               placeholder={t('common.search')}
                               value={searchTerm}
                               onChange={(e) => setSearchTerm(e.target.value)}
                               className="pl-10 h-10 border-slate-200 bg-slate-50"
                           />
                       </div>
                    </div>
                    <div className="max-h-[50vh] overflow-y-auto pr-2 scrollbar-visible border border-slate-200 rounded-xl">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow className="border-b border-slate-200">
                                    <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('stock.drink')}</TableHead>
                                    <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('arrival.packaging')}</TableHead>
                                    <TableHead className="min-w-[12rem] font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('arrival.qty_arrived')}</TableHead>
                                    <TableHead className="text-right font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('stock.value')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredBoissons.map(boisson => {
                                    const { quantity = 0, caseSize } = arrivalQuantities[boisson.nom] || {};
                                    const value = calculateArrivalValue(quantity, boisson, caseSize);

                                    return (
                                        <TableRow key={boisson.nom} className={quantity > 0 ? "bg-[#0A192F]/[0.03]" : ""}>
                                            <TableCell className="font-semibold text-slate-900 whitespace-nowrap">{boisson.nom}</TableCell>
                                            <TableCell className="whitespace-nowrap text-xs text-slate-500">
                                                {Array.isArray(boisson.trous) ? `${boisson.trous.join('/')} trous` : boisson.type === 'unite' ? 'Unité' : `${boisson.trous} trous`}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-2 items-center">
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="0.5"
                                                        value={quantity === 0 ? '' : quantity}
                                                        onChange={(e) => handleQuantityChange(boisson.nom, e.target.value)}
                                                        placeholder='0'
                                                        className="text-center w-20 font-mono font-bold text-sm h-9 border-slate-200 tabular-nums"
                                                    />
                                                    <span className="text-[11px] font-medium uppercase text-slate-500">{boisson.type}</span>
                                                    {Array.isArray(boisson.trous) && (
                                                        <Select value={String(caseSize ?? boisson.trous[0])} onValueChange={(val) => handleCaseSizeChange(boisson.nom, val)}>
                                                            <SelectTrigger className="w-28 text-xs h-9 font-medium border-slate-200">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {boisson.trous.map(size => <SelectItem key={size} value={String(size)} className="text-xs font-medium">{size} trous</SelectItem>)}
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right whitespace-nowrap font-mono font-semibold text-xs tabular-nums text-slate-900">{boisson.prix > 0 || boisson.special ? `${value.toLocaleString()}` : 'N/A'}</TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row justify-between items-center border-t border-slate-200 pt-5 mt-3 gap-4">
                    <div className="flex flex-col items-center sm:items-start">
                        <span className="text-[11px] uppercase font-semibold text-slate-500 tracking-wider">Valeur totale de cet arrivage</span>
                        <div className="font-bold font-headline text-2xl text-[#0A192F] tracking-tight tabular-nums">{totalArrivalValue.toLocaleString()} FCFA</div>
                    </div>
                    <Button onClick={handleSubmit} className="w-full sm:w-auto h-11 px-8 text-sm font-semibold bg-[#0A192F] hover:bg-[#112240]">
                        <Save className="mr-2 h-4 w-4" />
                        {editingArrival ? 'Appliquer les Corrections' : t('common.save')}
                    </Button>
                </div>
        </>
    )
}

interface ArrivalDetailsDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  arrival: ArrivalItem | null;
  isDesktop: boolean;
}

function ArrivalDetailsDialog({ isOpen, setIsOpen, arrival, isDesktop }: ArrivalDetailsDialogProps) {
  const { t } = useTranslation();
  if (!arrival) return null;

  const title = t('arrival.details_title');
  const description = t('arrival.details_desc');

  if (isDesktop) {
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent className="max-w-2xl border-slate-200 bg-white">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold font-headline text-[#0A192F]">{title} - {new Date(arrival.date).toLocaleDateString()}</DialogTitle>
              <DialogDescription className="text-xs">{description}</DialogDescription>
            </DialogHeader>
            <ArrivalDetailsContent arrival={arrival} />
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
                <DrawerTitle className="text-lg font-bold font-headline text-[#0A192F]">{title}</DrawerTitle>
                <DrawerDescription className="text-xs">{description}</DrawerDescription>
            </DrawerHeader>
            <div className="px-4">
                <ArrivalDetailsContent arrival={arrival} />
            </div>
            <DrawerFooter className="pt-2">
                <DrawerClose asChild>
                    <Button variant="outline">{t('common.close')}</Button>
                </DrawerClose>
            </DrawerFooter>
        </DrawerContent>
    </Drawer>
  );
}

function ArrivalDetailsContent({ arrival }: { arrival: ArrivalItem }) {
    const { t } = useTranslation();
    const getPackagingLabel = (type: string, quantity: number) => {
        const isPlural = quantity > 1;
        switch (type) {
            case 'casier': return isPlural ? 'casiers' : 'casier';
            case 'carton': return isPlural ? 'cartons' : 'carton';
            case 'sachet': return isPlural ? 'sachets' : 'sachet';
            default: return isPlural ? 'unités' : 'unité';
        }
    };

    return (
        <>
         <div className="max-h-[60vh] overflow-y-auto pr-2 scrollbar-visible border border-slate-200 rounded-xl">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="border-b border-slate-200">
                <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('stock.drink')}</TableHead>
                <TableHead className="text-center font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('arrival.qty_arrived')}</TableHead>
                <TableHead className="text-right font-semibold uppercase text-[11px] tracking-wider text-slate-500">{t('stock.value')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {arrival.details.map((item, index) => (
                <TableRow key={index}>
                  <TableCell className="font-semibold text-slate-900 whitespace-nowrap">{item.nom}</TableCell>
                  <TableCell className="text-center tabular-nums">
                    <span className="font-semibold">{item.quantite}</span> <span className="text-[11px] text-slate-500 uppercase">{getPackagingLabel(item.type, item.quantite)}</span>
                    <span className="text-[10px] block text-slate-400">({item.unitesParEmballage} trous)</span>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap font-mono font-semibold text-xs tabular-nums text-slate-900">{item.valeur.toLocaleString()} FCFA</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex justify-between items-center border-t border-slate-200 pt-5 mt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Valeur totale de cet arrivage</span>
            <div className="font-bold font-headline text-xl text-[#0A192F] tabular-nums">{arrival.total.toLocaleString()} FCFA</div>
        </div>
        </>
    )
}
