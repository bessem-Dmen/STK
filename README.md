# STK OptiProd

Application de gestion des stocks, nomenclatures, planification MRP et optimisation de production.

## Charges CH

La catégorie `CH` représente une charge financière, jamais une matière stockée. Les quantités en stock des CH doivent rester à zéro; elles ne sont pas des composants physiques de nomenclature. Dans l’outil Excel, affectez les montants par unité aux produits finis. Le coût unitaire calculé est : coût de base du PF + somme des charges unitaires affectées.

## Import / export XLSX

Ouvrir [`excel.html`](./excel.html) depuis le même site et le même navigateur que `index.html`. Exporter les données vers `.xlsx` ou importer un classeur comprenant:

- feuille `Articles`: en-têtes `Code`, `Designation`, `Categorie`, `Stock`, `Unite`, `Prix_Unitaire` (Code et Stock obligatoires);
- feuille facultative `Charges`: `Produit_Fini`, `Code_Charge`, `Montant_Unitaire`.

L’aperçu valide les données avant écriture. Les codes existants sont mis à jour, les nouveaux ajoutés, et les éléments absents du fichier ne sont pas supprimés. Un CH doit avoir stock 0. Rechargez l’application après import.

**Important — état actuel de l’interface:** l’outil `excel.html` prend en charge les classeurs XLSX et les affectations CH. L’écran de gestion historique `index.html` conserve les boutons et exports CSV; ses calculs MRP et son optimiseur ne lisent pas encore `productCharges`. Le coût avec charges est affiché dans l’outil Excel, il ne faut donc pas interpréter le résultat de l’ancien optimiseur comme un calcul incluant les CH.

La bibliothèque SheetJS vient d’un CDN; l’import/export XLSX nécessite Internet. Les données restent dans `localStorage` du navigateur et ne sont pas synchronisées à PostgreSQL.

## Démarrage

```bash
python3 -m http.server 8080
```

Ouvrir `http://localhost:8080` pour l’application, ou `http://localhost:8080/excel.html` pour le gestionnaire XLSX.

## PostgreSQL

Nouvelle base: `psql -v ON_ERROR_STOP=1 -d votre_base -f database/schema.sql`

Base existante (après sauvegarde): `psql -v ON_ERROR_STOP=1 -d votre_base -f database/migrations/002_product_charges.sql`

La migration s’interrompt si elle trouve des quantités non nulles en stock sur des articles CH; réconciliez ces données avant de la relancer.
