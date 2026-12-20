# Portfolio SQLite contract

The Next.js CMS owns schema changes and is the only supported writer. Open a read-only SQLite connection for the Go SSH portfolio, XanderLM, or other consumers. Views are a data contract, and SQLite file permissions govern access. Give consumers a backup containing only approved data if they must be prevented from reading drafts or other internal tables.

App startup opens the configured database on the first database-backed request. It applies the existing project and SSH schema, then applies [the portfolio content migration](portfolio-content.sql) and seeds missing collections in one transaction. Each collection has one persistent row. Publishing an empty collection keeps that row and stores an empty document, so reopening the database does not reseed it. The initial snapshots also appear in revision history.

## CMS workflow

- **Projects** at `/admin` keeps the existing project editor, case studies, and project technology tags.
- **Experience** at `/admin/experience` manages employment dates, optional statistics and achievements, and references to registered technologies.
- **Education** at `/admin/education` manages degree, institution, optional specialisation, date range, and description.
- **Tech Stack** at `/admin/technologies` manages categories, technologies, icons, and the independent radar and primary stack visibility settings. General order controls the radar. Primary stack order is managed separately.

Save draft records the editable document in `portfolio_content`. Publish validates references in a write transaction, replaces the live document, clears the saved draft, and adds a snapshot in `portfolio_content_revisions`. A restored snapshot becomes a draft and goes through current validation. Saves from a stale editor are rejected. Publish a new technology before publishing an experience that uses it. To remove a technology, first remove it from any published experience. To remove a category, reassign or remove its technologies in the same registry edit.

The icon picker accepts bundled `/tech/*.svg` files and registered raster assets. Icon uploads accept PNG, JPEG, WebP, or AVIF up to 512 KB and use the existing WebP conversion and media storage. The UI shows a fallback when a referenced file cannot load. Uploaded media URLs are served by the existing media handler and have the same direct-access behaviour as project uploads.

## Published views

All columns are non-null unless marked nullable. Types are the SQLite result storage classes: **TEXT** and **INTEGER**. Booleans are INTEGER `0` or `1`. Every query that needs stable order must use its own `ORDER BY`, with ID as a tie-breaker.

| View | TEXT columns | INTEGER columns |
| --- | --- | --- |
| `published_experiences` | `id`, `title`, `company`, `employment_type` (nullable), `start_date`, `end_date` (nullable), `description`, `statistics_json`, `achievements_json` | `sort_order` |
| `published_education` | `id`, `degree`, `institution`, `specialisation` (nullable), `start_date`, `end_date` (nullable), `description` | `sort_order` |
| `published_technologies` | `id`, `name`, `short_name` (nullable), `icon` (nullable), `category_id`, `level` | `is_primary`, `show_in_radar`, `sort_order`, `primary_sort_order` |
| `published_technology_categories` | `id`, `name`, `color` | `sort_order` |
| `published_primary_stack` | Same as `published_technologies` | Same as `published_technologies` |
| `published_experience_technologies` | `experience_id`, `technology_id` | `sort_order` |

- Experience dates use `YYYY-MM`. Education dates use `YYYY` or `YYYY-MM`. A NULL end date denotes an ongoing entry. Preserve the precision supplied by the editor.
- Experience statistics and achievements are JSON arrays in TEXT columns. Decode them with Go's `encoding/json` or Python's `json.loads`. Elements retain editor order. Statistics have string fields `id`, `value`, and `label`. Achievements have string fields `id`, `title`, and `description`. Both columns return `[]` when empty.
- Technology records are joined to categories by `category_id`. `level` is `Proficient` or `Familiar` and `color` is a six-digit hex value with a leading `#`.
- `icon` is a site-relative path to a bundled SVG or registered image under the configured media public path. Resolve it against the portfolio origin. NULL indicates that no icon was selected. Consumers can use their own fallback for NULL or unavailable assets.
- The registry includes technologies hidden from either or both displays. The primary stack view includes technologies with `is_primary = 1`. Use `COALESCE(short_name, name)` for the primary stack label. Keep using full names for experience and radar.
- The legacy `published_projects` view retains its existing schema and project technology JSON. The new views do not depend on it.

## Example queries

```sql
SELECT * FROM published_experiences ORDER BY sort_order, id;
SELECT * FROM published_education ORDER BY sort_order, id;

SELECT t.id, t.name, t.icon, t.level, t.category_id, c.name AS category, c.color
FROM published_technologies AS t
JOIN published_technology_categories AS c ON c.id = t.category_id
WHERE t.show_in_radar = 1
ORDER BY t.sort_order, t.id;

SELECT * FROM published_technology_categories ORDER BY sort_order, id;

SELECT id, COALESCE(short_name, name) AS display_name, icon, primary_sort_order
FROM published_primary_stack
ORDER BY primary_sort_order, id;

SELECT t.id, t.name, t.icon
FROM published_experience_technologies AS x
JOIN published_technologies AS t ON t.id = x.technology_id
WHERE x.experience_id = :experience_id
ORDER BY x.sort_order, t.id;
```

The homepage reads these views in one SQLite read transaction. External consumers can use the same approach when reading multiple related views. Use a driver with SQLite JSON support and bind values such as `:experience_id` as parameters. For Python, open a SQLite URI with `mode=ro` and `uri=True`. For Go, use the driver's read-only connection option.

## Deployment and snapshots

Back up the live database with SQLite's backup API or `sqlite3 .backup` and keep the corresponding uploads directory. Deploy through the existing workflow, then request the homepage so the running portfolio applies the migration before updating readers. For WAL-mode databases, use a SQLite snapshot instead of copying the database file independently of its WAL. Set the reader's permissions for the SQLite file and its WAL/SHM access according to the reader's deployment, or use a completed snapshot.

`npm run cms:pull` already transfers the entire SQLite backup and uploads tree, including collection documents, revisions, views and uploaded icons. Stop the local app before replacing its snapshot so it reopens the new database. Opening an older snapshot with the new app upgrades it. External consumers should wait for the migration and may verify the contract with the queries above.
