-- Migration PostgreSQL: rendre CH non-stockable et ajouter les charges au coût unitaire.
-- À exécuter une fois après sauvegarde de la base existante:
-- psql -v ON_ERROR_STOP=1 -d votre_base -f database/migrations/002_product_charges.sql

BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM article WHERE category = 'CH' AND stock_quantity <> 0) THEN
        RAISE EXCEPTION 'Migration interrompue: des articles CH ont un stock non nul. Inventoriez/traitez ces quantités manuellement, puis relancez.';
    END IF;
END;
$$;

ALTER TABLE article DROP CONSTRAINT IF EXISTS article_category_check;
ALTER TABLE article ADD CONSTRAINT article_category_check
    CHECK (category IN ('MP', 'EMB', 'SF', 'PF', 'CH'));
ALTER TABLE article DROP CONSTRAINT IF EXISTS article_charge_has_no_stock;
ALTER TABLE article ADD CONSTRAINT article_charge_has_no_stock
    CHECK (category <> 'CH' OR stock_quantity = 0);

CREATE TABLE IF NOT EXISTS product_charge (
    id BIGSERIAL PRIMARY KEY,
    finished_article_id BIGINT NOT NULL REFERENCES article(id) ON DELETE CASCADE,
    charge_article_id BIGINT NOT NULL REFERENCES article(id) ON DELETE RESTRICT,
    amount_per_unit NUMERIC(18,6) NOT NULL CHECK (amount_per_unit >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (finished_article_id, charge_article_id),
    CHECK (finished_article_id <> charge_article_id)
);

CREATE INDEX IF NOT EXISTS idx_product_charge_finished ON product_charge(finished_article_id);
CREATE INDEX IF NOT EXISTS idx_product_charge_article ON product_charge(charge_article_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION validate_stockable_article()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM article WHERE id = NEW.article_id AND category <> 'CH' AND active = TRUE) THEN
        RAISE EXCEPTION 'Les charges (CH) et articles inactifs ne peuvent pas avoir de mouvement de stock';
    END IF;
    RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION validate_bom_component()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM article WHERE id = NEW.component_article_id AND category <> 'CH' AND active = TRUE) THEN
        RAISE EXCEPTION 'Une charge (CH) ne peut pas être un composant physique de nomenclature';
    END IF;
    RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION validate_product_charge()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM article WHERE id = NEW.finished_article_id AND category = 'PF' AND active = TRUE) THEN
        RAISE EXCEPTION 'Une charge doit être rattachée à un produit fini (PF) actif';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM article WHERE id = NEW.charge_article_id AND category = 'CH' AND active = TRUE) THEN
        RAISE EXCEPTION 'La référence de charge doit être un article de catégorie CH actif';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_article_updated_at ON article;
CREATE TRIGGER trg_article_updated_at BEFORE UPDATE ON article
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_product_charge_updated_at ON product_charge;
CREATE TRIGGER trg_product_charge_updated_at BEFORE UPDATE ON product_charge
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_stock_movement_stockable ON stock_movement;
CREATE TRIGGER trg_stock_movement_stockable BEFORE INSERT OR UPDATE ON stock_movement
FOR EACH ROW EXECUTE FUNCTION validate_stockable_article();
DROP TRIGGER IF EXISTS trg_bom_line_no_charge ON bom_line;
CREATE TRIGGER trg_bom_line_no_charge BEFORE INSERT OR UPDATE ON bom_line
FOR EACH ROW EXECUTE FUNCTION validate_bom_component();
DROP TRIGGER IF EXISTS trg_product_charge_types ON product_charge;
CREATE TRIGGER trg_product_charge_types BEFORE INSERT OR UPDATE ON product_charge
FOR EACH ROW EXECUTE FUNCTION validate_product_charge();

CREATE OR REPLACE VIEW product_unit_cost AS
SELECT finished.id AS finished_article_id,
       finished.reference,
       finished.designation,
       finished.pmp_da AS base_unit_cost,
       COALESCE(SUM(pc.amount_per_unit), 0)::NUMERIC(18,6) AS allocated_charges,
       (finished.pmp_da + COALESCE(SUM(pc.amount_per_unit), 0))::NUMERIC(18,6) AS unit_cost
FROM article AS finished
LEFT JOIN product_charge AS pc ON pc.finished_article_id = finished.id
WHERE finished.category = 'PF'
GROUP BY finished.id, finished.reference, finished.designation, finished.pmp_da;

COMMIT;
