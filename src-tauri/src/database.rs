use chrono::{Duration, Local, NaiveDate};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;

const DEFAULT_CATEGORIES: &[(&str, &str, &str, i64)] = &[
    ("Food", "utensils", "#0F7B55", 1),
    ("Transport", "car", "#2563EB", 2),
    ("Shopping", "shopping-bag", "#D97706", 3),
    ("Entertainment", "film", "#7C3AED", 4),
    ("Bills", "receipt", "#DC2626", 5),
    ("Health", "heart-pulse", "#DB2777", 6),
    ("Education", "graduation-cap", "#0891B2", 7),
    ("Other", "shapes", "#4B5563", 8),
];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Category {
    pub id: i64,
    pub name: String,
    pub icon: String,
    pub color: String,
    pub sort_order: i64,
    pub is_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExpenseWithCategory {
    pub id: i64,
    pub amount_minor: i64,
    pub category_id: i64,
    pub category_name: String,
    pub category_icon: String,
    pub category_color: String,
    pub note: String,
    pub spent_at: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewExpenseInput {
    pub amount_minor: i64,
    pub category_id: i64,
    pub note: Option<String>,
    pub spent_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub currency: String,
    pub theme: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BootstrapData {
    pub categories: Vec<Category>,
    pub recent_expenses: Vec<ExpenseWithCategory>,
    pub today_total_minor: i64,
    pub week_total_minor: i64,
    pub month_total_minor: i64,
    pub all_time_total_minor: i64,
    pub settings: AppSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CategorySpend {
    pub category_id: i64,
    pub category_name: String,
    pub category_icon: String,
    pub category_color: String,
    pub total_minor: i64,
    pub expense_count: i64,
    pub percentage: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrendPoint {
    pub date: String,
    pub label: String,
    pub total_minor: i64,
    pub by_category: HashMap<i64, i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyticsData {
    pub period: String,
    pub total_minor: i64,
    pub expense_count: i64,
    pub today_total_minor: i64,
    pub week_total_minor: i64,
    pub month_total_minor: i64,
    pub all_time_total_minor: i64,
    pub by_category: Vec<CategorySpend>,
    pub trend: Vec<TrendPoint>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RawExpenseRecord {
    pub id: i64,
    pub amount_minor: i64,
    pub category_id: i64,
    pub note: String,
    pub spent_at: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupPayload {
    pub version: u32,
    pub exported_at: String,
    pub settings: AppSettings,
    pub categories: Vec<Category>,
    pub expenses: Vec<RawExpenseRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportSummary {
    pub categories_imported: usize,
    pub expenses_imported: usize,
}

/// Opens (or creates) `minto.db` on disk and runs schema migrations + starter seeding.
pub fn init_db(db_path: &Path) -> Result<Connection, String> {
    if let Some(parent) = db_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|err| format!("Failed to create app data directory: {err}"))?;
    }

    let conn = Connection::open(db_path)
        .map_err(|err| format!("Failed to open SQLite database at {}: {err}", db_path.display()))?;

    init_connection(&conn)?;
    Ok(conn)
}

/// Configures pragmas, creates tables/indexes, and seeds defaults on an open connection.
pub fn init_connection(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS categories (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT NOT NULL UNIQUE COLLATE NOCASE,
            icon        TEXT NOT NULL,
            color       TEXT NOT NULL,
            sort_order  INTEGER NOT NULL DEFAULT 0,
            is_default  INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS expenses (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
            category_id  INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
            note         TEXT NOT NULL DEFAULT '',
            spent_at     TEXT NOT NULL,
            created_at   TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
            key   TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_expenses_spent_at
            ON expenses(spent_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_expenses_category
            ON expenses(category_id);
        ",
    )
    .map_err(|err| format!("Failed to initialize SQLite schema: {err}"))?;

    seed_defaults_if_empty(conn)?;
    Ok(())
}

fn seed_defaults_if_empty(conn: &Connection) -> Result<(), String> {
    let category_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM categories", [], |row| row.get(0))
        .map_err(|err| format!("Failed counting categories: {err}"))?;

    if category_count == 0 {
        for &(name, icon, color, order) in DEFAULT_CATEGORIES {
            conn.execute(
                "INSERT INTO categories (name, icon, color, sort_order, is_default)
                 VALUES (?1, ?2, ?3, ?4, 1)",
                params![name, icon, color, order],
            )
            .map_err(|err| format!("Failed seeding category {name}: {err}"))?;
        }
    }

    conn.execute(
        "INSERT OR IGNORE INTO settings (key, value) VALUES ('currency', 'INR')",
        [],
    )
    .map_err(|err| format!("Failed seeding default currency: {err}"))?;

    conn.execute(
        "INSERT OR IGNORE INTO settings (key, value) VALUES ('theme', 'light')",
        [],
    )
    .map_err(|err| format!("Failed seeding default theme: {err}"))?;

    Ok(())
}

pub fn list_categories(conn: &Connection) -> Result<Vec<Category>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, name, icon, color, sort_order, is_default
             FROM categories
             ORDER BY sort_order ASC, id ASC",
        )
        .map_err(|err| err.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            let is_default_int: i64 = row.get(5)?;
            Ok(Category {
                id: row.get(0)?,
                name: row.get(1)?,
                icon: row.get(2)?,
                color: row.get(3)?,
                sort_order: row.get(4)?,
                is_default: is_default_int != 0,
            })
        })
        .map_err(|err| err.to_string())?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|err| err.to_string())
}

pub fn get_settings(conn: &Connection) -> Result<AppSettings, String> {
    let mut currency = "INR".to_string();
    let mut theme = "light".to_string();

    let mut stmt = conn
        .prepare("SELECT key, value FROM settings")
        .map_err(|err| err.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|err| err.to_string())?;

    for row in rows {
        let (k, v) = row.map_err(|err| err.to_string())?;
        match k.as_str() {
            "currency" => currency = v,
            "theme" => theme = v,
            _ => {}
        }
    }

    Ok(AppSettings { currency, theme })
}

pub fn set_setting(conn: &Connection, key: &str, value: &str) -> Result<AppSettings, String> {
    match key {
        "currency" | "theme" => {}
        _ => return Err(format!("Unsupported setting key: {key}")),
    }

    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err("Setting value cannot be empty.".to_string());
    }

    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, trimmed],
    )
    .map_err(|err| format!("Failed updating setting {key}: {err}"))?;

    get_settings(conn)
}

fn sum_between(conn: &Connection, start_date: &str, end_date: &str) -> Result<i64, String> {
    conn.query_row(
        "SELECT COALESCE(SUM(amount_minor), 0)
         FROM expenses
         WHERE spent_at >= ?1 AND spent_at <= ?2",
        params![start_date, end_date],
        |row| row.get(0),
    )
    .map_err(|err| err.to_string())
}

fn sum_all_time(conn: &Connection) -> Result<i64, String> {
    conn.query_row(
        "SELECT COALESCE(SUM(amount_minor), 0) FROM expenses",
        [],
        |row| row.get(0),
    )
    .map_err(|err| err.to_string())
}

pub fn list_recent_expenses(
    conn: &Connection,
    limit: i64,
) -> Result<Vec<ExpenseWithCategory>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT e.id, e.amount_minor, e.category_id,
                    c.name, c.icon, c.color,
                    e.note, e.spent_at, e.created_at
             FROM expenses e
             JOIN categories c ON c.id = e.category_id
             ORDER BY e.spent_at DESC, e.id DESC
             LIMIT ?1",
        )
        .map_err(|err| err.to_string())?;

    let rows = stmt
        .query_map(params![limit], |row| {
            Ok(ExpenseWithCategory {
                id: row.get(0)?,
                amount_minor: row.get(1)?,
                category_id: row.get(2)?,
                category_name: row.get(3)?,
                category_icon: row.get(4)?,
                category_color: row.get(5)?,
                note: row.get(6)?,
                spent_at: row.get(7)?,
                created_at: row.get(8)?,
            })
        })
        .map_err(|err| err.to_string())?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|err| err.to_string())
}

