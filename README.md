# STK OptiProd

Application web de gestion des stocks, nomenclatures, planification MRP et optimisation de production.

## Charges CH

La catégorie **CH** est une charge financière et non un produit stockable. Son stock est imposé à zéro; elle ne peut être ni mouvementée ni ajoutée à une nomenclature physique. Associez un montant par unité à un produit fini dans la feuille Excel `Charges`. La base fournit la vue SQL `product_unit_cost` (coût de base + total des charges affectées par unité).

## Import et export Excel XLSX

Ouvrir [`excel.html`](./excel.html) depuis le même site et le même navigateur que l’application. La page est un outil dédié d’import/export `.xlsx` et travaille sur la même clé `localStorage` que `index.html`.

Le classeur exporté a deux feuilles:

- `Articles`: `Code`, `Designation`, `Categorie`, `Stock`, `Unite`, `Prix_Unitaire` (catégories MP, EMB, SF, PF et CH).
- `Charges`: `Produit_Fini`, `Code_Charge`, `Montant_Unitaire`.

Pour importer, la première feuille ou la feuille nommée `Articles` doit fournir les en-têtes `Code` et `Stock`. La feuille `Charges` est facultative. L’outil montre un aperçu, valide les références et n’écrit rien tant que toutes les lignes sont valides et que l’utilisateur n’a pas confirmé. Les articles existants sont mis à jour par code; les nouveaux sont ajoutés; les absents ne sont pas supprimés. Après l’import, rechargez `index.html`.

**À savoir:** cette page fournit l’import/export XLSX et l’enregistrement des associations CH, mais l’interface principale `index.html` conserve encore ses anciens boutons CSV et n’affiche pas le formulaire CH. La valeur des charges est stockée sous `productCharges`; l’écran MRP/optimisation actuel ne la consomme pas encore. Le modèle PostgreSQL est en place, mais l’application web n’est pas synchronisée avec la base.

La bibliothèque SheetJS est chargée par CDN; la page XLSX requiert une connexion Internet.

## Démarrage

Ouvrir `index.html` ou déployer avec GitHub Pages. Pour un serveur local:

```bash
python3 -m http.server 8080
```

Puis ouvrir `http://localhost:8080` ou `http://localhost:8080/excel.html`.

## Base PostgreSQL

Nouvelle base:

```bash
psql -v ON_ERROR_STOP=1 -d votre_base -f database/schema.sql
```

Base existante (sauvegarder avant migration):

```bash
psql -v ON_ERROR_STOP=1 -d votre_base -f database/migrations/002_product_charges.sql
```

La migration s’arrête si un article CH a un stock non nul; il faut traiter ces quantités manuellement puis la relancer.

## Sauvegarde et sécurité

- Exporter une sauvegarde JSON depuis l’application avant une modification importante.
- Les données restent locales au navigateur; elles ne sont pas partagées entre appareils.
- Ne pas stocker de mots de passe ou secrets dans `localStorage`.
- Ajouter une API et l’authentification avant l’utilisation multiutilisateur.
