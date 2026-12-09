"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onSnapshot, doc } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';

const UserFontContext = createContext({});

const FONT_CLASSES = [
  'font-body',
  'font-roboto',
  'font-merriweather',
  'font-lobster',
  'font-playfair',
  'font-lato',
  'font-poppins',
  'font-greatVibes'
];

const THEME_CLASSES = [
  'theme-navy',
  'theme-emerald',
  'theme-heritage'
];

export const UserFontProvider = ({ children }: { children: ReactNode }) => {
  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;

    let unsubscribe = () => {};

    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      unsubscribe = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          // GESTION DES POLICES
          const savedFont = data.preferences?.font || 'font-body';
          document.body.classList.remove(...FONT_CLASSES);
          document.body.classList.add(savedFont);

          // GESTION DES THÈMES
          const savedTheme = data.preferences?.theme || 'theme-default';
          document.body.classList.remove(...THEME_CLASSES);
          if (savedTheme !== 'theme-default') {
            document.body.classList.add(savedTheme);
          }
        }
      });
    } else {
        // Reset par défaut pour les utilisateurs déconnectés
        document.body.classList.remove(...FONT_CLASSES, ...THEME_CLASSES);
        document.body.classList.add('font-body');
    }

    return () => unsubscribe();
  }, [user, authLoading]);

  return (
    <UserFontContext.Provider value={{}}>
      {children}
    </UserFontContext.Provider>
  );
};

export const useUserFont = () => useContext(UserFontContext);