pub fn query_bootstrap(conn: &Connection) -> Result<BootstrapData, String> {
    let today = Local::now().date_naive();
    query_bootstrap_for_date(conn, today)
}

pub fn query_bootstrap_for_date(
    conn: &Connection,
    today: NaiveDate,
) -> Result<BootstrapData, String> {
    let today_str = today.format("%Y-%m-%d").to_string();
    let week_start = (today - Duration::days(6)).format("%Y-%m-%d").to_string();
    let month_start = today.format("%Y-%m-01").to_string();

    Ok(BootstrapData {
        categories: list_categories(conn)?,
        recent_expenses: list_recent_expenses(conn, 200)?,
        today_total_minor: sum_between(conn, &today_str, &today_str)?,
        week_total_minor: sum_between(conn, &week_start, &today_str)?,
        month_total_minor: sum_between(conn, &month_start, &today_str)?,
        all_time_total_minor: sum_all_time(conn)?,
        settings: get_settings(conn)?,
    })
}

pub fn insert_expense(
    conn: &Connection,
    input: NewExpenseInput,
) -> Result<ExpenseWithCategory, String> {
    if input.amount_minor <= 0 {
        return Err("Enter an amount greater than zero.".to_string());
    }

    let spent_date = match input.spent_at.as_deref().map(str::trim) {
        Some(raw) if !raw.is_empty() => NaiveDate::parse_from_str(raw, "%Y-%m-%d")
            .map_err(|_| "Date must be in YYYY-MM-DD format.".to_string())?,
        _ => Local::now().date_naive(),
    };
    let spent_at = spent_date.format("%Y-%m-%d").to_string();
    let note = input.note.unwrap_or_default().trim().to_string();
    let created_at = Local::now().to_rfc3339();

    let category_exists: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM categories WHERE id = ?1)",
            params![input.category_id],
            |row| row.get(0),
        )
        .map_err(|err| err.to_string())?;

    if !category_exists {
        return Err("Selected category does not exist.".to_string());
    }

    conn.execute(
        "INSERT INTO expenses (amount_minor, category_id, note, spent_at, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![input.amount_minor, input.category_id, note, spent_at, created_at],
    )
    .map_err(|err| format!("Failed saving expense: {err}"))?;

    let id = conn.last_insert_rowid();
    conn.query_row(
        "SELECT e.id, e.amount_minor, e.category_id,
                c.name, c.icon, c.color,
                e.note, e.spent_at, e.created_at
         FROM expenses e
         JOIN categories c ON c.id = e.category_id
         WHERE e.id = ?1",
        params![id],
        |row| {
            Ok(ExpenseWithCategory {
                id: row.get(0)?,
                amount_minor: row.get(1)?,
                category_id: row.get(2)?,
                category_name: row.get(3)?,
                category_icon: row.get(4)?,
                category_color: row.get(5)?,
                note: row.get(6)?,
                spent_at: row.get(7)?,
                created_at: row.get(8)?,
            })
        },
    )
    .map_err(|err| err.to_string())
}

