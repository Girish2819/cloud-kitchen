-- =============================================
-- Migration 012: Menu Search Optimization
-- =============================================


-- Enable PostgreSQL trigram extension
CREATE EXTENSION IF NOT EXISTS pg_trgm;


-- Index menu item names
CREATE INDEX IF NOT EXISTS idx_menu_items_name_trgm
ON menu_items
USING GIN (name gin_trgm_ops);


-- Index menu item descriptions
CREATE INDEX IF NOT EXISTS idx_menu_items_description_trgm
ON menu_items
USING GIN (description gin_trgm_ops);