# CONCEPTION TECHNIQUE - INVENTAIRE PRO

Ce document détaille l'architecture logicielle, la modélisation des données et la logique de sécurité du système pour la rédaction du mémoire.

## 1. ARCHITECTURE LOGICIELLE (Modèle Écosystème)

L'architecture d'Inventaire Pro suit le modèle **JAMstack** et repose sur une infrastructure **Serverless** multi-tenant. Ce choix garantit une scalabilité automatique et une interopérabilité entre différentes interfaces (Web et Mobile).

### 1.1. Flux de communication
L'application fonctionne en circuit court. Le Frontend React (via Next.js 15) et l'extension Mobile communiquent directement avec les services Cloud de Google via le SDK Firebase. 
- **Temps Réel :** Utilisation de WebSockets (via `onSnapshot`) pour la synchronisation instantanée.
- **Inter-connectivité :** La base de données est partagée entre l'interface de gestion Web et l'outil de reconnaissance visuelle Mobile, permettant une vérification centralisée des droits Premium.

## 2. ARCHITECTURE LOGICIELLE (Détail Fonctionnel)

### 2.1. Frontend et Backend
L'architecture logicielle d'Inventaire Pro repose sur une séparation claire entre deux couches fonctionnelles complémentaires : le Frontend (partie visible par l'utilisateur) et le Backend (partie invisible qui traite les données et applique la logique métier).

*   **Le Frontend (Interface) :** Développé avec **React** et orchestré par **Next.js 15**. 
    *   **React** gère la logique des composants UI (formulaires, calculatrices, tableaux dynamiques).
    *   **Next.js** gère l'infrastructure applicative (routage, rendu optimisé, TypeScript).
    Il constitue l'interface avec laquelle le gérant ou le promoteur interagit directement : il saisit les données, visualise les résultats et consulte les rapports.

*   **Le Backend (Services) :** Repose sur les services Firebase (Firestore, Auth) et Genkit AI. Il reçoit les données du Frontend, applique les règles de sécurité et de validation via le moteur CEL, exécute les calculs d'inventaire et stocke les résultats de manière persistante.

#### Schéma d'Architecture (Mermaid)
```mermaid
graph TD
    User((Gérant / Promoteur)) -- Interaction --> FE
    subgraph FE [FRONTEND : React / Next.js 15 / TS]
        UI[Interface Composants React]
        Router[Navigation Next.js]
    end
    FE <-->|SDK / WebSockets| BE
    subgraph BE [BACKEND : Firebase Services]
        Auth[Firebase Auth]
        AI[Genkit AI]
        DB[(Cloud Firestore)]
        Rules{Security Rules}
    end
    DB <--> Rules
```

## 3. MODÈLE DE BASE DE DONNÉES (Cloud Firestore)

L'architecture est NoSQL, organisée pour minimiser la latence et maximiser la sécurité par cloisonnement UID.

### 3.1. Organisation Hiérarchique
- **Collection `users`** (Identifiée par `{uid}`)
    - `name`: Raison sociale de l'établissement.
    - `finAbonnement`: Timestamp de contrôle d'accès.
    - **Sous-collection `boissons`**: Référentiel des prix et conditionnements.
    - **Sous-collection `managers`**: Profils avec PIN et ACL.
    - **Sous-collection `history`**: Archives immuables (VERIF-ID).
    - **Sous-collection `security_logs`**: Journal d'audit inaltérable.

## 4. SÉCURITÉ ET PERSISTANCE (Firebase Rules)

La sécurité est appliquée côté serveur par des règles **CEL (Common Expression Language)**.

### 4.1. Règles d'accès granulaires
```javascript
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /{allPaths=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
    match /{path=**}/history/{docId} {
      allow read: if true;
    }
  }
}
```

## 5. ÉVOLUTIVITÉ : VISION "VISION PRO"
Le système est conçu pour intégrer des modules d'Intelligence Artificielle (Computer Vision). L'API de reconnaissance de capsules pourra interroger en temps réel le statut d'abonnement dans la collection `users` pour offrir des services illimités aux clients Premium.
