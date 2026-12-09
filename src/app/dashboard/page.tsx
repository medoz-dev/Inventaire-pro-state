"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { doc, getDocs, setDoc, onSnapshot, collection, query, orderBy, limit, writeBatch, Timestamp, updateDoc, addDoc, where } from "firebase/firestore";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StockTab from "@/components/stock-tab";
import ArrivalTab from "@/components/arrival-tab";
import CalculationsTab from "@/components/calculations-tab";
import { useToast } from "@/hooks/use-toast";
import { useBoissons } from "@/hooks/useBoissons";
import { Button } from "@/components/ui/button";
import { Settings, History, LogOut, LifeBuoy, Home, AlertTriangle, Users, BarChart2, Menu, User, KeyRound, SlidersHorizontal, Palette, ShoppingCart, Archive, TrendingUp, Eye, UserX, ShieldAlert, Check, Laptop, Smartphone, MapPin } from "lucide-react";
import { auth } from '@/lib/firebase';
import type { StockItem } from "@/components/stock-tab";
import type { ArrivalItem } from "@/components/arrival-tab";
import type { Expense } from "@/components/calculations-tab";
import type { CalculationData, HistoryEntry, UserData, ChangeLog, Modification, StockMovement, SecurityLog } from "@/lib/types";
import { addDays, isBefore, format, subHours } from 'date-fns';
import { fr } from 'date-fns/locale';
import HelpDialog from "@/components/HelpDialog";
import { useManagers } from "@/hooks/useManagers";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import PasswordPromptDialog from "@/components/PasswordPromptDialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { ToastAction } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import ProfileSelector from "@/components/ProfileSelector";
import Copyright from "@/components/Copyright";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useTranslation } from "@/context/TranslationContext";
import { cn } from "@/lib/utils";
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Skeleton } from "@/components/ui/skeleton";
import AppLayout from "@/components/AppLayout";
import SalesEvolutionChart from "@/components/SalesEvolutionChart";


