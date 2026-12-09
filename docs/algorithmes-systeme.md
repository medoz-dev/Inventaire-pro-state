# LOGIQUE ALGORITHMIQUE - INVENTAIRE PRO

Ce document détaille les algorithmes critiques implémentés dans la plateforme pour garantir la fiabilité des calculs et la sécurité des données.

## 1. Algorithme de Calcul du Bilan Financier
L'algorithme de clôture transforme les quantités physiques en solde net.
- **Principe :** (Stock de départ + Entrées) - Stock final = Volume vendu.
- **Valorisation :** Volume vendu * Prix unitaire = Vente théorique.
- **Solde :** Espèce réelle - (Vente théorique - Dépenses - Encaissé) = Résultat.

## 2. Algorithme de Valorisation Spécifique (Type Béninoise)
Pour les produits vendus par lots (type SOBEBRA), le système applique une règle de division par tiers.
- **Formule :** `ceil((U/3)*1000/50)*50`
- **Justification :** Permet une comptabilité alignée sur les pratiques réelles des débits de boissons au Bénin.

## 3. Algorithme de Sécurité et Lockout
Le système protège les profils contre les intrusions par code PIN.
- **Seuil :** 5 tentatives infructueuses.
- **Sanction :** Verrouillage automatique de 24 heures avec inscription immédiate dans le journal d'audit (`security_logs`).

## 4. Algorithme de Synchronisation (Heartbeat)
Utilisation du pattern **Observer** via les WebSockets Firebase pour surveiller l'état des droits d'accès.
- **Action :** Si un administrateur révoque un droit ou bloque un gérant à distance, l'interface client se verrouille en moins de 200ms.