
"use client";

import { useState, useEffect } from 'react';
import { collection, doc, onSnapshot, writeBatch, Timestamp, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { type Boisson, defaultBoissons } from '@/lib/data';

export function useBoissons() {
    const [boissons, setBoissons] = useState<Boisson[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { user, activeProfile } = useAuth();

    useEffect(() => {
        if (!user) {
            setBoissons([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const userBoissonsRef = collection(db, 'users', user.uid, 'boissons');

        const unsubscribe = onSnapshot(userBoissonsRef, { includeMetadataChanges: true }, (snapshot) => {
            if (snapshot.empty && !snapshot.metadata.fromCache) {
                const batch = writeBatch(db);
                defaultBoissons.forEach(boisson => {
                    const docRef = doc(userBoissonsRef, boisson.nom);
                    batch.set(docRef, boisson);
                });
                batch.commit().catch(e => console.warn("Initialisation des boissons par défaut:", e)).finally(() => {
                    setBoissons(defaultBoissons);
                    setIsLoading(false);
                });
            } else if (snapshot.empty && snapshot.metadata.fromCache) {
                setBoissons(defaultBoissons);
                setIsLoading(false);
            } else {
                const boissonsData = snapshot.docs
                    .map(doc => doc.data() as Boisson)
                    .sort((a, b) => a.nom.localeCompare(b.nom));
                setBoissons(boissonsData);
                setIsLoading(false);
            }
        }, (error) => {
            console.warn("Statut récupération boissons (hors-ligne/connexion):", error.message);
            setBoissons(defaultBoissons);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user]);
    
    const addBoisson = async (newBoisson: Boisson) => {
        if (!user) return;
        const batch = writeBatch(db);
        const userBoissonsRef = collection(db, 'users', user.uid, 'boissons');
        batch.set(doc(userBoissonsRef, newBoisson.nom), newBoisson);
        
        const logsRef = collection(db, 'users', user.uid, 'security_logs');
        batch.set(doc(logsRef), {
            timestamp: Timestamp.now(),
            type: 'config_change',
            managerName: activeProfile?.nom || 'Propriétaire',
            message: `Nouvelle boisson ajoutée : ${newBoisson.nom} (${newBoisson.prix} F, ${newBoisson.trous} trous)`,
            severity: 'low'
        });
        
        await batch.commit();
    };

    const updateBoisson = async (nom: string, updatedBoisson: Boisson) => {
        if (!user) return;
        const oldBoisson = boissons.find(b => b.nom === nom);
        const batch = writeBatch(db);
        const docRef = doc(db, 'users', user.uid, 'boissons', nom);
        batch.set(docRef, updatedBoisson, { merge: true });

        const logsRef = collection(db, 'users', user.uid, 'security_logs');
        
        if (oldBoisson && oldBoisson.prix !== updatedBoisson.prix) {
            batch.set(doc(logsRef), {
                timestamp: Timestamp.now(),
                type: 'price_change',
                managerName: activeProfile?.nom || 'Propriétaire',
                message: `PRIX MODIFIÉ pour ${nom} : ${oldBoisson.prix} F -> ${updatedBoisson.prix} F`,
                severity: 'medium'
            });
        }
        
        if (oldBoisson && JSON.stringify(oldBoisson.trous) !== JSON.stringify(updatedBoisson.trous)) {
            batch.set(doc(logsRef), {
                timestamp: Timestamp.now(),
                type: 'config_change',
                managerName: activeProfile?.nom || 'Propriétaire',
                message: `CONFIG MODIFIÉE pour ${nom} : ${oldBoisson.trous} trous -> ${updatedBoisson.trous} trous`,
                severity: 'medium'
            });
        }

        await batch.commit();
    };

    const deleteBoisson = async (nom: string) => {
        if (!user) return;
        const batch = writeBatch(db);
        
        // 1. Supprimer du catalogue
        const docRef = doc(db, 'users', user.uid, 'boissons', nom);
        batch.delete(docRef);

        // 2. Nettoyer le brouillon de stock (pour éviter les erreurs Muscador)
        const draftRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
        batch.update(draftRef, { [nom]: deleteField() });

        // 3. Log de sécurité
        const logsRef = collection(db, 'users', user.uid, 'security_logs');
        batch.set(doc(logsRef), {
            timestamp: Timestamp.now(),
            type: 'drink_deletion',
            managerName: activeProfile?.nom || 'Propriétaire',
            message: `Boisson SUPPRIMÉE du catalogue : ${nom}`,
            severity: 'high'
        });

        await batch.commit();
    };

    return { boissons, isLoading, addBoisson, updateBoisson, deleteBoisson };
}
