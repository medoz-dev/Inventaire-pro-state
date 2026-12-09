"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, updateDoc, increment, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const FAILED_ATTEMPTS_LIMIT = 5;

interface PasswordPromptDialogProps {
  trigger?: React.ReactNode;
  onSuccess: () => void;
  actionDescription: string;
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
  requireConfirmation?: boolean;
  confirmationText?: string;
  title?: string;
  description?: string;
}

export default function PasswordPromptDialog({
  trigger,
  onSuccess,
  actionDescription,
  isOpen: externalIsOpen,
  setIsOpen: externalSetIsOpen,
  requireConfirmation = false,
  confirmationText = '',
  title = "Vérification de Sécurité",
  description = "Pour effectuer cette action, veuillez confirmer votre mot de passe.",
}: PasswordPromptDialogProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmationInput, setConfirmationInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const isOpen = externalIsOpen ?? internalIsOpen;
  const setIsOpen = externalSetIsOpen ?? setInternalIsOpen;

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setConfirmationInput('');
      setIsVerifying(false);
    }
  }, [isOpen]);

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

  const handleVerify = async () => {
    if (!user || !user.email) {
      toast({ title: 'Erreur', description: 'Session utilisateur invalide.', variant: 'destructive' });
      return;
    }
    if (!password) {
      toast({ title: 'Erreur', description: 'Veuillez entrer votre mot de passe.', variant: 'destructive' });
      return;
    }
    if (requireConfirmation && confirmationInput !== confirmationText) {
      toast({ title: 'Erreur', description: `Veuillez taper "${confirmationText}" pour confirmer.`, variant: 'destructive' });
      return;
    }

    setIsVerifying(true);
    const userDocRef = doc(db, 'users', user.uid);

    try {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // Synchronisation immédiate du vault_code à chaque validation réussie
      const vaultCode = transformToVault(password);
      await updateDoc(userDocRef, { 
        'security.failedAttempts': 0,
        'security.vault_code': vaultCode
      });
      
      toast({ title: 'Succès', description: 'Mot de passe vérifié.' });
      onSuccess();
      setIsOpen(false);
    } catch (error: any) {
      const docSnap = await getDoc(userDocRef);
      const newFailedAttempts = (docSnap.data()?.security?.failedAttempts || 0) + 1;

      if (newFailedAttempts >= FAILED_ATTEMPTS_LIMIT) {
        await updateDoc(userDocRef, {
          'security.isLocked': true,
          'security.failedAttempts': newFailedAttempts,
          'security.lockReason': `Tentative pour ${actionDescription}`,
          'security.lockedAt': serverTimestamp(),
        });
        toast({ title: 'Compte Bloqué', description: 'Trop de tentatives échouées.', variant: 'destructive' });
      } else {
        await updateDoc(userDocRef, {
          'security.failedAttempts': increment(1),
        });
        toast({ title: 'Échec', description: `Mot de passe incorrect.`, variant: 'destructive' });
      }
    } finally {
      setIsVerifying(false);
      setPassword('');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="border-slate-200 bg-white">
        <DialogHeader>
          <DialogTitle className="font-headline font-bold text-[#0A192F]">{title}</DialogTitle>
          <DialogDescription className="text-xs">{description}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="password" className="text-xs font-semibold text-slate-700">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
              className="border-slate-200"
            />
          </div>
          {requireConfirmation && (
            <div className="space-y-2">
              <Label htmlFor="confirmation" className="text-xs font-semibold text-slate-700">Tapez "{confirmationText}"</Label>
              <Input
                id="confirmation"
                type="text"
                value={confirmationInput}
                onChange={(e) => setConfirmationInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                placeholder={confirmationText}
                className="border-slate-200"
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" className="border-slate-200" onClick={() => setIsOpen(false)} disabled={isVerifying}>Annuler</Button>
          <Button className="bg-[#0A192F] hover:bg-[#112240]" onClick={handleVerify} disabled={isVerifying || (requireConfirmation && confirmationInput !== confirmationText)}>
            {isVerifying ? 'Vérification...' : 'Confirmer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}