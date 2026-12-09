# PERSPECTIVES D'ÉVOLUTION - INVENTAIRE PRO

Ce document détaille les axes d'innovation prioritaires pour transformer Inventaire Pro en une plateforme de gestion intégrée 360°.

## 1. FOCUS : INNOVATIONS PRIORITAIRES (V2)

### 1.1. Rapports WhatsApp Automatiques (Notification Push Métier)
- **Objectif :** Supprimer la nécessité pour le patron de se connecter pour voir le bilan.
- **Technologie :** Firebase Cloud Functions + Meta WhatsApp Business API.
- **Fonctionnement :** 
    - Trigger (déclencheur) : Création d'un document dans la collection `history`.
    - Action : Formatage d'un message structuré (Emojis, calculs clés, lien VERIF-ID).
    - Livraison : Envoi instantané sur le compte WhatsApp du promoteur.
- **Indicateur de succès :** Réception du bilan en moins de 10 secondes après la clôture.

### 1.2. Dashboard Multi-Établissements (Pilotage de Réseau)
- **Objectif :** Permettre aux promoteurs gérant plusieurs bars de centraliser leur comptabilité.
- **Architecture Data :**
    - Refactoring du modèle `UserProfile` pour inclure un tableau de `ownedEstablishments`.
    - Création d'une interface de "Switch" rapide entre les contextes Firestore.
- **Vue Globale :** Statistiques agrégées (Chiffre d'affaires total, cumul des manquants/surplus sur le réseau).
- **Indicateur de succès :** Capacité à piloter 10 établissements avec un seul compte administrateur.

### 1.3. Collecte d'Avis Clients (Contrôle Qualité QR-Fidélité)
- **Objectif :** Offrir au patron un canal de retour direct, indépendant du gérant.
- **Mise en œuvre :**
    - Génération de QR Codes statiques par établissement.
    - Page de landing anonyme (Firebase Hosting) avec système de notation (Star Rating).
    - Pipeline de données : Feedbacks injectés dans une sous-collection `/users/{id}/feedbacks`.
- **Indicateur de succès :** Amélioration de la qualité de service (fraîcheur des boissons, accueil) via le monitoring des scores.

## 2. EXTENSIONS FUTURES ET INTELLIGENCE ARTIFICIELLE

### 2.1. IA & Vision (Computer Vision)
- **Vision Pro (Scanning)** : Reconnaissance visuelle des capsules pour un comptage instantané des casiers entamés via Gemini Pro Vision.
- **Assistance Vocale** : Saisie d'inventaire mains-libres par commande vocale (NLP Genkit AI).

### 2.2. Intégration Fintech
- **Paiements Mobiles (MoMo/Moov)** : Automatisation des abonnements et paiement direct des factures fournisseurs via API Lygos ou FedaPay.
- **Caisse Mobile (Real-time POS)** : Module de vente au verre pour les serveuses avec synchronisation dégressive du stock.

### 2.3. Sécurité Avancée
- **Signature Biométrique/Tactile** : Capture de signature sur écran lors de la validation du rapport pour renforcer l'imputabilité juridique.
- **Alertes WhatsApp Critiques** : Envoi d'une alerte immédiate en cas de tentative de modification d'un prix de vente ou de PIN erroné répété.

---
*Ces perspectives démontrent la scalabilité du système Inventaire Pro et sa capacité à devenir le standard de gestion pour les 20 000 débits de boissons de la République du Bénin.*
