-- STK OptiProd — schéma PostgreSQL (installation neuve)
-- Les charges (CH) sont des montants non stockables; elles ne sont jamais des quantités de matière.

CREATE TABLE IF NOT EXISTS article (
    id BIGSERIAL PRIMARY KEY,
    reference VARCHAR(100) NOT NULL UNIQUE,
    designation VARCHAR(255) NOT NULL,
    category VARCHAR(20) NOT NULL CHECK (category IN ('MP', 'EMB', 'SF', 'PF', 'CH')),
    unit VARCHAR(20) NOT NULL,
    stock_quantity NUMERIC(18,6) NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    pmp_da NUMERIC(18,6) NOT NULL DEFAULT 0 CHECK (pmp_da >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT article_charge_has_no_stock CHECK (category <> 'CH' OR stock_quantity = 0)
);

CREATE TABLE IF NOT EXISTS bom_version (
    id BIGSERIAL PRIMARY KEY,
    finished_article_id BIGINT NOT NULL REFERENCES article(id) ON DELETE RESTRICT,
    version VARCHAR(50) NOT NULL,
    effective_from DATE,
    effective_to DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (finished_article_id, version),
    CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);

CREATE TABLE IF NOT EXISTS bom_line (
    id BIGSERIAL PRIMARY KEY,
    bom_version_id BIGINT NOT NULL REFERENCES bom_version(id) ON DELETE CASCADE,
    component_article_id BIGINT NOT NULL REFERENCES article(id) ON DELETE RESTRICT,
    quantity NUMERIC(18,6) NOT NULL CHECK (quantity > 0),
    scrap_rate NUMERIC(9,6) NOT NULL DEFAULT 0 CHECK (scrap_rate >= 0 AND scrap_rate <= 1),
    UNIQUE (bom_version_id, component_article_id)
);

-- Association d'un montant de charge à un produit fini, exprimé par unité fabriquée.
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

CREATE TABLE IF NOT EXISTS stock_movement (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES article(id) ON DELETE RESTRICT,
    movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('RECEIPT', 'CONSUMPTION', 'PRODUCTION', 'TRANSFER', 'ADJUSTMENT')),
    quantity NUMERIC(18,6) NOT NULL,
    unit_cost_da NUMERIC(18,6) NOT NULL DEFAULT 0 CHECK (unit_cost_da >= 0),
    reference VARCHAR(100),
    warehouse_from VARCHAR(100),
    warehouse_to VARCHAR(100),
    user_id BIGINT,
    client_operation_id UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS production_order (
    id BIGSERIAL PRIMARY KEY,
    reference VARCHAR(100) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PLANNED', 'RELEASED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    created_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS production_order_line (
    id BIGSERIAL PRIMARY KEY,
    production_order_id BIGINT NOT NULL REFERENCES production_order(id) ON DELETE CASCADE,
    article_id BIGINT NOT NULL REFERENCES article(id) ON DELETE RESTRICT,
    quantity NUMERIC(18,6) NOT NULL CHECK (quantity > 0),
    UNIQUE (production_order_id, article_id)
);

CREATE TABLE IF NOT EXISTS app_user (
    id BIGSERIAL PRIMARY KEY,
    login VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('PRODUCTION', 'ACHATS', 'VENTE', 'GESTION', 'TRANSFERT', 'ADMIN')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_article_category ON article(category);
CREATE INDEX IF NOT EXISTS idx_article_reference ON article(reference);
CREATE INDEX IF NOT EXISTS idx_bom_finished ON bom_version(finished_article_id);
CREATE INDEX IF NOT EXISTS idx_bom_line_component ON bom_line(component_article_id);
CREATE INDEX IF NOT EXISTS idx_product_charge_finished ON product_charge(finished_article_id);
CREATE INDEX IF NOT EXISTS idx_product_charge_article ON product_charge(charge_article_id);
CREATE INDEX IF NOT EXISTS idx_movement_article ON stock_movement(article_id);
CREATE INDEX IF NOT EXISTS idx_movement_created ON stock_movement(created_at);
CREATE INDEX IF NOT EXISTS idx_movement_operation ON stock_movement(client_operation_id);
CREATE INDEX IF NOT EXISTS idx_production_status ON production_order(status);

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
    IF NOT EXISTS (
        SELECT 1 FROM article
        WHERE id = NEW.article_id AND category <> 'CH' AND active = TRUE
    ) THEN
        RAISE EXCEPTION 'Les charges (CH) et articles inactifs ne peuvent pas avoir de mouvement de stock';
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION validate_bom_component()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM article
        WHERE id = NEW.component_article_id AND category <> 'CH' AND active = TRUE
    ) THEN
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

-- Base unitaire de PF (pmp_da) + somme des charges explicites attribuées par unité.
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
