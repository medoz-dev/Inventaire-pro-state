
"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useManagers } from "@/hooks/useManagers";
import { type Manager } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, History, BarChart, Calculator, Settings, Crown, KeyRound, UserRoundCheck, Lock, Unlock } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const SECURITY_QUESTIONS = [
    "Quel est le nom de votre premier animal ?",
    "Quelle est votre ville de naissance ?",
    "Quel était le nom de votre école primaire ?",
    "Quelle est la marque de votre première voiture ?",
    "Quel est le nom de jeune fille de votre mère ?",
    "Quel est votre plat préféré ?",
    "En quelle année avez-vous lancé votre bar ?"
];

interface ManagerFormProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    manager?: Manager | null;
    onManagerAdded?: (newManagerName: string) => void;
}

export function ManagerForm({ isOpen, setIsOpen, manager = null, onManagerAdded }: ManagerFormProps) {
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const { addManager, updateManager, managers: existingManagers } = useManagers();

    const accessProfiles = existingManagers?.filter(m => m.pinCode && m.pinCode.length === 4) || [];
    const isFirstProfile = accessProfiles.length === 0 && !manager;

    const title = isFirstProfile 
        ? 'Profil Propriétaire' 
        : (manager?.isOwner ? 'Mon Profil Patron' : (manager ? 'Modifier le profil' : 'Ajouter un membre'));

    if (isDesktop) {
        return (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-lg border border-slate-200 bg-white">
                    <DialogHeader className="p-6 pb-3 shrink-0 bg-white border-b border-slate-100">
                        <DialogTitle className={cn("text-lg font-bold font-headline text-[#0A192F] flex items-center gap-2")}>
                            {manager?.isOwner && <Crown className="h-5 w-5 text-amber-600 fill-amber-500" />}
                            {title}
                        </DialogTitle>
                        <DialogDescription className="text-xs">Configurez les accès et les permissions de votre équipe.</DialogDescription>
                    </DialogHeader>
                    
                    <div className="flex-1 px-6 pb-6 scrollbar-visible">
                        <ManagerFormContent
                            isOpen={isOpen}
                            manager={manager}
                            addManager={addManager}
                            updateManager={updateManager}
                            existingManagers={existingManagers}
                            setIsOpen={setIsOpen}
                            onManagerAdded={onManagerAdded}
                            isFirstProfile={isFirstProfile}
                        />
                    </div>
                </DialogContent>
            </Dialog>
        );
    }
    
    return (
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
            <DrawerContent className="max-h-[95vh] flex flex-col">
                 <DrawerHeader className="text-left px-4 shrink-0">
                    <DrawerTitle className={cn("text-lg font-bold font-headline text-[#0A192F] flex items-center gap-2")}>
                         {manager?.isOwner && <Crown className="h-5 w-5 text-amber-600 fill-amber-500" />}
                         {title}
                    </DrawerTitle>
                    <DrawerDescription className="text-xs">Configurez les accès et les permissions de votre équipe.</DrawerDescription>
                </DrawerHeader>
                
                <div className="flex-1 px-4 pb-10 scrollbar-visible">
                    <ManagerFormContent
                        isOpen={isOpen}
                        manager={manager}
                        addManager={addManager}
                        updateManager={updateManager}
                        existingManagers={existingManagers}
                        setIsOpen={setIsOpen}
                        onManagerAdded={onManagerAdded}
                        isFirstProfile={isFirstProfile}
                    />
                </div>

                 <DrawerFooter className="pt-2 px-4 border-t shrink-0">
                    <DrawerClose asChild>
                        <Button variant="outline">Annuler</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    )
}

interface ManagerFormContentProps {
    isOpen: boolean;
    manager: Manager | null;
    addManager: (manager: Omit<Manager, 'id'>) => Promise<void>;
    updateManager: (id: string, manager: Partial<Manager>) => Promise<void>;
    existingManagers: Manager[];
    setIsOpen: (open: boolean) => void;
    onManagerAdded?: (newManagerName: string) => void;
    isFirstProfile: boolean;
}