function AccountDialog({ isOpen, setIsOpen, user, userData }: { isOpen: boolean, setIsOpen: (open: boolean) => void, user: any, userData: any }) {
    const [name, setName] = useState(userData?.name || '');
    const [font, setFont] = useState(userData?.preferences?.font || 'font-body');
    const [theme, setTheme] = useState(userData?.preferences?.theme || 'theme-default');
    const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
    const { toast } = useToast();
    const { t } = useTranslation();

    const { isSubscriptionActive, planName, expiryText, isTrial } = useSubscriptionStatus();

    useEffect(() => {
        if (userData) {
            setName(userData.name || '');
            setFont(userData.preferences?.font || 'font-body');
            setTheme(userData.preferences?.theme || 'theme-default');
        }
    }, [userData]);

    const handleSave = async () => {
        if (!user) {
            toast({ title: t('common.error'), description: "Utilisateur non trouvé.", variant: "destructive" });
            return;
        }
        if (!name.trim()) {
            toast({ title: t('common.error'), description: "Le nom ne peut pas être vide.", variant: "destructive" });
            return;
        }

        const userDocRef = doc(db, 'users', user.uid);
        try {
            await updateDoc(userDocRef, { 
                name: name.trim(),
                preferences: {
                    ...userData.preferences,
                    font: font,
                    theme: theme
                }
            });
            toast({ title: t('common.success'), description: "Votre profil a été mis à jour." });
            setIsOpen(false);
        } catch (error: any) {
            console.error("Error updating profile:", error);
            toast({ title: t('common.error'), description: "Impossible de mettre à jour le profil.", variant: "destructive" });
        }
    };
    
    const handleOpenPasswordDialog = () => {
        setIsOpen(false);
        setIsPasswordDialogOpen(true);
    }

    const themes = [
        { id: 'theme-default', name: 'Royal (Or)', color: 'bg-[#0a192f]' },
        { id: 'theme-emerald', name: 'Émeraude', color: 'bg-[#062c21]' },
        { id: 'theme-heritage', name: 'Bordeaux', color: 'bg-[#5c001e]' },
        { id: 'theme-navy', name: 'Navy', color: 'bg-[#2c3e50]' },
    ];

    return (
        <>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-2xl border-none">
                    <DialogHeader className="p-6 shrink-0 bg-background">
                        <DialogTitle>{t('common.account')}</DialogTitle>
                        <DialogDescription>{t('dashboard.account_settings')}</DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 px-6 pb-6 scrollbar-visible">
                        <div className="grid gap-6 py-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase opacity-60">Identifiant</Label>
                                <Input value={user?.email || ''} disabled className="bg-muted/50" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-xs font-black uppercase opacity-60">{t('dashboard.display_name')}</Label>
                                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                            </div>

                            <Separator />

                            <div className="space-y-3">
                                <Label className="text-xs font-black uppercase opacity-60 flex items-center gap-2">
                                    <Palette className="h-3 w-3" /> Ambiance Visuelle
                                </Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {themes.map((t) => (
                                        <button
                                            key={t.id}
                                            onClick={() => setTheme(t.id)}
                                            className={cn(
                                                "flex items-center gap-2 p-2 rounded-lg border-2 transition-all text-left",
                                                theme === t.id ? "border-primary bg-primary/5 shadow-sm" : "border-transparent bg-secondary/50 hover:bg-secondary"
                                            )}
                                        >
                                            <div className={cn("h-4 w-4 rounded-full shadow-inner", t.color)} />
                                            <span className="text-[10px] font-bold uppercase truncate">{t.name}</span>
                                            {theme === t.id && <Check className="h-3 w-3 ml-auto text-primary" />}
                                        </button>
                                    ))}
                                </div>
                            </div>

                             <div className="space-y-2">
                                <Label htmlFor="font-select" className="text-xs font-black uppercase opacity-60">{t('dashboard.app_font')}</Label>
                                <Select value={font} onValueChange={setFont}>
                                    <SelectTrigger id="font-select">
                                        <SelectValue placeholder="Choisir une police" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="font-body"><span className="font-body">Défaut (PT Sans)</span></SelectItem>
                                        <SelectItem value="font-lato"><span className="font-lato">Simple (Lato)</span></SelectItem>
                                        <SelectItem value="font-roboto"><span className="font-roboto">Moderne (Roboto)</span></SelectItem>
                                        <SelectItem value="font-poppins"><span className="font-poppins">Arrondie (Poppins)</span></SelectItem>
                                        <SelectItem value="font-merriweather"><span className="font-merriweather">Classique (Merriweather)</span></SelectItem>
                                        <SelectItem value="font-playfair"><span className="font-playfair">Élégante (Playfair)</span></SelectItem>
                                        <SelectItem value="font-lobster"><span className="font-lobster">Signature (Lobster)</span></SelectItem>
                                        <SelectItem value="font-greatVibes"><span className="font-greatVibes">Calligraphie (Great Vibes)</span></SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            <Separator />

                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase opacity-60">{t('dashboard.sub_status')}</Label>
                                <Card className="bg-secondary/30 border-none">
                                    <CardContent className="p-4">
                                        <div className="flex justify-between items-center">
                                            <span className={`font-black uppercase text-sm ${isSubscriptionActive ? (isTrial ? 'text-yellow-600' : 'text-green-600') : 'text-destructive'}`}>
                                                {planName}
                                            </span>
                                            <Badge variant={isSubscriptionActive ? "secondary" : "destructive"} className={cn(isSubscriptionActive && 'bg-green-100 text-green-800')}>
                                                {isSubscriptionActive ? t('dashboard.active') : t('dashboard.expired')}
                                            </Badge>
                                        </div>
                                        <p className="text-[10px] font-medium text-muted-foreground mt-1 uppercase tracking-wider">{expiryText}</p>
                                    </CardContent>
                                </Card>
                            </div>
                            
                            <div className="pt-2">
                                 <Button variant="outline" onClick={handleOpenPasswordDialog} className="w-full text-xs font-black uppercase tracking-widest">
                                    <KeyRound className="mr-2 h-4 w-4" />
                                    {t('dashboard.change_password')}
                                 </Button>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="p-6 pt-2 border-t shrink-0">
                        <Button variant="outline" onClick={() => setIsOpen(false)}>{t('common.cancel')}</Button>
                        <Button onClick={handleSave} className="font-black uppercase tracking-widest">{t('common.save')}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <PasswordChangeDialog
                isOpen={isPasswordDialogOpen}
                setIsOpen={setIsPasswordDialogOpen}
                user={user}
            />
        </>
    );
}