pub fn remove_expense(conn: &Connection, expense_id: i64) -> Result<(), String> {
    let affected = conn
        .execute("DELETE FROM expenses WHERE id = ?1", params![expense_id])
        .map_err(|err| format!("Failed deleting expense: {err}"))?;

    if affected == 0 {
        return Err("Expense not found.".to_string());
    }
    Ok(())
}

pub fn insert_category(
    conn: &Connection,
    name: &str,
    icon: &str,
    color: &str,
) -> Result<Category, String> {
    let clean_name = name.trim();
    if clean_name.is_empty() {
        return Err("Category name cannot be empty.".to_string());
    }
    if clean_name.len() > 28 {
        return Err("Category name must be 28 characters or fewer.".to_string());
    }

    let clean_icon = if icon.trim().is_empty() {
        "tag"
    } else {
        icon.trim()
    };
    let clean_color = if color.trim().is_empty() {
        "#0F7B55"
    } else {
        color.trim()
    };

    let next_order: i64 = conn
        .query_row(
            "SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories",
            [],
            |row| row.get(0),
        )
        .map_err(|err| err.to_string())?;

    conn.execute(
        "INSERT INTO categories (name, icon, color, sort_order, is_default)
         VALUES (?1, ?2, ?3, ?4, 0)",
        params![clean_name, clean_icon, clean_color, next_order],
    )
    .map_err(|err| {
        if err.to_string().contains("UNIQUE") {
            format!("A category named \"{clean_name}\" already exists.")
        } else {
            format!("Failed creating category: {err}")
        }
    })?;

    let id = conn.last_insert_rowid();
    Ok(Category {
        id,
        name: clean_name.to_string(),
        icon: clean_icon.to_string(),
        color: clean_color.to_string(),
        sort_order: next_order,
        is_default: false,
    })
}