function ManagerFormContent({ isOpen, manager, addManager, updateManager, existingManagers, setIsOpen, onManagerAdded, isFirstProfile }: ManagerFormContentProps) {
    const [isConnectionEnabled, setIsConnectionEnabled] = useState(true);
    const [formData, setFormData] = useState<Partial<Manager>>({
        nom: '',
        telephone: '',
        dateEntree: new Date().toISOString().split('T')[0],
        pinCode: '',
        isCashier: true,
        securityQuestion: '',
        securityAnswer: '',
        permissions: {
            canSeeHistory: false,
            canSeeAnalysis: false,
            canSeeBilan: false,
            canSeeAdmin: false
        }
    });
    const { toast } = useToast();
    const isProtege = isFirstProfile || manager?.isOwner;

    useEffect(() => {
        if (isOpen) {
            if (manager) {
                setFormData(manager);
                setIsConnectionEnabled(!!manager.pinCode);
            } else {
                setFormData({
                    nom: isFirstProfile ? 'Propriétaire' : '',
                    telephone: '',
                    dateEntree: new Date().toISOString().split('T')[0],
                    pinCode: '',
                    isCashier: true,
                    securityQuestion: '',
                    securityAnswer: '',
                    permissions: {
                        canSeeHistory: isFirstProfile,
                        canSeeAnalysis: isFirstProfile,
                        canSeeBilan: isFirstProfile,
                        canSeeAdmin: isFirstProfile
                    }
                });
                setIsConnectionEnabled(isFirstProfile);
            }
        }
    }, [manager, isOpen, isFirstProfile]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePermissionChange = (key: keyof Manager['permissions'], checked: boolean) => {
        if (isProtege) return; 
        setFormData(prev => ({
            ...prev,
            permissions: {
                ...prev.permissions!,
                [key]: checked
            }
        }));
    };

    const handleSubmit = async () => {
        const nom = formData.nom?.trim();
        const pin = isConnectionEnabled ? formData.pinCode?.trim() : "";

        if (!nom) {
            toast({ title: "Erreur", description: "Le nom est requis.", variant: "destructive" });
            return;
        }

        if (isConnectionEnabled) {
            if (!pin || pin.length !== 4 || isNaN(Number(pin))) {
                toast({ title: "Erreur", description: "Le code PIN doit comporter 4 chiffres pour permettre la connexion.", variant: "destructive" });
                return;
            }
            const isPinTaken = existingManagers.some(m => m.id !== manager?.id && m.pinCode === pin);
            if (isPinTaken) {
                toast({ title: "PIN Déjà Utilisé", description: "Chaque membre connecté doit avoir un code PIN unique.", variant: "destructive" });
                return;
            }
        }

        if (isProtege) {
            if (!formData.securityQuestion || !formData.securityAnswer?.trim()) {
                toast({ title: "Sécurité Maître", description: "La question et la réponse secrète sont obligatoires.", variant: "destructive" });
                return;
            }
        }

        const finalManager = {
            nom,
            telephone: formData.telephone || '',
            dateEntree: formData.dateEntree || new Date().toISOString().split('T')[0],
            pinCode: pin || "",
            isCashier: formData.isCashier ?? true,
            isOwner: !!isProtege,
            securityQuestion: isProtege ? formData.securityQuestion : null,
            securityAnswer: isProtege ? formData.securityAnswer?.trim().toLowerCase() : null,
            permissions: isProtege ? {
                canSeeHistory: true,
                canSeeAnalysis: true,
                canSeeBilan: true,
                canSeeAdmin: true
            } : (formData.permissions || {
                canSeeHistory: false,
                canSeeAnalysis: false,
                canSeeBilan: false,
                canSeeAdmin: false
            })
        };

        try {
            if (manager) {
                await updateManager(manager.id, finalManager);
                toast({ title: "Profil mis à jour" });
            } else {
                await addManager(finalManager);
                toast({ title: isFirstProfile ? "Bienvenue, Patron !" : "Nouveau profil créé" });
                if(onManagerAdded) onManagerAdded(nom);
            }
            setIsOpen(false);
        } catch (error: any) {
             toast({ title: "Erreur", description: error.message, variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6 pt-4">
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="nom" className="font-bold text-xs uppercase opacity-70">Nom Complet (Identité)</Label>
                    <Input id="nom" name="nom" value={formData.nom || ''} onChange={handleChange} placeholder="Ex: Jean Dupont" />
                </div>

                <div className="flex items-center space-x-3 p-4 rounded-xl border bg-primary/5 border-primary/20">
                    <Checkbox 
                        id="isCashier" 
                        checked={formData.isCashier} 
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isCashier: !!checked }))}
                    />
                    <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="isCashier" className="flex items-center gap-2 cursor-pointer text-xs font-black uppercase tracking-tight">
                            <UserRoundCheck className="h-4 w-4 text-primary" /> Faire figurer dans les rapports
                        </Label>
                        <p className="text-[10px] text-muted-foreground">Son nom pourra être sélectionné comme gérant responsable lors des inventaires.</p>
                    </div>
                </div>

                <Separator />

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2 text-primary font-black uppercase text-[10px] tracking-widest">
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>Accès à l'application</span>
                        </div>
                        {!isProtege && (
                            <div className="flex items-center space-x-2">
                                <Checkbox id="allowConn" checked={isConnectionEnabled} onCheckedChange={(val) => setIsConnectionEnabled(!!val)} />
                                <Label htmlFor="allowConn" className="text-[10px] font-bold uppercase opacity-70">Autoriser la connexion</Label>
                            </div>
                        )}
                    </div>
                    
                    {isConnectionEnabled ? (
                        <div className="p-4 bg-secondary/20 rounded-xl border space-y-3 animate-in fade-in slide-in-from-top-2">
                            <div className="space-y-2">
                                <Label htmlFor="pinCode" className="font-bold text-[10px] uppercase opacity-70">Code PIN de Connexion (4 chiffres)</Label>
                                <Input id="pinCode" name="pinCode" type="tel" maxLength={4} placeholder="****" value={formData.pinCode || ''} onChange={handleChange} className="font-mono tracking-widest text-lg h-12 text-center" />
                            </div>
                            <p className="text-[9px] text-muted-foreground italic">Ce code sera demandé pour ouvrir l'application sur cet établissement.</p>
                        </div>
                    ) : (
                        <div className="p-4 bg-muted/30 rounded-xl border border-dashed text-center">
                            <p className="text-[10px] font-bold text-muted-foreground uppercase italic flex items-center justify-center gap-2">
                                <Lock className="h-3 w-3" /> Pas d'accès de connexion (Nom de rapport uniquement)
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {isProtege && (
                <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <div className="flex items-center gap-2 text-amber-800 font-semibold uppercase text-[11px] tracking-wider">
                        <Shield className="h-3.5 w-3.5" />
                        <span>Sécurité Maître du Patron (2FA)</span>
                    </div>
                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Question Secrète (Indice de rappel)</Label>
                            <Select value={formData.securityQuestion} onValueChange={(val) => setFormData(prev => ({ ...prev, securityQuestion: val }))}>
                                <SelectTrigger className="text-xs h-10 bg-white border-slate-200">
                                    <SelectValue placeholder="Choisir une question..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {SECURITY_QUESTIONS.map((q, i) => <SelectItem key={i} value={q} className="text-xs">{q}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="securityAnswer" className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Réponse de Protection</Label>
                            <Input id="securityAnswer" name="securityAnswer" value={formData.securityAnswer || ''} onChange={handleChange} placeholder="Ex: Milou" className="text-xs bg-white border-slate-200" />
                        </div>
                    </div>
                </div>
            )}

            {isConnectionEnabled && (
                <>
                    <Separator />
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-[#0A192F] font-semibold uppercase text-[11px] tracking-wider">
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Permissions de Navigation</span>
                        </div>
                        <div className="grid gap-2">
                            {[
                                { id: 'canSeeHistory', icon: History, label: "Consulter l'Historique" },
                                { id: 'canSeeBilan', icon: Calculator, label: "Voir le Bilan Financier" },
                                { id: 'canSeeAnalysis', icon: BarChart, label: "Analyser les Performances" },
                                { id: 'canSeeAdmin', icon: Settings, label: "Accéder à l'Administration", danger: true }
                            ].map((perm) => (
                                <div key={perm.id} className={cn("flex items-center space-x-3 p-3 rounded-lg border border-slate-200 transition-colors", isProtege ? "bg-slate-50 opacity-75" : "hover:bg-slate-50")}>
                                    <Checkbox id={perm.id} checked={(formData.permissions as any)?.[perm.id]} onCheckedChange={(checked) => handlePermissionChange(perm.id as any, !!checked)} disabled={isProtege} />
                                    <Label htmlFor={perm.id} className={cn("flex flex-1 items-center gap-2 cursor-pointer text-xs font-medium", perm.danger ? "text-rose-700" : "text-slate-800")}>
                                        <perm.icon className="h-3.5 w-3.5 opacity-70" /> {perm.label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
            
            <div className="pt-4 pb-2">
                <Button onClick={handleSubmit} className="w-full font-semibold h-11 text-sm rounded-lg bg-[#0A192F] hover:bg-[#112240]">
                    {isFirstProfile ? 'Activer mon accès Patron' : (manager ? 'Appliquer les modifications' : 'Créer le profil')}
                </Button>
            </div>
        </div>
    );
}
