"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { addDays, isBefore, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { format } from 'date-fns';

export function useSubscriptionStatus() {
    const { user, userData } = useAuth();

    const [status, setStatus] = useState<'active' | 'trial' | 'expired'>('active');
    const [expiryDate, setExpiryDate] = useState<Date | null>(null);
    const [isSubscriptionActive, setIsSubscriptionActive] = useState(true);
    const [planName, setPlanName] = useState('Vérification...');
    const [expiryText, setExpiryText] = useState("Vérification en cours...");
    const [isTrial, setIsTrial] = useState(false);

    useEffect(() => {
        if (!userData || !user) {
            setStatus('expired');
            setExpiryDate(null);
            setIsSubscriptionActive(false);
            setPlanName('Déconnecté');
            setExpiryText("Connectez-vous pour voir votre statut.");
            setIsTrial(false);
            return;
        }

        const now = new Date();
        const finAbonnementRaw = userData.finAbonnement;
        const createdAt = userData.createdAt;

        let calculatedExpiryDate: Date | null = null;
        let calculatedStatus: 'active' | 'trial' | 'expired' = 'active';

        if (finAbonnementRaw) {
            if (typeof finAbonnementRaw === 'string') {
                calculatedExpiryDate = parseISO(finAbonnementRaw);
            } else if (typeof finAbonnementRaw === 'object' && 'toDate' in finAbonnementRaw) {
                calculatedExpiryDate = finAbonnementRaw.toDate();
            }
        }

        if (!calculatedExpiryDate && createdAt) {
            calculatedExpiryDate = addDays(createdAt.toDate(), 30);
        }

        if (calculatedExpiryDate) {
            if (isBefore(now, calculatedExpiryDate)) {
                calculatedStatus = 'active';
                if (createdAt && isBefore(now, addDays(createdAt.toDate(), 31))) {
                    calculatedStatus = 'trial';
                }
            } else {
                calculatedStatus = 'expired';
            }
        }

        setStatus(calculatedStatus);
        setExpiryDate(calculatedExpiryDate);
        // On force isSubscriptionActive à true pour ne pas bloquer l'UI
        setIsSubscriptionActive(true); 
        setPlanName(calculatedStatus === 'trial' ? "Période d'essai" : calculatedStatus === 'active' ? "Premium" : "Abonnement Terminé");
        setIsTrial(calculatedStatus === 'trial');

        if (calculatedExpiryDate) {
            const verb = calculatedStatus === 'expired' ? "A expiré le" : "Se termine le";
            setExpiryText(`${verb} ${format(calculatedExpiryDate, 'd MMMM yyyy à HH:mm', { locale: fr })}`);
        } else {
            setExpiryText("Abonnement actif.");
        }

    }, [user, userData]);

    return { status, expiryDate, isSubscriptionActive, planName, expiryText, isTrial };
}
