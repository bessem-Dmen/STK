# STK OptiProd

Application web de gestion des stocks, nomenclatures, planification MRP et optimisation de production.

## Fonctionnalités actuelles

- Gestion des matières premières, emballages, semi-finis et produits finis
- Nomenclatures multi-niveaux
- Calcul des besoins matières
- Optimisation des plans de production
- Import/export CSV et sauvegarde/restauration JSON
- Fonctionnement hors ligne via PWA
- Schéma PostgreSQL préparé pour la gestion centralisée

## Démarrage

### Application web

Ouvrir `index.html` dans un navigateur, ou déployer le dépôt avec GitHub Pages.

Pour une application locale sans serveur API:

```bash
python3 -m http.server 8080
```

Puis ouvrir `http://localhost:8080`.

### PostgreSQL

Installer le schéma avec:

```bash
psql -d votre_base -f database/schema.sql
```

Le schéma actuel décrit les articles, nomenclatures, mouvements de stock, ordres de production et utilisateurs.

## Stockage

La version web utilise actuellement le stockage `localStorage` et reste adaptée à un usage mono-utilisateur. Les données centralisées, les droits utilisateurs et la synchronisation hors ligne seront connectés à PostgreSQL lors de l’intégration API.

## Sauvegarde

Utiliser les boutons d’export JSON ou CSV disponibles dans l’application avant toute modification importante des données.

## Sécurité

- Valider toutes les valeurs côté serveur avant toute écriture PostgreSQL
- N’autoriser que les opérations atomiques pour les mouvements de stock
- Ne jamais utiliser `localStorage` pour des secrets ou mots de passe
- Ajouter l’authentification avant toute ouverture multi-utilisateurs
