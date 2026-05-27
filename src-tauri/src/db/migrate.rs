use sqlx::SqlitePool;

/// Add a column if it doesn't already exist, using PRAGMA table_info
pub async fn migrate_add_column(
    pool: &SqlitePool,
    table: &str,
    column: &str,
    definition: &str,
) -> Result<(), sqlx::Error> {
    let rows = sqlx::query_scalar::<_, String>("SELECT name FROM pragma_table_info(?)")
        .bind(table)
        .fetch_all(pool)
        .await?;

    if !rows.iter().any(|c| c == column) {
        let sql = format!("ALTER TABLE {} ADD COLUMN {} {}", table, column, definition);
        sqlx::query(&sql).execute(pool).await?;
    }
    Ok(())
}
