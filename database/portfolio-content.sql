CREATE TABLE IF NOT EXISTS portfolio_content (
    collection TEXT PRIMARY KEY NOT NULL CHECK (collection IN ('experience', 'education', 'technologies')),
    published_json TEXT NOT NULL CHECK (json_valid(published_json)),
    draft_json TEXT CHECK (json_valid(draft_json)),
    version INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    published_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portfolio_content_revisions (
    id TEXT PRIMARY KEY NOT NULL,
    collection TEXT NOT NULL REFERENCES portfolio_content(collection),
    document_json TEXT NOT NULL CHECK (json_valid(document_json)),
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS portfolio_content_revisions_collection_created_idx
    ON portfolio_content_revisions (collection, created_at DESC);

CREATE VIEW IF NOT EXISTS published_experiences AS
SELECT
    CAST(e.value ->> 'id' AS TEXT) AS id,
    CAST(e.value ->> 'title' AS TEXT) AS title,
    CAST(e.value ->> 'company' AS TEXT) AS company,
    CAST(e.value ->> 'employmentType' AS TEXT) AS employment_type,
    CAST(e.value ->> 'startDate' AS TEXT) AS start_date,
    CAST(e.value ->> 'endDate' AS TEXT) AS end_date,
    CAST(e.value ->> 'description' AS TEXT) AS description,
    CAST(COALESCE(e.value -> 'statistics', '[]') AS TEXT) AS statistics_json,
    CAST(COALESCE(e.value -> 'achievements', '[]') AS TEXT) AS achievements_json,
    CAST(e.value ->> 'sortOrder' AS INTEGER) AS sort_order
FROM portfolio_content AS p, json_each(p.published_json, '$.entries') AS e
WHERE p.collection = 'experience';

CREATE VIEW IF NOT EXISTS published_education AS
SELECT
    CAST(e.value ->> 'id' AS TEXT) AS id,
    CAST(e.value ->> 'degree' AS TEXT) AS degree,
    CAST(e.value ->> 'institution' AS TEXT) AS institution,
    CAST(e.value ->> 'specialisation' AS TEXT) AS specialisation,
    CAST(e.value ->> 'startDate' AS TEXT) AS start_date,
    CAST(e.value ->> 'endDate' AS TEXT) AS end_date,
    CAST(e.value ->> 'description' AS TEXT) AS description,
    CAST(e.value ->> 'sortOrder' AS INTEGER) AS sort_order
FROM portfolio_content AS p, json_each(p.published_json, '$.entries') AS e
WHERE p.collection = 'education';

CREATE VIEW IF NOT EXISTS published_technology_categories AS
SELECT
    CAST(c.value ->> 'id' AS TEXT) AS id,
    CAST(c.value ->> 'name' AS TEXT) AS name,
    CAST(c.value ->> 'color' AS TEXT) AS color,
    CAST(c.value ->> 'sortOrder' AS INTEGER) AS sort_order
FROM portfolio_content AS p, json_each(p.published_json, '$.categories') AS c
WHERE p.collection = 'technologies';

CREATE VIEW IF NOT EXISTS published_technologies AS
SELECT
    CAST(t.value ->> 'id' AS TEXT) AS id,
    CAST(t.value ->> 'name' AS TEXT) AS name,
    CAST(t.value ->> 'shortName' AS TEXT) AS short_name,
    CAST(t.value ->> 'icon' AS TEXT) AS icon,
    CAST(t.value ->> 'categoryId' AS TEXT) AS category_id,
    CAST(t.value ->> 'level' AS TEXT) AS level,
    CAST(t.value ->> 'isPrimary' AS INTEGER) AS is_primary,
    CAST(t.value ->> 'showInRadar' AS INTEGER) AS show_in_radar,
    CAST(t.value ->> 'sortOrder' AS INTEGER) AS sort_order,
    CAST(t.value ->> 'primarySortOrder' AS INTEGER) AS primary_sort_order
FROM portfolio_content AS p, json_each(p.published_json, '$.technologies') AS t
WHERE p.collection = 'technologies';

CREATE VIEW IF NOT EXISTS published_primary_stack AS
SELECT id, name, short_name, icon, category_id, level, is_primary, show_in_radar,
       sort_order, primary_sort_order
FROM published_technologies
WHERE is_primary = 1;

CREATE VIEW IF NOT EXISTS published_experience_technologies AS
SELECT CAST(e.value ->> 'id' AS TEXT) AS experience_id,
       CAST(t.value AS TEXT) AS technology_id,
       CAST(t.key AS INTEGER) AS sort_order
FROM portfolio_content AS p,
     json_each(p.published_json, '$.entries') AS e,
     json_each(e.value, '$.technologyIds') AS t
WHERE p.collection = 'experience';
