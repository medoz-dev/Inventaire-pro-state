// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager, 
  getFirestore,
  Firestore 
} from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    projectId: "monapp-pyyf6",
    appId: "1:917297956047:web:019b80a7490d7b5012e3ba",
    storageBucket: "monapp-pyyf6.firebasestorage.app",
    apiKey: "AIzaSyDR4l7vuiy8PXzP7a2GPKwS6eoGLdmaYY0",
    authDomain: "monapp-pyyf6.firebaseapp.com",
    messagingSenderId: "917297956047"
};

/**
 * Initialisation sécurisée de Firebase.
 * On vérifie si une instance existe déjà pour éviter les erreurs lors du rechargement à chaud (HMR).
 */
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

/**
 * Initialisation de Firebase Auth
 */
export const auth = getAuth(app);

/**
 * Initialisation de Firestore avec persistance des données activée uniquement côté client.
 * Côté serveur (Next.js SSR), on initialise Firestore sans persistance pour éviter les erreurs 
 * liées à l'absence des APIs du navigateur (IndexedDB).
 */
const getDb = (): Firestore => {
  if (typeof window === "undefined") {
    // Environnement serveur : initialisation standard sans cache persistant
    return getFirestore(app);
  }

  // Environnement client : tentative d'activation du mode hors-ligne
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch (error: any) {
    // En cas d'erreur (ex: déjà initialisé par le HMR pendant le développement), 
    // on récupère simplement l'instance existante.
    return getFirestore(app);
  }
};

export const db = getDb();
