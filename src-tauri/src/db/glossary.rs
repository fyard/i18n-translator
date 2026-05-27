use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct GlossaryEntry {
    pub id: String,
    pub product_id: String,
    pub source_lang: String,
    pub source_text: String,
    pub target_lang: String,
    pub target_text: String,
}

pub async fn create_entry(
    pool: &SqlitePool,
    id: &str,
    product_id: &str,
    source_lang: &str,
    source_text: &str,
    target_lang: &str,
    target_text: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO glossary_entries (id, product_id, source_lang, source_text, target_lang, target_text) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(id)
    .bind(product_id)
    .bind(source_lang)
    .bind(source_text)
    .bind(target_lang)
    .bind(target_text)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn get_entry(pool: &SqlitePool, id: &str) -> Result<GlossaryEntry, sqlx::Error> {
    sqlx::query_as::<_, GlossaryEntry>(
        "SELECT id, product_id, source_lang, source_text, target_lang, target_text FROM glossary_entries WHERE id = ?",
    )
    .bind(id)
    .fetch_one(pool)
    .await
}

pub async fn list_entries_by_product(
    pool: &SqlitePool,
    product_id: &str,
) -> Result<Vec<GlossaryEntry>, sqlx::Error> {
    sqlx::query_as::<_, GlossaryEntry>(
        "SELECT id, product_id, source_lang, source_text, target_lang, target_text FROM glossary_entries WHERE product_id = ?",
    )
    .bind(product_id)
    .fetch_all(pool)
    .await
}

pub async fn list_entries_by_product_and_langs(
    pool: &SqlitePool,
    product_id: &str,
    source_lang: &str,
    target_lang: &str,
) -> Result<Vec<GlossaryEntry>, sqlx::Error> {
    sqlx::query_as::<_, GlossaryEntry>(
        "SELECT id, product_id, source_lang, source_text, target_lang, target_text FROM glossary_entries WHERE product_id = ? AND source_lang = ? AND target_lang = ?",
    )
    .bind(product_id)
    .bind(source_lang)
    .bind(target_lang)
    .fetch_all(pool)
    .await
}

pub async fn update_entry(
    pool: &SqlitePool,
    id: &str,
    source_lang: &str,
    source_text: &str,
    target_lang: &str,
    target_text: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE glossary_entries SET source_lang = ?, source_text = ?, target_lang = ?, target_text = ? WHERE id = ?",
    )
    .bind(source_lang)
    .bind(source_text)
    .bind(target_lang)
    .bind(target_text)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_entry(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM glossary_entries WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}