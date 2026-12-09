
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useManagers } from "@/hooks/useManagers";
import { type Manager } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, PlusCircle, ArrowLeft, Loader2, Eye, EyeOff, ShieldCheck, UserCog, Shield, Sparkles, Unlock, Crown, Ban, Calendar, Clock, UserRoundCheck, Lock, User as UserIcon } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ManagerForm } from "@/components/ManagerForm";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { Timestamp, addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { formatDistanceToNow, format, addMinutes, addHours } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AppLayout from "@/components/AppLayout";

export default function ManagersClient() {
    const { managers, updateManager, deleteManager, isLoading } = useManagers();
    const { user } = useAuth();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingManager, setEditingManager] = useState<Manager | null>(null);
    const [visiblePins, setVisiblePins] = useState<Record<string, boolean>>({});
    
    const [isBlockPickerOpen, setIsBlockPickerOpen] = useState(false);
    const [managerToManage, setManagerToManage] = useState<Manager | null>(null);
    const [actionType, setActionActionType] = useState<'block_now' | 'schedule_expiry'>('block_now');
    const [expiryDate, setExpiryDate] = useState("");
    
    const { toast } = useToast();

    // Tous les membres configurés (gérants ou profils de connexion)
    const hasOwnerProfile = managers.some(m => m.isOwner);

    const openAddDialog = () => {
        setEditingManager(null);
        setIsFormOpen(true);
    };

    const openEditDialog = (manager: Manager) => {
        setEditingManager(manager);
        setIsFormOpen(true);
    };

    const togglePinVisibility = (id: string) => {
        setVisiblePins(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleReactivate = async (manager: Manager) => {
        try {
            await updateManager(manager.id, { 
                isBlocked: false, 
                failedPinAttempts: 0, 
                blockedUntil: null,
                accessExpiresAt: null
            });
            toast({ title: "Profil Réactivé", description: `L'accès pour ${manager.nom} est de nouveau possible.` });
        } catch (error: any) {
            toast({ title: "Erreur", description: "Action échouée.", variant: "destructive" });
        }
    };

    const openManagerOptions = (manager: Manager) => {
        setManagerToManage(manager);
        const soon = addMinutes(new Date(), 30);
        setExpiryDate(format(soon, "yyyy-MM-dd'T'HH:mm"));
        setIsBlockPickerOpen(true);
    };

    const handleApplyManagement = async () => {
        if (!managerToManage || !expiryDate) return;
        try {
            const targetDate = new Date(expiryDate);
            if (targetDate <= new Date()) {
                toast({ title: "Erreur", description: "La date doit être dans le futur.", variant: "destructive" });
                return;
            }
            if (actionType === 'block_now') {
                await updateManager(managerToManage.id, { isBlocked: true, blockedUntil: Timestamp.fromDate(targetDate), accessExpiresAt: null });
                toast({ title: "Suspendu immédiatement" });
            } else {
                await updateManager(managerToManage.id, { isBlocked: false, accessExpiresAt: Timestamp.fromDate(targetDate), blockedUntil: null });
                toast({ title: "Accès temporaire configuré" });
            }
            if (user) {
                const logsRef = collection(db, 'users', user.uid, 'security_logs');
                await addDoc(logsRef, {
                    timestamp: Timestamp.now(),
                    type: 'manual_block',
                    managerName: managerToManage.nom,
                    message: `Action sur "${managerToManage.nom}" : ${actionType === 'block_now' ? 'Blocage immédiat' : 'Fin d\'accès'} pour le ${format(targetDate, "dd/MM/yyyy HH:mm")}.`,
                    severity: 'medium'
                });
            }
            setIsBlockPickerOpen(false);
            setManagerToManage(null);
        } catch (error) {
            toast({ title: "Erreur", variant: "destructive" });
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <AppLayout sectionTitle="Gestion des Gérants">
            <main className="p-4 sm:p-6 md:p-8 space-y-6 max-w-7xl w-full mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A192F] font-headline">
                            Gestion de l'Équipe
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                            Configuration des Accès & Sécurité Maître
                        </p>
                    </div>
                </div>

                {!hasOwnerProfile ? (
                    <Alert className="bg-amber-50/70 border border-amber-200 rounded-xl">
                        <Sparkles className="h-5 w-5 text-amber-700" />
                        <div className="ml-2">
                            <AlertTitle className="text-amber-900 font-semibold uppercase text-xs tracking-wider">Initialisation requise</AlertTitle>
                            <AlertDescription className="text-amber-800 text-sm mt-1 leading-relaxed">
                                Pour sécuriser votre établissement, vous devez d'abord créer votre profil propriétaire.
                            </AlertDescription>
                            <Button onClick={openAddDialog} className="mt-4 bg-[#0A192F] hover:bg-[#112240] text-white font-semibold text-xs h-9">
                                Créer mon profil propriétaire
                            </Button>
                        </div>
                    </Alert>
                ) : (
                    <Alert className="bg-emerald-50/60 border border-emerald-200 rounded-xl">
                        <Shield className="h-5 w-5 text-emerald-700" />
                        <div className="ml-2">
                            <AlertTitle className="text-emerald-900 font-semibold uppercase text-xs tracking-wider">Système opérationnel</AlertTitle>
                            <AlertDescription className="text-emerald-800 text-sm mt-1">
                                Vos profils d'équipe sont configurés et sécurisés.
                            </AlertDescription>
                        </div>
                    </Alert>
                )}

                {hasOwnerProfile && (
                    <Card className="border-slate-200 bg-white overflow-hidden">
                        <CardHeader className="border-b border-slate-200 bg-slate-50/70">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <CardTitle className="text-base font-bold text-[#0A192F] font-headline flex items-center gap-2">
                                        <UserCog className="h-5 w-5 text-[#0A192F]" /> 
                                        Répertoire de l'Équipe
                                    </CardTitle>
                                    <CardDescription className="text-xs">Gérez les codes PIN et les droits de signature des rapports.</CardDescription>
                                </div>
                                <Button onClick={openAddDialog} className="font-semibold text-xs h-9 bg-[#0A192F] hover:bg-[#112240]">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Ajouter un membre
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto bg-white">
                                <Table>
                                    <TableHeader className="bg-slate-50">
                                        <TableRow className="border-b border-slate-200">
                                            <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4 sm:px-6">Identité & PIN</TableHead>
                                            <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">Statut Accès</TableHead>
                                            <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">Rôle Point</TableHead>
                                            <TableHead className="font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4">Droits</TableHead>
                                            <TableHead className="text-right font-semibold uppercase text-[11px] tracking-wider text-slate-500 py-3 px-4 sm:px-6">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {managers.map((manager) => (
                                            <TableRow key={manager.id} className={cn("hover:bg-slate-50/80 transition-colors border-b border-slate-100", (manager.isBlocked || (manager.accessExpiresAt && new Date() > manager.accessExpiresAt.toDate())) && "bg-rose-50/40")}>
                                                <TableCell className="py-3.5 px-4 sm:px-6">
                                                    <div className="flex flex-col gap-2">
                                                        <div className="flex items-center gap-2 font-semibold text-[#0A192F] text-sm">
                                                            {manager.isOwner && <Crown className="h-4 w-4 text-amber-600 fill-amber-500" />}
                                                            {manager.nom}
                                                        </div>
                                                        {manager.pinCode ? (
                                                            <div className="flex items-center gap-2">
                                                                <code className="bg-slate-100 px-2 py-0.5 rounded font-mono font-bold text-xs tracking-widest min-w-[3.5rem] text-center border border-slate-200 tabular-nums">
                                                                    {visiblePins[manager.id] ? manager.pinCode : '****'}
                                                                </code>
                                                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-500 hover:text-[#0A192F]" onClick={() => togglePinVisibility(manager.id)}>
                                                                    {visiblePins[manager.id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                                                </Button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                                                <Lock className="h-3 w-3" /> Pas de connexion
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-3.5 px-4">
                                                    {manager.pinCode ? (
                                                        manager.isBlocked ? (
                                                            <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                                                                <Ban className="h-3 w-3" /> BLOQUÉ
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                                ACTIF
                                                            </span>
                                                        )
                                                    ) : (
                                                        <span className="text-xs text-slate-300">-</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="py-3.5 px-4">
                                                    {manager.isCashier ? (
                                                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#0A192F] w-fit">
                                                            <UserRoundCheck className="h-3 w-3" /> GÉRANT CAISSIER
                                                        </span>
                                                    ) : (
                                                        <span className="text-[11px] text-slate-500">Connexion seule</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="py-3.5 px-4">
                                                    <div className="flex flex-wrap gap-1">
                                                        {manager.permissions?.canSeeAdmin && <span className="rounded border border-rose-200 bg-rose-50 text-rose-700 text-[10px] font-semibold px-1.5 py-0.5">ADM</span>}
                                                        {manager.permissions?.canSeeBilan && <span className="rounded border border-slate-200 bg-slate-100 text-[#0A192F] text-[10px] font-semibold px-1.5 py-0.5">BIL</span>}
                                                        {manager.permissions?.canSeeHistory && <span className="rounded border border-amber-200 bg-amber-50 text-amber-800 text-[10px] font-semibold px-1.5 py-0.5">HIS</span>}
                                                        {manager.permissions?.canSeeAnalysis && <span className="rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-semibold px-1.5 py-0.5">ANA</span>}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right py-3.5 px-4 sm:px-6">
                                                    <div className="flex justify-end gap-1.5">
                                                        {manager.isBlocked ? (
                                                            <Button variant="outline" size="sm" className="h-8 px-2.5 bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold text-xs hover:bg-emerald-100" onClick={() => handleReactivate(manager)}>
                                                                <Unlock className="mr-1 h-3 w-3" /> Réactiver
                                                            </Button>
                                                        ) : (
                                                            !manager.isOwner && manager.pinCode && (
                                                                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs font-semibold border-slate-200 text-[#0A192F]" onClick={() => openManagerOptions(manager)}>
                                                                    <Clock className="mr-1 h-3 w-3" /> Régler
                                                                </Button>
                                                            )
                                                        )}
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-[#0A192F]" onClick={() => openEditDialog(manager)}>
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        {!manager.isOwner && (
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle className="font-headline font-bold text-[#0A192F]">Supprimer ce membre ?</AlertDialogTitle>
                                                                        <AlertDialogDescription>L'accès et l'identité de "{manager.nom}" seront définitivement retirés.</AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel className="font-semibold">Annuler</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => deleteManager(manager.id)} className="bg-rose-600 hover:bg-rose-700 text-white font-semibold">Supprimer</AlertDialogAction>
                                                                    </AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </main>

            <Dialog open={isBlockPickerOpen} onOpenChange={setIsBlockPickerOpen}>
                <DialogContent className="sm:max-w-md border-slate-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 font-headline font-bold text-[#0A192F]">
                            <Clock className="h-5 w-5" /> Gestion d'accès : {managerToManage?.nom}
                        </DialogTitle>
                        <DialogDescription>Configurez la durée de validité de cet accès.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-5">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Type d'action</Label>
                            <Select value={actionType} onValueChange={(val: any) => setActionActionType(val)}>
                                <SelectTrigger className="border-slate-200"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="schedule_expiry">Accès Temporaire (S'arrête à...)</SelectItem>
                                    <SelectItem value="block_now">Suspendre (Reprend à...)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="expiryDate" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Date et Heure cible</Label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                                <Input id="expiryDate" type="datetime-local" className="pl-10 h-11 font-mono font-semibold border-slate-200" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setIsBlockPickerOpen(false)} className="font-semibold border-slate-200">Annuler</Button>
                        <Button onClick={handleApplyManagement} className="font-semibold bg-[#0A192F] hover:bg-[#112240]">Valider</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ManagerForm isOpen={isFormOpen} setIsOpen={setIsFormOpen} manager={editingManager} />
        </AppLayout>
    );
}
