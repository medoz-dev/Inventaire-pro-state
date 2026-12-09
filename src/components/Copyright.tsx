
"use client";

import { useState, useEffect } from 'react';

/**
 * Composant client pour afficher l'année en cours de manière sécurisée (évite les erreurs d'hydratation).
 * S'actualise automatiquement au changement d'année sans intervention humaine.
 */
export default function Copyright() {
  const [year, setYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    // Cette opération ne s'exécute que sur le navigateur du client
    setYear(new Date().getFullYear());
  }, []);

  return <span>{year}</span>;
}