pub fn remove_category(conn: &Connection, category_id: i64) -> Result<(), String> {
    let total_categories: i64 = conn
        .query_row("SELECT COUNT(*) FROM categories", [], |row| row.get(0))
        .map_err(|err| err.to_string())?;
    if total_categories <= 1 {
        return Err("Keep at least one category in Minto.".to_string());
    }

    let used_count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM expenses WHERE category_id = ?1",
            params![category_id],
            |row| row.get(0),
        )
        .map_err(|err| err.to_string())?;
    if used_count > 0 {
        return Err(format!(
            "Cannot delete this category because {used_count} expense(s) use it."
        ));
    }

    let affected = conn
        .execute("DELETE FROM categories WHERE id = ?1", params![category_id])
        .map_err(|err| format!("Failed deleting category: {err}"))?;
    if affected == 0 {
        return Err("Category not found.".to_string());
    }
    Ok(())
}

pub fn query_analytics(conn: &Connection, period: &str) -> Result<AnalyticsData, String> {
    let today = Local::now().date_naive();
    query_analytics_for_date(conn, period, today)
}

pub fn query_analytics_for_date(
    conn: &Connection,
    period: &str,
    today: NaiveDate,
) -> Result<AnalyticsData, String> {
    let normalized = match period {
        "daily" | "weekly" | "monthly" => period,
        _ => return Err(format!("Unsupported analytics period: {period}")),
    };

    let (summary_start, trend_days) = match normalized {
        "daily" => (today, 7_i64),
        "weekly" => (today - Duration::days(6), 7_i64),
        "monthly" => (today - Duration::days(29), 30_i64),
        _ => unreachable!(),
    };

    let summary_start_str = summary_start.format("%Y-%m-%d").to_string();
    let today_str = today.format("%Y-%m-%d").to_string();
    let week_start_str = (today - Duration::days(6)).format("%Y-%m-%d").to_string();
    let month_start_str = today.format("%Y-%m-01").to_string();

    let (total_minor, expense_count): (i64, i64) = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_minor), 0), COUNT(*)
             FROM expenses
             WHERE spent_at >= ?1 AND spent_at <= ?2",
            params![summary_start_str, today_str],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|err| err.to_string())?;

    // Category breakdown for the selected period
    let mut cat_stmt = conn
        .prepare(
            "SELECT c.id, c.name, c.icon, c.color,
                    SUM(e.amount_minor) AS total_minor,
                    COUNT(e.id) AS expense_count
             FROM expenses e
             JOIN categories c ON c.id = e.category_id
             WHERE e.spent_at >= ?1 AND e.spent_at <= ?2
             GROUP BY c.id
             ORDER BY total_minor DESC, c.sort_order ASC",
        )
        .map_err(|err| err.to_string())?;

    let cat_rows = cat_stmt
        .query_map(params![summary_start_str, today_str], |row| {
            let cat_total: i64 = row.get(4)?;
            let percentage = if total_minor > 0 {
                ((cat_total as f64 / total_minor as f64) * 1000.0).round() / 10.0
            } else {
                0.0
            };
            Ok(CategorySpend {
                category_id: row.get(0)?,
                category_name: row.get(1)?,
                category_icon: row.get(2)?,
                category_color: row.get(3)?,
                total_minor: cat_total,
                expense_count: row.get(5)?,
                percentage,
            })
        })
        .map_err(|err| err.to_string())?;

    let by_category = cat_rows
        .collect::<Result<Vec<_>, _>>()
        .map_err(|err| err.to_string())?;

    // Daily trend series across `trend_days` ending at `today`
    let trend_start = today - Duration::days(trend_days - 1);
    let trend_start_str = trend_start.format("%Y-%m-%d").to_string();

    let mut trend_stmt = conn
        .prepare(
            "SELECT spent_at, category_id, SUM(amount_minor)
             FROM expenses
             WHERE spent_at >= ?1 AND spent_at <= ?2
             GROUP BY spent_at, category_id",
        )
        .map_err(|err| err.to_string())?;

    let mut totals_by_day: HashMap<String, i64> = HashMap::new();
    let mut cat_totals_by_day: HashMap<String, HashMap<i64, i64>> = HashMap::new();
    let trend_rows = trend_stmt
        .query_map(params![trend_start_str, today_str], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, i64>(1)?,
                row.get::<_, i64>(2)?,
            ))
        })
        .map_err(|err| err.to_string())?;

    for row in trend_rows {
        let (date_key, cat_id, cat_day_sum) = row.map_err(|err| err.to_string())?;
        *totals_by_day.entry(date_key.clone()).or_insert(0) += cat_day_sum;
        cat_totals_by_day
            .entry(date_key)
            .or_default()
            .insert(cat_id, cat_day_sum);
    }

    let mut trend = Vec::with_capacity(trend_days as usize);
    for offset in 0..trend_days {
        let day = trend_start + Duration::days(offset);
        let date_str = day.format("%Y-%m-%d").to_string();
        let label = if trend_days <= 7 {
            day.format("%a").to_string()
        } else {
            day.format("%d %b").to_string()
        };
        let day_total = totals_by_day.get(&date_str).copied().unwrap_or(0);
        let day_by_cat = cat_totals_by_day.remove(&date_str).unwrap_or_default();
        trend.push(TrendPoint {
            date: date_str,
            label,
            total_minor: day_total,
            by_category: day_by_cat,
        });
    }

    Ok(AnalyticsData {
        period: normalized.to_string(),
        total_minor,
        expense_count,
        today_total_minor: sum_between(conn, &today_str, &today_str)?,
        week_total_minor: sum_between(conn, &week_start_str, &today_str)?,
        month_total_minor: sum_between(conn, &month_start_str, &today_str)?,
        all_time_total_minor: sum_all_time(conn)?,
        by_category,
        trend,
    })
}

