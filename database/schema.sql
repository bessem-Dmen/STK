CREATE TABLE article (
    id BIGSERIAL PRIMARY KEY,
    reference VARCHAR(100) NOT NULL UNIQUE,
    designation VARCHAR(255) NOT NULL,
    category VARCHAR(20) NOT NULL CHECK (category IN ('MP', 'EMB', 'SF', 'PF', 'CH')),
    unit VARCHAR(20) NOT NULL,
    stock_quantity NUMERIC(18,6) NOT NULL DEFAULT 0,
    pmp_da NUMERIC(18,6) NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bom_version (
    id BIGSERIAL PRIMARY KEY,
    finished_article_id BIGINT NOT NULL REFERENCES article(id),
    version VARCHAR(50) NOT NULL,
    effective_from DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (finished_article_id, version)
);

CREATE TABLE bom_line (
    id BIGSERIAL PRIMARY KEY,
    bom_version_id BIGINT NOT NULL REFERENCES bom_version(id) ON DELETE CASCADE,
    component_article_id BIGINT NOT NULL REFERENCES article(id),
    quantity NUMERIC(18,6) NOT NULL CHECK (quantity >= 0),
    scrap_rate NUMERIC(9,6) NOT NULL DEFAULT 0 CHECK (scrap_rate >= 0),
    UNIQUE (bom_version_id, component_article_id)
);

CREATE TABLE stock_movement (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT NOT NULL REFERENCES article(id),
    movement_type VARCHAR(20) NOT NOT NULL CHECK (movement_type IN ('RECEIPT', 'CONSUMPTION', 'PRODUCTION', 'TRANSFER', 'ADJUSTMENT')),
    quantity NUMERIC(18,6) NOT NULL,
    unit_cost_da NUMERIC(18,6) NOT NULL DEFAULT 0,
    reference VARCHAR(100),
    warehouse_from VARCHAR(100),
    warehouse_to VARCHAR(100),
    user_id BIGINT,
    client_operation_id UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE production_order (
    id BIGSERIAL PRIMARY KEY,
    reference VARCHAR(100) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ
);

CREATE TABLE production_order_line (
    id BIGSERIAL PRIMARY KEY,
    production_order_id BIGINT NOT NULL REFERENCES production_order(id) ON DELETE CASCADE,
    article_id BIGINT NOT NULL REFERENCES article(id),
    quantity NUMERIC(18,6) NOT NULL CHECK (quantity > 0)
);

CREATE TABLE app_user (
    id BIGSERIAL PRIMARY KEY,
    login VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('PRODUCTION', 'ACHATS', 'VENTE', 'GESTION', 'TRANSFERT', 'ADMIN')),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_article_category ON article(category);
CREATE INDEX idx_article_reference ON article(reference);
CREATE INDEX idx_bom_finished ON bom_version(finished_article_id);
CREATE INDEX idx_movement_article ON stock_movement(article_id);
CREATE INDEX idx_movement_operation ON stock_movement(client_operation_id);
