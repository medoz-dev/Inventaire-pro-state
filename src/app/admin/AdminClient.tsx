"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useBoissons } from "@/hooks/useBoissons";
import { useAuth } from "@/context/AuthContext";
import { type Boisson } from "@/lib/data";
import { type SecurityLog, type HistoryEntry } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, PlusCircle, ArrowLeft, Loader2, ShieldAlert, History, PackageSearch, ShieldCheck, RotateCcw, Ban, KeyRound } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useMediaQuery } from "@/hooks/use-media-query";
import PasswordPromptDialog from "@/components/PasswordPromptDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc, Timestamp, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/context/TranslationContext";
import AppLayout from "@/components/AppLayout";

export default function AdminClient() {
    const { boissons, addBoisson, updateBoisson, deleteBoisson, isLoading } = useBoissons();
    const { user, activeProfile } = useAuth();
    const { t } = useTranslation();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingBoisson, setEditingBoisson] = useState<Boisson | null>(null);
    const [boissonToDelete, setBoissonToDelete] = useState<Boisson | null>(null);
    const [isDeletePromptOpen, setIsDeletePromptOpen] = useState(false);
    const [isFinalDeleteAlertOpen, setIsFinalDeleteAlertOpen] = useState(false);
    const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
    const [logsLoading, setLogsLoading] = useState(true);
    const { toast } = useToast();
    const isDesktop = useMediaQuery("(min-width: 768px)");

    useEffect(() => {
        if (!user) return;

        const logsRef = collection(db, 'users', user.uid, 'security_logs');
        const q = query(logsRef, orderBy('timestamp', 'desc'), limit(100));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const logsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SecurityLog));
            setSecurityLogs(logsData);
            setLogsLoading(false);
        }, (error) => {
            console.error("Error fetching security logs:", error);
            setLogsLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    // FILTRE INTELLIGENT : Masquer changements de prix > 30 jours (1 mois)
    const filteredLogs = useMemo(() => {
        const now = new Date();
        return securityLogs.filter(log => {
            if (log.type === 'price_change') {
                return differenceInDays(now, log.timestamp.toDate()) <= 30;
            }
            return true; // Les autres (suppressions, corrections) sont permanents
        });
    }, [securityLogs]);

    const handleRestoreInventory = async (inventoryId: string) => {
        if (!user) return;
        try {
            const docRef = doc(db, 'users', user.uid, 'history', inventoryId);
            await updateDoc(docRef, { isDeleted: false, deletedAt: null });
            
            const logsRef = collection(db, 'users', user.uid, 'security_logs');
            await addDoc(logsRef, {
                timestamp: Timestamp.now(),
                type: 'correction',
                managerName: activeProfile?.nom || 'Propriétaire',
                message: `RESTAURATION : L'inventaire (ID: ${inventoryId}) a été restauré dans l'historique.`,
                severity: 'medium'
            });

            toast({ title: t('common.success'), description: "L'inventaire est de nouveau dans l'historique." });
        } catch (error) {
            toast({ title: t('common.error'), description: "Impossible de restaurer.", variant: "destructive" });
        }
    };

    const openAddDialog = () => {
        setEditingBoisson(null);
        setIsFormOpen(true);
    };

    const openEditDialog = (boisson: Boisson) => {
        setEditingBoisson(boisson);
        setIsFormOpen(true);
    };

    const handleDelete = async () => {
        if (!boissonToDelete) return;
        try {
            await deleteBoisson(boissonToDelete.nom);
            toast({ title: t('common.success'), description: "Boisson supprimée." });
        } catch (error: any) {
             toast({ title: t('common.error'), description: error.message || "Une erreur est survenue lors de la suppression.", variant: "destructive" });
        } finally {
            setBoissonToDelete(null);
            setIsFinalDeleteAlertOpen(false);
        }
    };
    
    const handlePasswordSuccess = () => {
        setIsDeletePromptOpen(false);
        setIsFinalDeleteAlertOpen(true);
    };

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-4 text-lg text-muted-foreground">{t('common.loading')}</p>
            </div>
        );
    }

    return (
        <AppLayout sectionTitle="Administration & Sécurité">
            <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A192F] font-headline">
                            {t('admin.title')}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                            {t('admin.subtitle')}
                        </p>
                    </div>
                </div>

                <Tabs defaultValue="drinks" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-6 bg-slate-100 border border-slate-200 p-1 rounded-lg h-11">
                        <TabsTrigger value="drinks" className="rounded-md font-semibold text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-[#0A192F] data-[state=active]:shadow-none">
                            {t('admin.catalog')}
                        </TabsTrigger>
                        <TabsTrigger value="audit" className="rounded-md font-semibold text-xs sm:text-sm flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-[#0A192F] data-[state=active]:shadow-none">
                            <ShieldAlert className="h-4 w-4" /> {t('admin.audit')}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="drinks">
                        <Card className="border-slate-200 bg-white overflow-hidden">
                            <CardHeader className="bg-slate-50/70 border-b border-slate-200">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <CardTitle className="font-headline text-base font-bold text-[#0A192F]">{t('admin.catalog')}</CardTitle>
                                        <CardDescription className="text-xs">Gérez les prix et les conditionnements de votre établissement.</CardDescription>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Link href="/admin/managers">
                                            <Button variant="outline" className="font-semibold text-xs border-slate-200 h-9">
                                                <ShieldCheck className="mr-2 h-4 w-4 text-[#0A192F]" /> {t('admin.team')}
                                            </Button>
                                        </Link>
                                        <Button onClick={openAddDialog} className="font-semibold text-xs h-9 bg-[#0A192F] hover:bg-[#112240]">
                                            <PlusCircle className="mr-2 h-4 w-4" /> {t('admin.add_drink')}
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto bg-white scrollbar-visible">
                                    <Table>
                                        <TableHeader className="bg-slate-50">
                                            <TableRow className="border-b border-slate-200">
                                                <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4 sm:px-6">{t('admin.designation')}</TableHead>
                                                <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">{t('admin.price_fcfa')}</TableHead>
                                                <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">{t('admin.type')}</TableHead>
                                                <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">{t('admin.units')}</TableHead>
                                                <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">{t('admin.beninoise')}</TableHead>
                                                <TableHead className="text-right font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4 sm:px-6">{t('admin.actions')}</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {boissons.map((boisson) => (
                                                <TableRow key={boisson.nom} className="hover:bg-slate-50/80 border-b border-slate-100">
                                                    <TableCell className="font-semibold text-slate-900 whitespace-nowrap py-3 px-4 sm:px-6">{boisson.nom}</TableCell>
                                                    <TableCell className="whitespace-nowrap font-mono tabular-nums font-medium text-slate-800 py-3 px-4">{boisson.prix.toLocaleString()}</TableCell>
                                                    <TableCell className="capitalize whitespace-nowrap text-xs text-slate-600 py-3 px-4">{boisson.type}</TableCell>
                                                    <TableCell className="whitespace-nowrap font-mono tabular-nums text-xs text-slate-600 py-3 px-4">{Array.isArray(boisson.trous) ? boisson.trous.join('/') : boisson.trous}</TableCell>
                                                    <TableCell className="whitespace-nowrap py-3 px-4">
                                                        {boisson.special ? <span className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">OUI</span> : <span className="text-slate-300">-</span>}
                                                    </TableCell>
                                                    <TableCell className="text-right whitespace-nowrap py-3 px-4 sm:px-6">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-[#0A192F]" onClick={() => openEditDialog(boisson)}>
                                                            <Edit className="h-3.5 w-3.5" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50" onClick={() => {
                                                            setBoissonToDelete(boisson);
                                                            setIsDeletePromptOpen(true);
                                                        }}>
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="audit">
                        <Card className="border-slate-200 bg-white overflow-hidden">
                            <CardHeader className="bg-slate-50/70 border-b border-slate-200">
                                <CardTitle className="flex items-center gap-2 font-headline text-base font-bold text-[#0A192F]">
                                    <History className="h-5 w-5 text-[#0A192F]" />
                                    {t('admin.audit_title')}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    {t('admin.audit_desc')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {logsLoading ? (
                                    <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#0A192F]" /></div>
                                ) : filteredLogs.length === 0 ? (
                                    <p className="text-center text-slate-500 py-10 text-sm">{t('admin.no_logs')}</p>
                                ) : (
                                    <div className="overflow-x-auto bg-white scrollbar-visible">
                                        <Table>
                                            <TableHeader className="bg-slate-50">
                                                <TableRow className="border-b border-slate-200">
                                                    <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4 sm:px-6">Horodatage</TableHead>
                                                    <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">Nature</TableHead>
                                                    <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">Auteur</TableHead>
                                                    <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">Message & Action</TableHead>
                                                    <TableHead className="text-right font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4 sm:px-6">Niveau</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {filteredLogs.map((log) => (
                                                    <TableRow key={log.id} className={cn("border-b border-slate-100", log.severity === 'high' ? 'bg-rose-50/40' : '', log.type === 'deletion' && 'bg-slate-50/70')}>
                                                        <TableCell className="whitespace-nowrap font-mono tabular-nums text-xs text-slate-600 py-3 px-4 sm:px-6">
                                                            {format(log.timestamp.toDate(), 'dd/MM HH:mm')}
                                                        </TableCell>
                                                        <TableCell className="py-3 px-4">
                                                            <div className="flex items-center gap-2">
                                                                {log.type === 'deletion' && <Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                                                                {log.type === 'price_change' && <span className="inline-flex rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">PRIX</span>}
                                                                {log.type === 'anomaly' && <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />}
                                                                <span className="capitalize text-xs font-medium text-slate-800">{log.type.replace('_', ' ')}</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="font-semibold text-xs text-slate-900 py-3 px-4">{log.managerName}</TableCell>
                                                        <TableCell className="max-w-xs md:max-w-md py-3 px-4">
                                                            <div className="flex flex-col gap-2">
                                                                <p className="text-xs leading-snug text-slate-700">{log.message}</p>
                                                                {log.type === 'deletion' && log.details?.inventoryId && (
                                                                    <Button 
                                                                        variant="outline" 
                                                                        size="sm" 
                                                                        className="h-7 w-fit text-[11px] font-semibold gap-1.5 bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                                                        onClick={() => handleRestoreInventory(log.details.inventoryId)}
                                                                    >
                                                                        <RotateCcw className="h-3 w-3" /> Restaurer l'inventaire
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-right py-3 px-4 sm:px-6">
                                                            <Badge variant={log.severity === 'high' ? 'destructive' : log.severity === 'medium' ? 'outline' : 'secondary'} className="text-[10px] font-semibold rounded-md">
                                                                {log.severity.toUpperCase()}
                                                            </Badge>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
            <BoissonForm
                isOpen={isFormOpen}
                setIsOpen={setIsFormOpen}
                boisson={editingBoisson}
                addBoisson={addBoisson}
                updateBoisson={updateBoisson}
                existingBoissons={boissons}
                isDesktop={isDesktop}
            />
            {boissonToDelete && (
                 <PasswordPromptDialog
                    isOpen={isDeletePromptOpen}
                    setIsOpen={setIsDeletePromptOpen}
                    onSuccess={handlePasswordSuccess}
                    title="Sécurité Requise"
                    description={`Confirmez votre mot de passe pour valider la suppression de "${boissonToDelete.nom}".`}
                    actionDescription={`la suppression de la boisson "${boissonToDelete.nom}"`}
                />
            )}
            {boissonToDelete && (
                 <AlertDialog open={isFinalDeleteAlertOpen} onOpenChange={setIsFinalDeleteAlertOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle className="font-black uppercase text-destructive">Action Irréversible</AlertDialogTitle>
                            <AlertDialogDescription>
                                Voulez-vous vraiment supprimer définitivement "{boissonToDelete.nom}" ? Cette action effacera le produit du catalogue.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setBoissonToDelete(null)} className="font-bold">{t('common.cancel')}</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className={buttonVariants({ variant: "destructive" })}>Supprimer</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </AppLayout>
    );
}

interface BoissonFormProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    boisson: Boisson | null;
    addBoisson: (boisson: Boisson) => Promise<void>;
    updateBoisson: (nom: string, boisson: Boisson) => Promise<void>;
    existingBoissons: Boisson[];
    isDesktop: boolean;
}

function BoissonForm({ isOpen, setIsOpen, boisson, addBoisson, updateBoisson, existingBoissons, isDesktop }: BoissonFormProps) {
    const { t } = useTranslation();
    const title = boisson ? 'Modifier la boisson' : 'Ajouter une nouvelle boisson';
    const description = "Remplissez les détails de la boisson ci-dessous.";

    if (isDesktop) {
        return (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <BoissonFormContent
                        boisson={boisson}
                        addBoisson={addBoisson}
                        updateBoisson={updateBoisson}
                        existingBoissons={existingBoissons}
                        setIsOpen={setIsOpen}
                    />
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
            <DrawerContent>
                <DrawerHeader className="text-left">
                    <DrawerTitle>{title}</DrawerTitle>
                    <DrawerDescription>{description}</DrawerDescription>
                </DrawerHeader>
                <BoissonFormContent
                    className="px-4 pb-8"
                    boisson={boisson}
                    addBoisson={addBoisson}
                    updateBoisson={updateBoisson}
                    existingBoissons={existingBoissons}
                    setIsOpen={setIsOpen}
                />
                <DrawerFooter className="pt-2">
                    <DrawerClose asChild>
                        <Button variant="outline">{t('common.cancel')}</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}

interface BoissonFormContentProps extends React.HTMLAttributes<HTMLDivElement> {
    boisson: Boisson | null;
    addBoisson: (boisson: Boisson) => Promise<void>;
    updateBoisson: (nom: string, boisson: Boisson) => Promise<void>;
    existingBoissons: Boisson[];
    setIsOpen: (open: boolean) => void;
}

function BoissonFormContent({ className, boisson, addBoisson, updateBoisson, existingBoissons, setIsOpen }: BoissonFormContentProps) {
    const [formData, setFormData] = React.useState<Partial<Boisson> & { trous: string | number }>({});
    const { toast } = useToast();
    const { t } = useTranslation();

    React.useEffect(() => {
        if (boisson) {
            setFormData({
                ...boisson,
                trous: Array.isArray(boisson.trous) ? boisson.trous.join(',') : (boisson.trous?.toString() ?? '')
            });
        } else {
            setFormData({
                nom: '',
                prix: 0,
                type: 'casier',
                trous: '',
                special: false,
            });
        }
    }, [boisson]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCheckboxChange = (checked: boolean | 'indeterminate') => {
        setFormData(prev => ({ ...prev, special: !!checked }));
    }

    const handleSubmit = async () => {
        const nom = formData.nom?.trim();
        if (!nom) {
            toast({ title: t('common.error'), description: "Le nom de la boisson est requis.", variant: "destructive" });
            return;
        }

        if (!boisson && existingBoissons.some(b => b.nom.toLowerCase() === nom.toLowerCase())) {
            toast({ title: t('common.error'), description: "Une boisson avec ce nom existe déjà.", variant: "destructive" });
            return;
        }

        const prix = Number(formData.prix);
        if (isNaN(prix) || prix < 0) {
            toast({ title: t('common.error'), description: "Veuillez entrer un prix valide.", variant: "destructive" });
            return;
        }
        
        const trousString = String(formData.trous || '');
        let trousValue: number | number[];
        if (trousString.includes(',')) {
            trousValue = trousString.split(',').map(s => Number(s.trim())).filter(n => !isNaN(n) && n > 0);
             if (trousValue.length === 0) {
                toast({ title: t('common.error'), description: "Veuillez entrer des unités valides (ex: 12, 20).", variant: "destructive" });
                return;
            }
        } else {
            const numTrous = Number(trousString);
            if (isNaN(numTrous) || numTrous <= 0) {
                 toast({ title: t('common.error'), description: "Veuillez entrer un nombre d'unités valide.", variant: "destructive" });
                 return;
            }
            trousValue = numTrous;
        }


        const finalBoisson: Boisson = {
            nom,
            prix,
            type: formData.type || 'casier',
            trous: trousValue,
            special: formData.special || false,
        };

        try {
            if (boisson) {
                await updateBoisson(boisson.nom, finalBoisson);
                toast({ title: t('common.success'), description: "Boisson mise à jour." });
            } else {
                await addBoisson(finalBoisson);
                toast({ title: t('common.success'), description: "Boisson ajoutée." });
            }
            setIsOpen(false);
        } catch (error: any) {
             toast({ title: t('common.error'), description: error.message || "Une erreur est survenue lors de l'enregistrement.", variant: "destructive" });
        }
    };

    return (
        <div className={className}>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="nom" className="text-right">Nom</Label>
                    <Input id="nom" name="nom" value={formData.nom || ''} onChange={handleChange} className="col-span-3" disabled={!!boisson} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="prix" className="text-right">Prix</Label>
                    <Input id="prix" name="prix" type="number" value={formData.prix || ''} onChange={handleChange} className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">Type</Label>
                    <Select name="type" value={formData.type} onValueChange={(val) => handleSelectChange('type', val)}>
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder="Selectionner un type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="casier">Casier</SelectItem>
                            <SelectItem value="sachet">Sachet</SelectItem>
                            <SelectItem value="carton">Carton</SelectItem>
                            <SelectItem value="unite">Unité</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="trous" className="text-right">Unités</Label>
                    <Input id="trous" name="trous" value={formData.trous as string || ''} onChange={handleChange} className="col-span-3" placeholder="Ex: 12 ou 12,20" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                     <Label htmlFor="special" className="text-right col-span-1">Spécial</Label>
                     <div className="col-span-3 flex items-center space-x-2">
                         <Checkbox id="special" name="special" checked={formData.special} onCheckedChange={handleCheckboxChange} />
                         <label
                            htmlFor="special"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            Calcul type Béninoise (U/3 * 1000)
                          </label>
                     </div>
                </div>
            </div>
            <div className="pt-2">
                <Button onClick={handleSubmit} className="w-full font-semibold h-10 bg-[#0A192F] hover:bg-[#112240]">
                    {boisson ? 'Valider les modifications' : 'Ajouter au catalogue'}
                </Button>
            </div>
        </div>
    );
}