pub fn export_backup(conn: &Connection) -> Result<String, String> {
    let settings = get_settings(conn)?;
    let categories = list_categories(conn)?;

    let mut stmt = conn
        .prepare(
            "SELECT id, amount_minor, category_id, note, spent_at, created_at
             FROM expenses
             ORDER BY id ASC",
        )
        .map_err(|err| err.to_string())?;

    let expenses = stmt
        .query_map([], |row| {
            Ok(RawExpenseRecord {
                id: row.get(0)?,
                amount_minor: row.get(1)?,
                category_id: row.get(2)?,
                note: row.get(3)?,
                spent_at: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|err| err.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|err| err.to_string())?;

    let payload = BackupPayload {
        version: 1,
        exported_at: Local::now().to_rfc3339(),
        settings,
        categories,
        expenses,
    };

    serde_json::to_string_pretty(&payload)
        .map_err(|err| format!("Failed serializing backup JSON: {err}"))
}

pub fn import_backup(conn: &mut Connection, json_str: &str) -> Result<ImportSummary, String> {
    let payload: BackupPayload = serde_json::from_str(json_str)
        .map_err(|err| format!("Invalid Minto backup file: {err}"))?;

    let tx = conn
        .transaction()
        .map_err(|err| format!("Failed starting import transaction: {err}"))?;

    tx.execute(
        "INSERT INTO settings (key, value) VALUES ('currency', ?1)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![payload.settings.currency.trim()],
    )
    .map_err(|err| err.to_string())?;

    tx.execute(
        "INSERT INTO settings (key, value) VALUES ('theme', ?1)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![payload.settings.theme.trim()],
    )
    .map_err(|err| err.to_string())?;

    // Map backup category IDs -> live DB category IDs by matching category name
    let mut id_map: HashMap<i64, i64> = HashMap::new();
    let mut categories_imported = 0_usize;

    for cat in &payload.categories {
        let existing_id: Option<i64> = tx
            .query_row(
                "SELECT id FROM categories WHERE name = ?1 COLLATE NOCASE",
                params![cat.name.trim()],
                |row| row.get(0),
            )
            .ok();

        let live_id = match existing_id {
            Some(id) => id,
            None => {
                tx.execute(
                    "INSERT INTO categories (name, icon, color, sort_order, is_default)
                     VALUES (?1, ?2, ?3, ?4, ?5)",
                    params![
                        cat.name.trim(),
                        cat.icon.trim(),
                        cat.color.trim(),
                        cat.sort_order,
                        i64::from(cat.is_default),
                    ],
                )
                .map_err(|err| format!("Failed importing category {}: {err}", cat.name))?;
                categories_imported += 1;
                tx.last_insert_rowid()
            }
        };

        id_map.insert(cat.id, live_id);
    }

    let fallback_category_id: i64 = tx
        .query_row(
            "SELECT id FROM categories ORDER BY sort_order ASC, id ASC LIMIT 1",
            [],
            |row| row.get(0),
        )
        .map_err(|err| err.to_string())?;

    let mut expenses_imported = 0_usize;
    for exp in &payload.expenses {
        if exp.amount_minor <= 0 {
            return Err("Backup contains an expense with a zero or negative amount.".to_string());
        }
        NaiveDate::parse_from_str(exp.spent_at.trim(), "%Y-%m-%d").map_err(|_| {
            format!(
                "Backup contains an invalid date ({}) — expected YYYY-MM-DD.",
                exp.spent_at
            )
        })?;

        let target_cat_id = id_map
            .get(&exp.category_id)
            .copied()
            .unwrap_or(fallback_category_id);

        tx.execute(
            "INSERT INTO expenses (amount_minor, category_id, note, spent_at, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                exp.amount_minor,
                target_cat_id,
                exp.note.trim(),
                exp.spent_at.trim(),
                exp.created_at.trim(),
            ],
        )
        .map_err(|err| format!("Failed importing expense: {err}"))?;
        expenses_imported += 1;
    }

    tx.commit()
        .map_err(|err| format!("Failed committing import transaction: {err}"))?;

    Ok(ImportSummary {
        categories_imported,
        expenses_imported,
    })
}

pub fn reset_all_data(conn: &mut Connection) -> Result<(), String> {
    let tx = conn
        .transaction()
        .map_err(|err| format!("Failed starting reset transaction: {err}"))?;

    tx.execute("DELETE FROM expenses", [])
        .map_err(|err| format!("Failed clearing expenses: {err}"))?;
    tx.execute("DELETE FROM categories", [])
        .map_err(|err| format!("Failed clearing categories: {err}"))?;

    for &(name, icon, color, order) in DEFAULT_CATEGORIES {
        tx.execute(
            "INSERT INTO categories (name, icon, color, sort_order, is_default)
             VALUES (?1, ?2, ?3, ?4, 1)",
            params![name, icon, color, order],
        )
        .map_err(|err| format!("Failed re-seeding category {name}: {err}"))?;
    }

    tx.commit()
        .map_err(|err| format!("Failed committing reset: {err}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup_memory_db() -> Connection {
        let conn = Connection::open_in_memory().expect("open in-memory sqlite");
        init_connection(&conn).expect("init schema and seed");
        conn
    }

    #[test]
    fn seeds_eight_default_categories_and_inr_settings() {
        let conn = setup_memory_db();
        let categories = list_categories(&conn).unwrap();
        assert_eq!(categories.len(), 8);
        assert_eq!(categories[0].name, "Food");
        assert_eq!(categories[7].name, "Other");

        let settings = get_settings(&conn).unwrap();
        assert_eq!(settings.currency, "INR");
        assert_eq!(settings.theme, "light");
    }

    #[test]
    fn inserts_expenses_in_minor_units_and_aggregates_analytics() {
        let conn = setup_memory_db();
        let categories = list_categories(&conn).unwrap();
        let food_id = categories[0].id;
        let transport_id = categories[1].id;

        let fixed_day = NaiveDate::from_ymd_opt(2026, 12, 27).unwrap();

        insert_expense(
            &conn,
            NewExpenseInput {
                amount_minor: 25_050, // ₹ 250.50
                category_id: food_id,
                note: Some("Masala dosa & filter coffee".to_string()),
                spent_at: Some("2026-12-27".to_string()),
            },
        )
        .unwrap();

        insert_expense(
            &conn,
            NewExpenseInput {
                amount_minor: 10_000, // ₹ 100.00
                category_id: transport_id,
                note: Some("Metro card".to_string()),
                spent_at: Some("2026-12-26".to_string()),
            },
        )
        .unwrap();

        let daily = query_analytics_for_date(&conn, "daily", fixed_day).unwrap();
        assert_eq!(daily.total_minor, 25_050);
        assert_eq!(daily.expense_count, 1);
        assert_eq!(daily.trend.len(), 7);
        assert_eq!(
            daily.trend.last().unwrap().by_category.get(&food_id).copied(),
            Some(25_050)
        );

        let weekly = query_analytics_for_date(&conn, "weekly", fixed_day).unwrap();
        assert_eq!(weekly.total_minor, 35_050);
        assert_eq!(weekly.by_category.len(), 2);
        assert_eq!(weekly.by_category[0].category_name, "Food");
    }

    #[test]
    fn blocks_deleting_category_with_expenses() {
        let conn = setup_memory_db();
        let custom = insert_category(&conn, "Coffee", "coffee", "#6B4F3B").unwrap();

        insert_expense(
            &conn,
            NewExpenseInput {
                amount_minor: 18_000,
                category_id: custom.id,
                note: None,
                spent_at: Some("2026-12-27".to_string()),
            },
        )
        .unwrap();

        let err = remove_category(&conn, custom.id).unwrap_err();
        assert!(err.contains("Cannot delete this category"));
    }

    #[test]
    fn export_reset_and_import_round_trip() {
        let mut conn = setup_memory_db();
        let custom = insert_category(&conn, "Books", "book-open", "#0F7B55").unwrap();
        set_setting(&conn, "currency", "USD").unwrap();

        insert_expense(
            &conn,
            NewExpenseInput {
                amount_minor: 1999,
                category_id: custom.id,
                note: Some("Rust Atomics and Locks".to_string()),
                spent_at: Some("2026-12-27".to_string()),
            },
        )
        .unwrap();

        let backup_json = export_backup(&conn).unwrap();

        reset_all_data(&mut conn).unwrap();
        assert_eq!(list_recent_expenses(&conn, 10).unwrap().len(), 0);
        assert_eq!(list_categories(&conn).unwrap().len(), 8);

        let summary = import_backup(&mut conn, &backup_json).unwrap();
        assert_eq!(summary.categories_imported, 1);
        assert_eq!(summary.expenses_imported, 1);

        let restored = list_recent_expenses(&conn, 10).unwrap();
        assert_eq!(restored.len(), 1);
        assert_eq!(restored[0].category_name, "Books");
        assert_eq!(restored[0].amount_minor, 1999);
    }
}
