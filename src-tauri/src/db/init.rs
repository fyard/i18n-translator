use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::path::Path;
use crate::db::migrate::migrate_add_column;

pub async fn init_db(db_path: &Path) -> Result<SqlitePool, sqlx::Error> {
    // Create the file if it doesn't exist
    if !db_path.exists() {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent).ok();
        }
        std::fs::File::create(db_path).ok();
    }

    let options = SqliteConnectOptions::new()
        .filename(db_path)
        .create_if_missing(true)
        .journal_mode(sqlx::sqlite::SqliteJournalMode::Wal)
        .foreign_keys(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(options)
        .await?;

    // Create all tables
    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS providers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            format TEXT NOT NULL CHECK(format IN ('openai', 'anthropic')),
            endpoint TEXT NOT NULL,
            model_name TEXT NOT NULL
        );
        "#,
    )
    .execute(&pool)
    .await?;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            languages TEXT NOT NULL DEFAULT '[]',
            style_guide TEXT NOT NULL DEFAULT ''
        );
        "#,
    )
    .execute(&pool)
    .await?;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS glossary_entries (
            id TEXT PRIMARY KEY,
            product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
            source_lang TEXT NOT NULL,
            source_text TEXT NOT NULL,
            target_lang TEXT NOT NULL,
            target_text TEXT NOT NULL
        );
        "#,
    )
    .execute(&pool)
    .await?;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
            provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
            source_lang TEXT NOT NULL,
            source_file_path TEXT NOT NULL,
            file_format TEXT NOT NULL CHECK(file_format IN ('json', 'markdown', 'plaintext')),
            status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'translating', 'reviewing', 'completed')),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        "#,
    )
    .execute(&pool)
    .await?;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS items (
            id TEXT PRIMARY KEY,
            task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            key TEXT NOT NULL,
            source_text TEXT NOT NULL,
            target_lang TEXT NOT NULL,
            translated_text TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'translated', 'reviewed', 'rejected')),
            needs_retranslate INTEGER NOT NULL DEFAULT 0
        );
        "#,
    )
    .execute(&pool)
    .await?;

    // Migrations — additive columns for redesign
    migrate_add_column(&pool, "products", "source_lang", "TEXT NOT NULL DEFAULT 'zh-Hans'").await?;
    migrate_add_column(&pool, "tasks", "input_mode", "TEXT NOT NULL DEFAULT 'file'").await?;
    migrate_add_column(&pool, "tasks", "export_mode", "TEXT NOT NULL DEFAULT 'single'").await?;
    migrate_add_column(&pool, "tasks", "source_data", "TEXT NOT NULL DEFAULT ''").await?;
    migrate_add_column(&pool, "tasks", "preserve_markdown", "INTEGER NOT NULL DEFAULT 0").await?;
    migrate_add_column(&pool, "tasks", "name", "TEXT NOT NULL DEFAULT ''").await?;

    Ok(pool)
}