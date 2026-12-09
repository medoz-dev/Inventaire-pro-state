# STRUCTURE ORGANISATIONNELLE - BARS ET MAQUIS (BÉNIN)

Ce document décrit l'organisation humaine type d'un établissement de restauration et débit de boissons au Bénin, servant de base à la conception des droits d'accès dans Inventaire Pro.

## 1. Organigramme Fonctionnel

```mermaid
graph TD
    %% Sommet Hiérarchique
    P[<b>Promoteur / Promotrice</b><br/><i>Stratégie & Propriété</i>]

    %% Pivot Opérationnel
    G[<b>Gérant / Manager</b><br/><i>Gestion quotidienne & Caisse</i>]

    %% Équipes de terrain
    S[Serveuses<br/><i>Service & Vente</i>]
    A[Agents d'entretien<br/><i>Hygiène & Propreté</i>]
    D[DJ / Animateurs<br/><i>Ambiance sonore</i>]
    Sec[Agents de sécurité<br/><i>Sûreté & Contrôle</i>]

    %% Relations de subordination
    P === G
    G --- S
    G --- A
    G --- D
    G --- Sec

    %% Stylisation
    style P fill:#f1f5f9,stroke:#3f3fc2,stroke-width:4px
    style G fill:#f1f5f9,stroke:#3f3fc2,stroke-width:2px
    style S fill:#fff,stroke:#333
    style A fill:#fff,stroke:#333
    style D fill:#fff,stroke:#333
    style Sec fill:#fff,stroke:#333
```

## 2. Rôles et Responsabilités

| Rôle | Responsabilités principales |
| :--- | :--- |
| **Promoteur / Promotrice** | Propriétaire de l'établissement. Supervise l'activité à distance, fixe les prix de vente, encaisse les bénéfices, valide les inventaires et prend les décisions stratégiques. |
| **Gérant / Manager** | Assure la direction des opérations quotidiennes. Réceptionne les arrivages, tient la caisse, supervise le personnel et réalise les inventaires lors des passations de garde. |
| **Serveuses** | Assurent le service direct auprès des clients. Prennent les commandes, servent les boissons et remettent les encaissements au gérant caissier. |
| **Agents d’entretien** | Nettoient, balaient et arrangent les lieux avant la prise de service. Veillent à la propreté générale et à l’hygiène de l’établissement. |
| **DJ** | Assurent l’animation musicale. Sélectionnent et jouent les morceaux, créent l’ambiance sonore et adaptent la musique selon le public. |
| **Agent de sécurité** | Surveille l’accès, contrôle les entrées, assure la sécurité des clients et du personnel, et intervient en cas d'incident. |
