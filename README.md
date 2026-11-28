# STK OptiProd

Application de gestion des stocks, nomenclatures, planification MRP et optimisation de production. Les montants financiers sont présentés en DA.

## Devise

L’interface remplace les symboles `€` et `EUR` par `DA`, y compris dans les éléments générés par l’application. Les valeurs numériques enregistrées ne sont pas converties : vérifiez ou réimportez vos prix si les anciennes valeurs étaient saisies en euros.

## Charges CH

La catégorie `CH` est une charge financière non stockable. Son stock est fixé à zéro; elle n’est ni un composant physique de nomenclature ni un besoin matière. Affectez le montant CH par unité de PF dans l’onglet Charges du classeur Excel. Les charges sont intégrées aux coûts affichés par l’écran de gestion publié.

## Excel XLSX

Ouvrir [`excel.html`](./excel.html) depuis le même site et le même navigateur que l’application. Le classeur contient les feuilles `Articles` et `Charges`. La validation/aperçu précède l’écriture; les articles existants sont mis à jour et les nouveaux ajoutés. Les articles absents du fichier ne sont pas supprimés. Rechargez l’application après import.

Démarrage local:

```bash
python3 -m http.server 8080
```

La bibliothèque Excel est chargée par CDN. Les données restent locales au navigateur et ne sont pas synchronisées à PostgreSQL.