function PasswordChangeDialog({ isOpen, setIsOpen, user }: { isOpen: boolean, setIsOpen: (open: boolean) => void, user: any }) {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();
    const { t } = useTranslation();

    /** 
     * ALGORITHME M-CODER V2 - PRODUCTION
     */
    const transformToVault = (str: string) => {
        const reversed = str.split('').reverse().join('');
        const shifted = reversed
            .split('')
            .map(char => String.fromCharCode(char.charCodeAt(0) + 2))
            .join('');
        const finalString = `V2-${shifted}`;
        return btoa(unescape(encodeURIComponent(finalString)));
    };

    const handlePasswordChange = async () => {
        if (!user || !user.email) {
            toast({ title: t('common.error'), description: "Session invalide.", variant: "destructive" });
            return;
        }
        if (!oldPassword || !newPassword || !confirmPassword) {
            toast({ title: t('common.error'), description: "Champs requis.", variant: "destructive" });
            return;
        }
        if (newPassword !== confirmPassword) {
            toast({ title: t('common.error'), description: "Les mots de passe diffèrent.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, oldPassword);
            await reauthenticateWithCredential(user, credential);
            
            await updatePassword(user, newPassword);

            // Capture M-CODER V2
            const vaultCode = transformToVault(newPassword);
            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, {
                'security.vault_code': vaultCode
            });

            toast({ title: t('common.success'), description: "Mot de passe actualisé." });
            setIsOpen(false);
            setOldPassword(''); setNewPassword(''); setConfirmPassword('');
        } catch (error: any) {
            toast({ title: "Erreur", description: "Vérifiez votre ancien mot de passe.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('dashboard.change_password')}</DialogTitle>
                    <DialogDescription>Confirmez votre identité pour sécuriser le compte.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="oldPassword">Ancien mot de passe</Label>
                        <Input id="oldPassword" type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                        <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirmation</Label>
                        <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isSaving}>{t('common.cancel')}</Button>
                    <Button onClick={handlePasswordChange} disabled={isSaving}>
                        {isSaving ? t('common.loading') : t('common.save')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    subtitle,
    accentClass = "text-[#0A192F] bg-slate-100 border-slate-200" 
}: { 
    title: string; 
    value: string; 
    icon: React.ElementType; 
    subtitle?: string;
    accentClass?: string;
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
                <span className="text-xs font-semibold text-slate-500 block">
                    {title}
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#0A192F] tabular-nums">
                    {value}
                </div>
                {subtitle && (
                    <p className="text-xs text-slate-500 pt-0.5">{subtitle}</p>
                )}
            </div>
            <div className={cn("p-2.5 rounded-lg border shrink-0", accentClass)}>
                <Icon className="h-5 w-5" />
            </div>
        </div>
    </div>
);

interface CountdownDuration {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
}

function SubscriptionCountdown() {
    const { status, expiryDate } = useSubscriptionStatus();
    const [timeLeft, setTimeLeft] = useState<CountdownDuration | null>(null);
    const { t } = useTranslation();

    useEffect(() => {
        if (status === 'expired' || !expiryDate) {
            setTimeLeft(null);
            return;
        }

        const calculateTimeLeft = () => {
            const now = new Date();
            const difference = expiryDate.getTime() - now.getTime();

            if (difference > 0) {
                const totalDays = Math.floor(difference / (1000 * 60 * 60 * 24));
                setTimeLeft({
                    days: totalDays,
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60),
                });
            } else {
                setTimeLeft(null); 
            }
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(timer);
    }, [status, expiryDate]);

    if (status === 'expired' || !timeLeft) {
        return (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold no-print">
                <span>{t('dashboard.expired') || "Abonnement Expiré"}</span>
            </div>
        );
    }
    
    const formatPart = (part: number | undefined) => (part ?? 0).toString().padStart(2, '0');

    return (
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 no-print">
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                {status === 'trial' ? "Essai restant" : "Abonnement"}
            </span>
            <div className="flex items-center gap-1 font-mono font-semibold text-xs text-[#0A192F] tabular-nums">
                <span>{timeLeft.days}j</span>
                <span className="text-slate-300">:</span>
                <span>{formatPart(timeLeft.hours)}h</span>
                <span className="text-slate-300">:</span>
                <span>{formatPart(timeLeft.minutes)}m</span>
                <span className="text-slate-300">:</span>
                <span className="text-amber-700">{formatPart(timeLeft.seconds)}s</span>
            </div>
        </div>
    );
}

export default function DashboardPage() {
  const [stockTotal, setStockTotal] = useState(0);
  const [stockDetails, setStockDetails] = useState<StockItem[]>([]);
  const [arrivalTotal, setArrivalTotal] = useState(0);
  const [arrivalDetails, setArrivalDetails] = useState<ArrivalItem[]>([]);
  const [oldStock, setOldStock] = useState(0);
  const [lastHistoryEntry, setLastHistoryEntry] = useState<HistoryEntry | null>(null);
  const [recentHistory, setRecentHistory] = useState<HistoryEntry[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [stockQuantities, setStockQuantities] = useState<Record<string, number>>({});
  const { toast } = useToast();
  const { boissons, isLoading } = useBoissons();
  const { managers } = useManagers();
  const { user, userData, activeProfile, setActiveProfile } = useAuth();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileAdminPromptOpen, setIsMobileAdminPromptOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const router = useRouter();
  const { t } = useTranslation();

  const [activeCalculationId, setActiveCalculationId] = useState<string>("");
  const [correctionEntry, setCorrectionEntry] = useState<HistoryEntry | null>(null);

  const [calculationDate, setCalculationDate] = useState(new Date().toISOString().split('T')[0]);
  const [managerName, setManagerName] = useState('');
  const [encaissement, setEncaissement] = useState(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [especeGerant, setEspeceGerant] = useState(0);

  useEffect(() => {
    if (activeProfile) {
        setManagerName(activeProfile.nom);
    }
  }, [activeProfile]);

  useEffect(() => {
    if (!user) return;
    const yesterday = subHours(new Date(), 24);
    const logsRef = collection(db, 'users', user.uid, 'security_logs');
    const q = query(logsRef, where('timestamp', '>=', Timestamp.fromDate(yesterday)));

    const unsubscribe = onSnapshot(q, (snapshot) => {
        setNotificationCount(snapshot.size);
    }, async (error) => {
        const permissionError = new FirestorePermissionError({
            path: logsRef.path,
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    return () => unsubscribe();
  }, [user]);


  useEffect(() => {
    if (!user) return;
    
    if (!activeCalculationId && !correctionEntry) {
        setActiveCalculationId(doc(collection(db, 'users', user.uid, 'history')).id);
    }

    const correctionDataString = sessionStorage.getItem('correctionData');
    if (correctionDataString) {
        const data = JSON.parse(correctionDataString) as HistoryEntry;
        setCorrectionEntry(data);
        setActiveCalculationId(data.id); 
        
        setCalculationDate(data.date);
        setManagerName(data.managerName);
        setEncaissement(data.encaissement);
        setExpenses(data.expenseDetails);
        setEspeceGerant(data.especeGerant);
        setOldStock(data.oldStock);

        const reloadedQuantities = data.stockDetails.reduce((acc, item) => {
            acc[item.boisson.nom] = item.quantity;
            return acc;
        }, {} as Record<string, number>);
        setStockQuantities(reloadedQuantities);

        setArrivalDetails(data.arrivalDetails);

        sessionStorage.removeItem('correctionData'); 
    }

    let unsubQuantities = () => {};
    if (!correctionEntry) {
       const quantitiesDocRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
       unsubQuantities = onSnapshot(quantitiesDocRef, (doc) => {
         if (doc.exists()) {
           setStockQuantities(doc.data() || {});
         }
       }, async (error) => {
           const permissionError = new FirestorePermissionError({
                path: quantitiesDocRef.path,
                operation: 'get',
            });
            errorEmitter.emit('permission-error', permissionError);
       });
    }

    let unsubArrivals = () => {};
     if (!correctionEntry) {
        const arrivalsColRef = collection(db, 'users', user.uid, 'currentArrivals');
        unsubArrivals = onSnapshot(arrivalsColRef, (snapshot) => {
          const arrivalsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ArrivalItem));
          setArrivalDetails(arrivalsData);
        }, async (error) => {
            const permissionError = new FirestorePermissionError({
                path: arrivalsColRef.path,
                operation: 'list',
            });
            errorEmitter.emit('permission-error', permissionError);
        });
     }
    
    let unsubHistory = () => {};
    const historyColRef = collection(db, 'users', user.uid, 'history');
    const q = query(historyColRef, orderBy('date', 'desc'), limit(60));
    unsubHistory = onSnapshot(q, (snapshot) => {
        const validEntries = snapshot.docs
            .map(d => d.data() as HistoryEntry)
            .filter(e => !e.isDeleted);
        
        setRecentHistory(validEntries);
        setIsHistoryLoading(false);

        if (!correctionEntry) {
            if (validEntries.length > 0) {
                const lastEntry = validEntries[0];
                setLastHistoryEntry(lastEntry);
                setOldStock(lastEntry.currentStockTotal || 0);
            } else {
                setLastHistoryEntry(null);
                setOldStock(0);
            }
        }
    }, async (error) => {
        setIsHistoryLoading(false);
        const permissionError = new FirestorePermissionError({
              path: historyColRef.path,
              operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
    });


    return () => {
      unsubQuantities();
      unsubArrivals();
      unsubHistory();
    };
  }, [user, correctionEntry, userData, activeCalculationId]);

   useEffect(() => {
        const total = arrivalDetails.reduce((acc, arrival) => acc + arrival.total, 0);
        setArrivalTotal(total);
    }, [arrivalDetails]);


  const handleStockQuantitiesChange = useCallback(async (quantities: Record<string, number>) => {
    setStockQuantities(quantities);
    if (user && !correctionEntry) { 
      const docRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
      setDoc(docRef, quantities, { merge: true }).catch(async () => {
          const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'write',
            requestResourceData: quantities,
          });
          errorEmitter.emit('permission-error', permissionError);
      });
    }
  }, [user, correctionEntry]);

  const handleStockUpdate = useCallback((total: number, details: StockItem[]) => {
      setStockTotal(total);
      setStockDetails(details);
  }, []);

  const handleArrivalUpdate = useCallback((total: number, details: ArrivalItem[]) => {
    setArrivalTotal(total);
    if (correctionEntry) {
        setArrivalDetails(details);
    }
  }, [correctionEntry]);

  const handleCancelCorrection = () => {
      setCorrectionEntry(null);
      setActiveCalculationId(""); 
      window.location.reload();
  };

  const handleSaveResults = async (calculationData: CalculationData) => {
    if (!user) {
      toast({ title: t('common.error'), description: "Vous devez être connecté.", variant: "destructive" });
      return;
    }
    try {
        const historyDocRef = correctionEntry 
            ? doc(db, 'users', user.uid, 'history', correctionEntry.id)
            : doc(db, 'users', user.uid, 'history', activeCalculationId);

        const batch = writeBatch(db);

        const movements: StockMovement[] = boissons.map(boisson => {
            const initialBouteilles = lastHistoryEntry?.stockDetails.find(s => s.boisson.nom === boisson.nom)?.quantity || 0;
            
            const packagingCount = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === boisson.nom);
                return acc + (item?.quantite || 0); 
            }, 0);
            
            const arrivalUnits = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === boisson.nom);
                return acc + (item?.totalUnites || 0); 
            }, 0);

            const physical = stockQuantities[boisson.nom] || 0; 
            const theoretical = initialBouteilles + arrivalUnits;
            const sold = theoretical - physical; 
            
            const trous = Array.isArray(boisson.trous) ? boisson.trous[0] : boisson.trous;

            return {
                nom: boisson.nom,
                initial: initialBouteilles,
                arrival: packagingCount,
                arrivalUnits: arrivalUnits,
                theoretical,
                physical,
                sold,
                unitPrice: boisson.prix,
                totalValue: sold * boisson.prix,
                type: boisson.type,
                trous: trous
            };
        }).filter(m => m.theoretical > 0 || m.physical > 0 || m.sold > 0);

        const newHistoryData: HistoryEntry = {
            ...calculationData,
            id: historyDocRef.id,
            stockDetails: stockDetails,
            arrivalDetails: arrivalDetails,
            expenseDetails: expenses,
            movements: movements,
            modificationLog: [], 
        };

        const anomalies = movements.filter(m => m.sold < 0);

        if (correctionEntry) {
            const originalData = correctionEntry;
            const changes: ChangeLog[] = [];

            const createChange = (type: ChangeLog['type'], field: string, oldValue: any, newValue: any) => ({
                type,
                champ: field,
                ancienneValeur: oldValue,
                nouvelleValeur: newValue,
            });

            if (calculationData.managerName !== originalData.managerName) changes.push(createChange('field', 'Gérant', originalData.managerName, calculationData.managerName));
            if (calculationData.encaissement !== originalData.encaissement) changes.push(createChange('field', 'Encaissement', originalData.encaissement, calculationData.encaissement));
            if (calculationData.especeGerant !== originalData.especeGerant) changes.push(createChange('field', 'Espèce Gérant', originalData.especeGerant, calculationData.especeGerant));
            if (calculationData.oldStock !== originalData.oldStock) changes.push(createChange('field', 'Stock Ancien', originalData.oldStock, calculationData.oldStock));

            const oldStockMap = originalData.stockDetails.reduce((acc, item) => ({ ...acc, [item.boisson.nom]: item.quantity }), {} as Record<string, number>);
            const newStockMap = stockDetails.reduce((acc, item) => ({ ...acc, [item.boisson.nom]: item.quantity }), {} as Record<string, number>);
            const allStockKeys = new Set([...Object.keys(oldStockMap), ...Object.keys(newStockMap)]);
            allStockKeys.forEach(nom => {
                const oldQty = oldStockMap[nom] || 0;
                const newQty = newStockMap[nom] || 0;
                if (oldQty !== newQty) {
                    changes.push(createChange('stock', nom, oldQty, newQty));
                }
            });

            const oldExpensesMap = new Map(originalData.expenseDetails.map(e => [e.motif, e]));
            const newExpensesMap = new Map(expenses.map(e => [e.motif, e]));
            originalData.expenseDetails.forEach(oldExpense => {
                if (!newExpensesMap.has(oldExpense.motif)) {
                    changes.push(createChange('expense_removed', oldExpense.motif, oldExpense.montant, ''));
                }
            });
            expenses.forEach(newExpense => {
                if (!oldExpensesMap.has(newExpense.motif)) {
                    changes.push(createChange('expense_added', newExpense.motif, '', newExpense.montant));
                }
            });

            const oldArrivalItems = new Map(originalData.arrivalDetails.flatMap(a => a.details.map(d => [`${a.date}-${d.nom}`, d])));
            const newArrivalItems = new Map(arrivalDetails.flatMap(a => a.details.map(d => [`${a.date}-${d.nom}`, d])));
            
            newArrivalItems.forEach((newItem, key) => {
                const oldItem = oldArrivalItems.get(key);
                if (!oldItem) { 
                    changes.push(createChange('arrival_added', newItem.nom, '', newItem.quantite));
                } else if (oldItem.quantite !== newItem.quantite) { 
                    changes.push(createChange('arrival_modified', newItem.nom, oldItem.quantite, newItem.quantite));
                }
            });
            oldArrivalItems.forEach((oldItem, key) => {
                if (!newArrivalItems.has(key)) { 
                    changes.push(createChange('arrival_removed', oldItem.nom, oldItem.quantite, ''));
                }
            });


            if (changes.length > 0) {
                const modification: Modification = {
                    dateModification: new Date().toISOString(),
                    changements: changes,
                };
                
                const newLog = [...(originalData.modificationLog || []), modification];
                
                const updatedData = {
                    ...newHistoryData,
                    modifieLe: modification.dateModification,
                    modificationLog: newLog
                };
                
                batch.set(historyDocRef, updatedData);

                const securityLogRef = doc(collection(db, 'users', user.uid, 'security_logs'));
                batch.set(securityLogRef, {
                    id: securityLogRef.id,
                    timestamp: Timestamp.now(),
                    type: 'correction',
                    managerName: calculationData.managerName,
                    message: `L'inventaire du ${format(new Date(originalData.date), 'dd/MM/yyyy')} a été modifié par ${activeProfile?.nom || 'Propriétaire'}.`,
                    details: { inventoryId: originalData.id, changeCount: changes.length },
                    severity: 'medium'
                });

                toast({
                    title: "Correction Enregistrée!",
                    description: `Le journal des modifications a été mis à jour.`
                });
            } else {
                 toast({ title: "Aucune modification", description: "Aucun changement n'a été détecté." });
            }

        } else {
            batch.set(historyDocRef, newHistoryData);

            if (anomalies.length > 0) {
                const securityLogRef = doc(collection(db, 'users', user.uid, 'security_logs'));
                batch.set(securityLogRef, {
                    id: securityLogRef.id,
                    timestamp: Timestamp.now(),
                    type: 'anomaly',
                    managerName: calculationData.managerName,
                    message: `Anomalie de stock détectée (Vendus négatifs) sur ${anomalies.length} boisson(s).`,
                    details: { inventoryId: historyDocRef.id, anomalies: anomalies.map(a => ({ nom: a.nom, sold: a.sold })) },
                    severity: 'high'
                });
            }

            toast({
                title: t('common.success'),
                description: `Résultats pour ${calculationData.managerName} enregistrés.`,
                action: (
                    <ToastAction altText="Voir le bilan logistique" onClick={() => router.push(`/history?id=${historyDocRef.id}`)}>
                        <Eye className="mr-2 h-4 w-4" /> Bilan Logistique
                    </ToastAction>
                ),
            });

            const arrivalsColRef = collection(db, 'users', user.uid, 'currentArrivals');
            const arrivalsSnapshot = await getDocs(arrivalsColRef);
            arrivalsSnapshot.forEach((doc) => {
                batch.delete(doc.ref);
            });
            
            const quantitiesDocRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
            batch.set(quantitiesDocRef, {});
        }
        
        await batch.commit().catch(async () => {
            const permissionError = new FirestorePermissionError({
                path: historyDocRef.path,
                operation: 'write',
                requestResourceData: newHistoryData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });

        if (!correctionEntry) {
            setManagerName(activeProfile?.nom || '');
            setEncaissement(0);
            setExpenses([]);
            setEspeceGerant(0);
            setCalculationDate(new Date().toISOString().split('T')[0]);
            setActiveCalculationId(doc(collection(db, 'users', user.uid, 'history')).id);
        }
        
        if (correctionEntry) {
            setCorrectionEntry(null);
            setActiveCalculationId("");
            window.location.reload();
        }

    } catch (error: any) {
        console.error("Failed to save results to Firestore", error);
        toast({
            title: t('common.error'),
            description: "Impossible d'enregistrer les résultats. " + error.message,
            variant: "destructive",
        });
    }
  };
  
  const handleLogout = async () => {
    await auth.signOut();
  }

  const handleSwitchProfile = () => {
    setActiveProfile(null);
  };

  const canSeeAdmin = activeProfile?.permissions.canSeeAdmin ?? true;

  return (
    <ProfileSelector>
      <AppLayout sectionTitle="Inventaire & Calculs">
        <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* Header row with Title & Welcome */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A192F]">
                Tableau de Bord Inventaire
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {t('dashboard.welcome')}, <span className="font-semibold text-slate-800">{activeProfile ? activeProfile.nom : (userData?.name || user?.email)}</span>
              </p>
            </div>
            <SubscriptionCountdown />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 no-print">
            <StatCard 
                title={t('dashboard.stock_value') || "Valeur du Stock Physique"} 
                value={`${stockTotal.toLocaleString()} FCFA`} 
                icon={Archive}
                subtitle="Valorisation calculée selon votre barème de prix"
                accentClass="text-[#0A192F] bg-slate-100 border-slate-200"
            />
            <StatCard 
                title={t('dashboard.arrivals_total') || "Cumul des Arrivages"} 
                value={`${arrivalTotal.toLocaleString()} FCFA`}
                icon={ShoppingCart}
                subtitle="Total des livraisons réceptionnées sur la session"
                accentClass="text-amber-700 bg-amber-50 border-amber-200"
            />
          </div>

          {correctionEntry && (
            <div className="p-4 border border-amber-300 bg-amber-50 text-amber-950 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0"/>
                    <div>
                        <h3 className="font-bold text-sm">Mode Correction Actif</h3>
                        <p className="text-xs text-amber-800">Vous modifiez l'inventaire du {format(new Date(correctionEntry.date), "d MMMM yyyy", { locale: fr })}.</p>
                    </div>
                </div>
                <Button variant="destructive" size="sm" onClick={handleCancelCorrection} className="shrink-0">
                  Annuler la Correction
                </Button>
            </div>
          )}

          {/* Graphique de l'évolution des ventes sur les 30 derniers jours (Recharts) */}
          <SalesEvolutionChart 
            historyEntries={recentHistory} 
            isLoading={isHistoryLoading} 
          />

          {isLoading ? (
            <div className="space-y-6 no-print">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-28 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-8 w-48" />
                </div>
                <div className="h-28 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-8 w-48" />
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                <div className="space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            </div>
          ) : (
            <Tabs defaultValue="stock" className="w-full space-y-5">
              <TabsList className="grid w-full grid-cols-1 h-auto sm:h-11 sm:grid-cols-3 no-print bg-slate-100 p-1 rounded-lg border border-slate-200 gap-1">
                <TabsTrigger 
                  value="stock" 
                  className="font-semibold text-xs sm:text-sm py-2 px-4 rounded-md data-[state=active]:bg-white data-[state=active]:text-[#0A192F] data-[state=active]:shadow-2xs transition-colors flex items-center justify-center gap-2"
                >
                  <Archive className="h-4 w-4 shrink-0" />
                  <span>{t('tabs.stock')}</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="arrival" 
                  className="font-semibold text-xs sm:text-sm py-2 px-4 rounded-md data-[state=active]:bg-white data-[state=active]:text-[#0A192F] data-[state=active]:shadow-2xs transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="h-4 w-4 shrink-0" />
                  <span>{t('tabs.arrival')}</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="calculations" 
                  className="font-semibold text-xs sm:text-sm py-2 px-4 rounded-md data-[state=active]:bg-white data-[state=active]:text-[#0A192F] data-[state=active]:shadow-2xs transition-colors flex items-center justify-center gap-2"
                >
                  <TrendingUp className="h-4 w-4 shrink-0" />
                  <span>{t('tabs.calculations')}</span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="stock" className="printable-area focus-visible:outline-none">
                <StockTab 
                  onStockUpdate={handleStockUpdate} 
                  boissons={boissons} 
                  stockQuantities={stockQuantities}
                  onQuantityChange={handleStockQuantitiesChange}
                  isCorrectionMode={!!correctionEntry}
                  userData={userData}
                />
              </TabsContent>
              <TabsContent value="arrival" className="printable-area focus-visible:outline-none">
                <ArrivalTab 
                  onArrivalUpdate={handleArrivalUpdate} 
                  boissons={boissons} 
                  initialArrivals={correctionEntry ? arrivalDetails : null}
                />
              </TabsContent>
              <TabsContent value="calculations" className="printable-area focus-visible:outline-none">
                <CalculationsTab
                  initialOldStock={oldStock}
                  setInitialOldStock={setOldStock}
                  arrivalTotal={arrivalTotal}
                  currentStockTotal={stockTotal}
                  onSaveResults={handleSaveResults}
                  calculationDate={calculationDate}
                  setCalculationDate={setCalculationDate}
                  managerName={managerName}
                  setManagerName={setManagerName}
                  encaissement={encaissement}
                  setEncaissement={setEncaissement}
                  expenses={expenses}
                  setExpenses={setExpenses}
                  especeGerant={especeGerant}
                  setEspeceGerant={setEspeceGerant}
                  isCorrectionMode={!!correctionEntry}
                  managers={managers}
                  userData={userData}
                  stockDetails={stockDetails}
                  arrivalDetails={arrivalDetails}
                  historyId={activeCalculationId}
                  lastHistoryEntry={lastHistoryEntry}
                  stockQuantities={stockQuantities}
                />
              </TabsContent>
            </Tabs>
          )}

          <footer className="py-6 text-center text-xs text-slate-400 no-print border-t border-slate-200 mt-12">
            <p>&copy; <Copyright /> Inventaire Pro. Tous droits réservés.</p>
            <p className="font-semibold text-slate-500 mt-0.5">Service Client : +229 0161170017</p>
          </footer>
        </main>
      </AppLayout>
    </ProfileSelector>
  );
}