# Modèle Conceptuel de Données (MCD) - Inventaire Pro

Ce schéma représente l'organisation hiérarchique et sécurisée des informations dans la base de données Cloud Firestore, optimisé pour une lecture rapide et une présentation devant un jury.

## 1. Schéma de la Base de Données (Format Slide)

```mermaid
erDiagram
    %% --- RELATION HIÉRARCHIQUE (Multi-tenancy) ---
    
    USERS ||--o{ BOISSONS : "Catalogue Propre"
    USERS ||--o{ MANAGERS : "Équipe & Accès"
    USERS ||--o{ HISTORY : "Archives Scellées"
    USERS ||--o{ SECURITY_LOGS : "Traces d'Audit"
    USERS ||--|| INVENTORY_STATE : "Brouillon en cours"

    %% --- DÉFINITION DES ENTITÉS ---

    USERS {
        string uid PK "ID Unique (Firebase Auth)"
        string email "Email du promoteur"
        string name "Nom de l'Établissement"
        timestamp finAbonnement "Date d'échéance Premium"
    }

    BOISSONS {
        string nom PK "Nom du produit"
        number prix "Prix de vente"
        boolean special "Calcul type Béninoise"
    }

    MANAGERS {
        string id PK "Identifiant interne"
        string nom "Nom du gérant"
        string pinCode "Code secret (4 chiffres)"
        boolean isOwner "Droit de Maître"
    }

    HISTORY {
        string id PK "VERIF-ID (Unique)"
        string date "Date de clôture"
        number finalResult "Surplus / Manquant"
        array movements "Bilan des ventes"
    }

    SECURITY_LOGS {
        timestamp timestamp "Date et Heure"
        string type "Nature de l'alerte"
        string message "Détail technique"
    }
```

---

## 2. Argumentaire Didactique (Pour la soutenance)

### A. Le principe de l'Isolation (Multi-tenancy)
L'architecture est dite "orientée propriétaire". Chaque bar possède sa propre arborescence. Techniquement, cela garantit une confidentialité totale : les données du Bar A sont physiquement inaccessibles pour le Bar B, même en cas d'erreur de programmation, grâce aux règles de sécurité rattachées à l'UID du parent `users`.

### B. Flexibilité du Catalogue
Contrairement à une base SQL rigide, chaque établissement gère sa propre liste de boissons dans sa sous-collection. Cela permet de supporter des variations de prix et de conditionnement infinies sans alourdir la base de données globale.

### C. Intégrité et Certification
La collection `history` est conçue pour l'immuabilité. Une fois qu'un inventaire est enregistré, il reçoit un **VERIF-ID**. Ce mécanisme assure que le rapport consulté par le promoteur sur son téléphone est exactement le même que celui qui a été validé par le gérant au comptoir.

### D. Traçabilité Forensique
La collection `security_logs` agit comme une "boîte noire". Elle enregistre les événements qui ne sont pas des transactions (ex: tentative de code PIN erroné, modification de prix). C'est l'outil d'aide à la décision du promoteur pour identifier les comportements suspects.
