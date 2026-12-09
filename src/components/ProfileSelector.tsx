"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useManagers } from '@/hooks/useManagers';
import { type Manager } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  User,
  KeyRound,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Clock,
  HelpCircle,
  Crown,
  ChevronRight,
  Delete,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { auth, db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, Timestamp, collection, addDoc, getDoc } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ProfileSelector({ children }: { children: React.ReactNode }) {
    const { user, userData, activeProfile, setActiveProfile } = useAuth();
    const { managers, isLoading } = useManagers();
    const [selectedProfile, setSelectedProfile] = useState<Manager | null>(null);
    const [pin, setPin] = useState('');
    const [securityAnswer, setSecurityAnswer] = useState('');
    const [step, setStep] = useState<'pin' | 'question'>('pin');
    const [isVerifying, setIsVerifying] = useState(false);
    const { toast } = useToast();
    
    const prevActiveProfile = useRef(activeProfile);

    const accessProfiles = managers
        ?.filter(m => m.pinCode && m.pinCode.length === 4)
        .sort((a, b) => {
            if (a.isOwner) return -1;
            if (b.isOwner) return 1;
            return a.nom.localeCompare(b.nom);
        }) || [];

    const hasMultipleProfiles = accessProfiles.length >= 2;

    useEffect(() => {
        if (prevActiveProfile.current && !activeProfile) {
            toast({ 
                title: "Session verrouillée", 
                description: "Sélectionnez un profil pour reprendre.",
            });
            setPin('');
            setSecurityAnswer('');
            setStep('pin');
            setSelectedProfile(null);
        }
        prevActiveProfile.current = activeProfile;
    }, [activeProfile, toast]);

    const handlePinInput = (digit: string) => {
        if (pin.length < 4) {
            const newPin = pin + digit;
            setPin(newPin);
            if (newPin.length === 4) verifyPin(newPin);
        }
    };

    const verifyPin = async (enteredPin: string) => {
        if (!selectedProfile || !user) return;
        setIsVerifying(true);
        const managerDocRef = doc(db, 'users', user.uid, 'managers', selectedProfile.id);

        try {
            const freshDoc = await getDoc(managerDocRef);
            if (!freshDoc.exists()) throw new Error("Profil introuvable");
            const freshData = freshDoc.data() as Manager;
            const now = new Date();
            
            if (freshData.accessExpiresAt && now > freshData.accessExpiresAt.toDate()) {
                await updateDoc(managerDocRef, { isBlocked: true, accessExpiresAt: null });
                toast({ title: "Délai Écoulé", description: "Cet accès n'est plus valide.", variant: "destructive" });
                setPin('');
                setIsVerifying(false);
                return;
            }

            if (freshData.isBlocked) {
                if (freshData.blockedUntil && now < freshData.blockedUntil.toDate()) {
                    toast({ title: "Accès Bloqué", description: `Réessayez dans ${formatDistanceToNow(freshData.blockedUntil.toDate(), { locale: fr })}.`, variant: "destructive" });
                    setPin('');
                    setIsVerifying(false);
                    return;
                } else {
                    await updateDoc(managerDocRef, { isBlocked: false, failedPinAttempts: 0, blockedUntil: null });
                }
            }
            
            if (freshData.pinCode === enteredPin) {
                if (freshData.isOwner) {
                    setStep('question');
                } else {
                    await updateDoc(managerDocRef, { failedPinAttempts: 0, isBlocked: false, blockedUntil: null });
                    setActiveProfile(freshData);
                    toast({ title: `Bienvenue, ${freshData.nom}` });
                }
            } else {
                const currentAttempts = freshData.failedPinAttempts || 0;
                const newAttempts = currentAttempts + 1;
                if (newAttempts >= 5 && !freshData.isOwner) {
                    const blockedUntilDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
                    await updateDoc(managerDocRef, { failedPinAttempts: newAttempts, isBlocked: true, blockedUntil: Timestamp.fromDate(blockedUntilDate) });
                    const logsRef = collection(db, 'users', user.uid, 'security_logs');
                    await addDoc(logsRef, { timestamp: Timestamp.now(), type: 'lockout', managerName: freshData.nom, message: `SÉCURITÉ : Le profil "${freshData.nom}" a été désactivé pour 24h (5 échecs).`, severity: 'high' });
                    toast({ title: "PROFIL DÉSACTIVÉ", description: "5 erreurs consécutives. Blocage de 24h activé.", variant: "destructive" });
                } else {
                    await updateDoc(managerDocRef, { failedPinAttempts: newAttempts });
                    toast({ title: "PIN Incorrect", description: freshData.isOwner ? "Vérifiez votre code maître." : `Tentative ${newAttempts}/5. Attention au blocage.`, variant: "destructive" });
                }
                setPin('');
            }
        } catch {
            toast({ title: "Erreur", description: "Problème de connexion au serveur.", variant: "destructive" });
        } finally {
            setIsVerifying(false);
        }
    };

    const verifySecurityQuestion = async () => {
        if (!selectedProfile || !user || !securityAnswer.trim()) return;
        setIsVerifying(true);
        if (selectedProfile.securityAnswer === securityAnswer.trim().toLowerCase()) {
            setActiveProfile(selectedProfile);
            toast({ title: "Identité Confirmée", description: "Accès Patron autorisé." });
        } else {
            toast({ title: "Réponse incorrecte", description: "Accès refusé.", variant: "destructive" });
            setSecurityAnswer('');
        }
        setIsVerifying(false);
    };

    const handleBack = () => {
        setSelectedProfile(null);
        setPin('');
        setSecurityAnswer('');
        setStep('pin');
    };

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-slate-50">
                <div className="flex items-center gap-3 text-slate-600">
                    <Loader2 className="h-5 w-5 animate-spin text-[#0A192F]" />
                    <span className="text-sm font-medium">Chargement des profils...</span>
                </div>
            </div>
        );
    }

    if (activeProfile || !hasMultipleProfiles) {
        return <>{children}</>;
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
                    <div>
                        <span className="font-headline text-base font-extrabold text-[#0A192F]">
                            Inventaire Pro
                        </span>
                        {userData?.name && (
                            <span className="ml-2 text-xs text-slate-500">· {userData.name}</span>
                        )}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => auth.signOut()}>
                        <LogOut className="h-4 w-4" />
                        Déconnexion
                    </Button>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
                {!selectedProfile ? (
                    <div className="w-full max-w-3xl space-y-8">
                        <div className="text-center space-y-2">
                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#0A192F] text-amber-400">
                                <ShieldCheck className="h-5 w-5" />
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-[#0A192F]">
                                Sélectionnez votre profil de session
                            </h1>
                            <p className="text-sm text-slate-600">
                                Choisissez un profil autorisé et saisissez votre code PIN à 4 chiffres.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {accessProfiles.map((manager) => (
                                <button
                                    key={manager.id}
                                    type="button"
                                    onClick={() => setSelectedProfile(manager)}
                                    className={cn(
                                        "group flex items-center gap-4 rounded-xl border bg-white p-5 text-left transition-colors",
                                        manager.isOwner
                                            ? "border-[#0A192F]/30 hover:border-[#0A192F]"
                                            : "border-slate-200 hover:border-slate-400",
                                        manager.isBlocked && !manager.isOwner && "opacity-50"
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "flex h-12 w-12 items-center justify-center rounded-lg shrink-0",
                                            manager.isOwner
                                                ? "bg-[#0A192F] text-amber-400"
                                                : "bg-slate-100 text-slate-700 group-hover:bg-[#0A192F] group-hover:text-white transition-colors"
                                        )}
                                    >
                                        {manager.isOwner ? <Crown className="h-5 w-5" /> : <User className="h-5 w-5" />}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-900 truncate">{manager.nom}</span>
                                            {manager.isOwner && (
                                                <span className="text-[11px] font-semibold text-amber-700">
                                                    · Patron
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                                            <KeyRound className="h-3 w-3" />
                                            {manager.isBlocked && !manager.isOwner ? "Accès suspendu" : "Code PIN requis"}
                                        </p>
                                    </div>

                                    {manager.isBlocked && !manager.isOwner ? (
                                        <ShieldAlert className="h-5 w-5 text-red-600 shrink-0" />
                                    ) : (
                                        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#0A192F] shrink-0" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white overflow-hidden">
                        <div className="bg-[#0A192F] px-6 py-6 text-white flex items-center gap-4">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-white hover:bg-white/10 hover:text-white shrink-0"
                                onClick={handleBack}
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg font-bold text-white truncate">{selectedProfile.nom}</h2>
                                    {selectedProfile.isOwner && <Crown className="h-4 w-4 text-amber-400 shrink-0" />}
                                </div>
                                <p className="text-xs text-slate-300">
                                    {step === 'pin' ? "Saisissez votre code PIN à 4 chiffres" : "Question de sécurité Maître"}
                                </p>
                            </div>
                        </div>

                        <div className="p-6 sm:p-8">
                            {step === 'pin' ? (
                                selectedProfile.isBlocked && !selectedProfile.isOwner && selectedProfile.blockedUntil ? (
                                    <div className="text-center space-y-4 py-4">
                                        <Clock className="h-10 w-10 mx-auto text-red-600" />
                                        <div>
                                            <p className="font-bold text-red-700 text-sm">Profil temporairement suspendu</p>
                                            <p className="text-xs text-slate-600 mt-1">
                                                Déblocage prévu dans {formatDistanceToNow(selectedProfile.blockedUntil.toDate(), { locale: fr })}.
                                            </p>
                                        </div>
                                        <Button variant="outline" className="w-full" onClick={handleBack}>
                                            Choisir un autre profil
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        <div className="flex justify-center gap-4 py-2">
                                            {[0, 1, 2, 3].map((i) => (
                                                <div
                                                    key={i}
                                                    className={cn(
                                                        "h-4 w-4 rounded-full border-2 transition-colors",
                                                        pin.length > i
                                                            ? "bg-[#0A192F] border-[#0A192F]"
                                                            : "bg-slate-100 border-slate-300"
                                                    )}
                                                />
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto">
                                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                                <Button
                                                    key={num}
                                                    type="button"
                                                    variant="outline"
                                                    className="h-14 text-xl font-mono font-bold text-[#0A192F] hover:bg-[#0A192F] hover:text-white"
                                                    onClick={() => handlePinInput(num.toString())}
                                                    disabled={isVerifying}
                                                >
                                                    {num}
                                                </Button>
                                            ))}
                                            <div />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-14 text-xl font-mono font-bold text-[#0A192F] hover:bg-[#0A192F] hover:text-white"
                                                onClick={() => handlePinInput('0')}
                                                disabled={isVerifying}
                                            >
                                                0
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                className="h-14 text-slate-500 hover:text-red-700"
                                                onClick={() => setPin(pin.slice(0, -1))}
                                                disabled={isVerifying || pin.length === 0}
                                                aria-label="Effacer"
                                            >
                                                <Delete className="h-5 w-5" />
                                            </Button>
                                        </div>

                                        {isVerifying && (
                                            <div className="flex justify-center items-center gap-2 text-xs font-medium text-slate-500">
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                <span>Vérification...</span>
                                            </div>
                                        )}
                                    </div>
                                )
                            ) : (
                                <div className="space-y-5">
                                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                                            <HelpCircle className="h-4 w-4" />
                                            <span>Question de sécurité</span>
                                        </div>
                                        <p className="mt-1.5 font-bold text-slate-900">{selectedProfile.securityQuestion}</p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="security-answer">Votre réponse</Label>
                                        <Input
                                            id="security-answer"
                                            type="text"
                                            placeholder="Saisissez la réponse..."
                                            value={securityAnswer}
                                            onChange={(e) => setSecurityAnswer(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && verifySecurityQuestion()}
                                            className="h-11"
                                            autoFocus
                                        />
                                    </div>

                                    <Button
                                        className="w-full h-11"
                                        onClick={verifySecurityQuestion}
                                        disabled={isVerifying || !securityAnswer.trim()}
                                    >
                                        {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                                        Déverrouiller le profil
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
