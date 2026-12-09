# Schéma Synoptique Global et Exhaustif - Inventaire Pro

Ce document présente l'architecture technique intégrale du système, détaillant les intéractions entre les couches logicielles, les structures de données et les moteurs de traitement.

## 1. Diagramme Synoptique Complet (Mermaid)

```mermaid
graph TD
    %% Acteurs du Système
    Owner((Promoteur / Patron))
    Staff((Gérant / Employé))
    Visitor((Public / Contrôleur))

    %% Couche Présentation
    subgraph FE [FRONTEND : Next.js 15 & React]
        UI[Interface Shadcn UI / React]
        Cache[Cache Local & Persistence Offline]
        Logic[Hooks Métier React : useBoissons, useManagers]
    end

    %% Authentification et Sécurité
    subgraph SEC [GATEKEEPER : Sécurité Server-Side]
        Auth[Firebase Auth : Identité & JWT]
        PIN[Vérificateur PIN 4 chiffres]
        Rules{Security Rules : Moteur CEL}
    end

    %% Stockage des Données
    subgraph DB [DATABASE : Cloud Firestore NoSQL]
        direction TB
        U[Doc USER : Profil & Échéance Abonnement]
        B[Sous-coll BOISSONS : Prix & Conditionnement]
        M[Sous-coll MANAGERS : PIN & Permissions ACL]
        H[Sous-coll HISTORY : Rapports Certifiés Immuables]
        L[Sous-coll LOGS : Audit & Anomalies]
        S[Sous-coll STATE : Brouillon auto-sauvegardé]
    end

    %% Moteur de Calcul
    subgraph ENGINE [MOTEUR DE TRAITEMENT ALGORITHMIQUE]
        direction LR
        AFin[Calcul Bilan Financier : Vente Théorique]
        ALog[Bilan Logistique : Mouvements Bouteilles]
        ABen[Valorisation Spécifique : Type Béninoise]
        ASync[Heartbeat : Sync & Kick Temps Réel]
    end

    %% Extensions IA
    subgraph AI [EXTENSIONS : Vision Pro]
        Gemini[IA Gemini Pro Vision]
        Scan[Détection & Décompte Capsules]
    end

    %% Flux de Communication
    Owner -- "Email/Pass" --> Auth
    Staff -- "PIN Code" --> PIN
    PIN -- "Validation" --> Auth
    Auth -- "Token UID" --> Rules
    
    UI <--> Logic
    Logic <--> Rules
    Rules <--> DB
    
    %% Interactions Moteur
    B <--> ABen
    H <--> AFin
    H <--> ALog
    M <--> ASync
    
    %% Sorties et Restitution
    ASync -- "Éjection Immédiate" --> UI
    AFin -- "Certification" --> VID[Identifiant VERIF-ID]
    VID -- "QR Code" --> Visitor
    UI -- "Génération PDF" --> Print[Rapport Imprimé]
    L -- "Audit Permanent" --> Owner
    
    %% Liaison IA
    Scan --> Gemini
    Gemini -- "Premium Check" --> U
    Gemini -- "Injection Données" --> Logic
```

---

## 2. Description des Couches Fonctionnelles

### I. Couche Présentation (React & Next.js 15)
L'interface utilisateur est construite avec des **composants React**, orchestrés par le framework **Next.js 15**. Elle gère l'état de l'inventaire en temps réel. Elle intègre un système de **persistance locale** qui permet au gérant de continuer le comptage même en cas de micro-coupure internet. Les données sont synchronisées dès que la connexion est rétablie.

### II. Couche de Sécurité (Firebase Auth & Rules)
La sécurité n'est pas déléguée au code client. Elle est appliquée au niveau du serveur Google par les **Security Rules**. Ce moteur vérifie que chaque requête respecte le cloisonnement de l'UID (Unique Identifier) et que les rapports d'historique ne subissent aucune modification post-enregistrement.

### III. Couche de Persistance (Cloud Firestore)
L'organisation NoSQL est optimisée pour la vitesse. La collection `users` agit comme un pivot parent, tandis que les sous-collections (`history`, `boissons`, `managers`) assurent l'isolation totale des données entre les différents établissements clients.

### IV. Moteur de Traitement (Algorithmes)
C'est le cœur métier de l'application. Il exécute les calculs financiers complexes, gère les exceptions de valorisation (type "Béninoise") et surveille l'état des sessions via un système de **Heartbeat** (écouteurs de changement) pour garantir qu'un accès révoqué entraîne une déconnexion immédiate du gérant.

### V. Portail de Certification (VERIF-ID)
Ce module transforme une donnée comptable en un document officiel. En générant un ID unique lié à une archive immuable dans le Cloud, le système offre une transparence totale aux promoteurs et aux contrôleurs externes via le scan d'un QR Code.
