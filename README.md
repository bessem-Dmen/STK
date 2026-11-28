# STK OptiProd

Application de gestion des stocks, nomenclatures, planification MRP et optimisation de production. Les montants financiers sont exprimés en **DA (dinar algérien)**.

## Charges CH

La catégorie `CH` est une charge financière non stockable. Son stock est fixé à zéro; elle n’est ni un composant physique de nomenclature ni un besoin matière. Affectez le montant CH par unité de PF dans l’onglet Charges du classeur Excel. Le MRP et l’optimiseur utilisent alors ce montant pour les coûts; il ne limite pas la faisabilité matière.

## Excel XLSX

Ouvrir [`excel.html`](./excel.html) depuis le même site/navigateur que l’application. Le classeur contient `Articles` et `Charges`. Colonnes Articles: `Code`, `Designation`, `Categorie`, `Stock`, `Unite`, `Prix_Unitaire`. Colonnes Charges: `Produit_Fini`, `Code_Charge`, `Montant_Unitaire`. La validation/aperçu précède l’écriture; les codes existants sont mis à jour et les nouveaux créés. Les articles absents du fichier ne sont pas supprimés. Rechargez l’application après import.

SheetJS est chargé depuis un CDN, donc Excel requiert une connexion Internet. Les données restent dans `localStorage` de ce navigateur, pas synchronisées à PostgreSQL.

## Démarrage

```bash
python3 -m http.server 8080
```

Ouvrir `http://localhost:8080` (application) ou `http://localhost:8080/excel.html` (gestionnaire Excel).

## PostgreSQL

Nouvelle base : `psql -v ON_ERROR_STOP=1 -d votre_base -f database/schema.sql`

Base existante (après sauvegarde) : `psql -v ON_ERROR_STOP=1 -d votre_base -f database/migrations/002_product_charges.sql`
