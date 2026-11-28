# STK OptiProd

Application web de gestion des stocks, nomenclatures, planification MRP et optimisation de production.

## Catégorie CH — Charges

`CH` désigne une charge financière et non un produit stockable. Une charge n'a ni quantité en stock, ni mouvement de stock, ni consommation physique dans la nomenclature/MRP. Son montant unitaire est rattaché à un produit fini via `product_charge.amount_per_unit` et s'ajoute à la base `article.pmp_da` pour obtenir le coût unitaire, exposé par la vue `product_unit_cost`.

Exemple SQL:

```sql
INSERT INTO product_charge (finished_article_id, charge_article_id, amount_per_unit)
SELECT pf.id, ch.id, 12.50
FROM article AS pf, article AS ch
WHERE pf.reference = 'P1' AND ch.reference = 'CH-TRANSPORT';

SELECT reference, base_unit_cost, allocated_charges, unit_cost
FROM product_unit_cost
WHERE reference = 'P1';
```

La base PostgreSQL refuse les stocks/mouvements de CH et refuse leur utilisation comme composant physique de nomenclature. Cette distinction est au niveau de la base de données. L’interface HTML actuelle n’est pas encore adaptée à la saisie et à l’affichage des charges ou à leur incorporation dans l’optimiseur navigateur; ne considérez pas cette fonctionnalité UI comme livrée.

## Démarrage

Ouvrir `index.html` ou déployer le dépôt avec GitHub Pages. Pour un serveur local:

```bash
python3 -m http.server 8080
```

Puis ouvrir `http://localhost:8080`.

## Base PostgreSQL

Pour une nouvelle base, appliquer `database/schema.sql`:

```bash
psql -v ON_ERROR_STOP=1 -d votre_base -f database/schema.sql
```

Pour une base existante, sauvegarder d’abord puis appliquer la migration:

```bash
psql -v ON_ERROR_STOP=1 -d votre_base -f database/migrations/002_product_charges.sql
```

La migration s’arrête sans modifier les données si elle détecte un stock CH non nul. Traitez ces quantités manuellement, puis relancez-la. Elle ajoute la table d’affectation des charges, les validations et la vue de coût unitaire.

## Stockage et limites

L’application web utilise `localStorage` et convient actuellement à un usage mono-utilisateur. Elle n’est pas reliée à PostgreSQL: la migration ci-dessus prépare le modèle de données, elle ne synchronise pas l’interface. Les imports/exports Excel XLSX ne sont pas inclus dans le dépôt `main` courant.

## Sauvegarde et sécurité

- Exporter une sauvegarde JSON depuis l’application avant une modification importante.
- Ajouter l’authentification avant toute ouverture multi-utilisateur.
- Valider toutes les écritures côté serveur lors de l’intégration API.
- Ne jamais stocker de secrets ou mots de passe dans `localStorage`.
