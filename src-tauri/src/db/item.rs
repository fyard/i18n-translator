use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Item {
    pub id: String,
    pub task_id: String,
    pub key: String,
    pub source_text: String,
    pub target_lang: String,
    pub translated_text: String,
    pub status: String,
    pub needs_retranslate: i32, // SQLite INTEGER, 0=false, 1=true
}

pub async fn create_item(
    pool: &SqlitePool,
    id: &str,
    task_id: &str,
    key: &str,
    source_text: &str,
    target_lang: &str,
    translated_text: &str,
    status: &str,
    needs_retranslate: i32,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        r#"INSERT INTO items (id, task_id, key, source_text, target_lang, translated_text, status, needs_retranslate)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)"#,
    )
    .bind(id)
    .bind(task_id)
    .bind(key)
    .bind(source_text)
    .bind(target_lang)
    .bind(translated_text)
    .bind(status)
    .bind(needs_retranslate)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn list_items_by_task(
    pool: &SqlitePool,
    task_id: &str,
) -> Result<Vec<Item>, sqlx::Error> {
    sqlx::query_as::<_, Item>(
        "SELECT id, task_id, key, source_text, target_lang, translated_text, status, needs_retranslate FROM items WHERE task_id = ?",
    )
    .bind(task_id)
    .fetch_all(pool)
    .await
}

pub async fn update_item_translation(
    pool: &SqlitePool,
    id: &str,
    translated_text: &str,
    status: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE items SET translated_text = ?, status = ? WHERE id = ?")
        .bind(translated_text)
        .bind(status)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn mark_needs_retranslate(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE items SET needs_retranslate = 1 WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn reset_items_for_task(pool: &SqlitePool, task_id: &str) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE items SET translated_text = '', status = 'pending', needs_retranslate = 0 WHERE task_id = ?",
    )
    .bind(task_id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn mark_reviewed(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE items SET status = 'reviewed' WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}