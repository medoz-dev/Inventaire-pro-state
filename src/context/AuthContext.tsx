"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc, onSnapshot, Timestamp } from 'firebase/firestore';
import type { UserData, Manager, ApprovalStatus } from '@/lib/types';
import { isPlatformOwnerEmail } from '@/lib/platform-owner';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  isLoading: boolean;
  activeProfile: Manager | null;
  setActiveProfile: (profile: Manager | null) => void;
  isPlatformOwner: boolean;
  effectiveApprovalStatus: ApprovalStatus;
}

const AuthContext = createContext<AuthContextType>({ 
    user: null, 
    userData: null, 
    isLoading: true,
    activeProfile: null,
    setActiveProfile: () => {},
    isPlatformOwner: false,
    effectiveApprovalStatus: 'approved',
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [activeProfile, setActiveProfile] = useState<Manager | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (firebaseUser) {
        setUser(firebaseUser);
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const ownerAccount = isPlatformOwnerEmail(firebaseUser.email);

        const trialEnd = new Date();
        trialEnd.setDate(trialEnd.getDate() + 30);
        const defaultFallbackUser: UserData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          name: firebaseUser.displayName || "Nouvel Établissement",
          approvalStatus: ownerAccount ? 'approved' : 'pending',
          finAbonnement: trialEnd.toISOString(),
          createdAt: Timestamp.now(),
          preferences: { font: 'font-body', theme: 'theme-default' },
          security: {
            failedAttempts: 0,
            isLocked: false
          }
        };

        unsubscribeSnapshot = onSnapshot(
          userDocRef,
          { includeMetadataChanges: true },
          async (snapshot) => {
            if (snapshot.exists()) {
              setUserData(snapshot.data() as UserData);
              setIsLoading(false);
            } else if (!snapshot.metadata.fromCache) {
              // Éviter la collision si le formulaire /register est en train d'écrire le dossier complet
              const isOnRegisterPage = typeof window !== 'undefined' && window.location.pathname === '/register';
              if (!isOnRegisterPage) {
                try {
                  await setDoc(userDocRef, defaultFallbackUser, { merge: true });
                  setUserData(defaultFallbackUser);
                } catch (err) {
                  console.warn("Création du profil utilisateur en attente de synchronisation:", err);
                  setUserData(defaultFallbackUser);
                }
              }
              setIsLoading(false);
            } else {
              setUserData((prev) => prev || defaultFallbackUser);
              setIsLoading(false);
            }
          },
          (error) => {
            console.warn("Statut Firestore (mode hors-ligne ou connexion lente):", error.message);
            setUserData((prev) => prev || defaultFallbackUser);
            setIsLoading(false);
            if (error.code === 'permission-denied') {
              const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'get',
              });
              errorEmitter.emit('permission-error', permissionError);
            }
          }
        );
      } else {
        setUser(null);
        setUserData(null);
        setActiveProfile(null);
        setIsLoading(false);
      }
    });

    return () => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();
      unsubscribeAuth();
    };
  }, []);

  const isPlatformOwner = useMemo(() => {
    return isPlatformOwnerEmail(user?.email);
  }, [user?.email]);

  const effectiveApprovalStatus: ApprovalStatus = useMemo(() => {
    if (isPlatformOwner) return 'approved';
    if (!userData) return 'pending';
    // Compatibilité : les comptes existants créés avant l'ajout de approvalStatus restent approuvés
    if (userData.approvalStatus === undefined) return 'approved';
    return userData.approvalStatus;
  }, [isPlatformOwner, userData]);

  return (
    <AuthContext.Provider value={{ user, userData, isLoading, activeProfile, setActiveProfile, isPlatformOwner, effectiveApprovalStatus }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
