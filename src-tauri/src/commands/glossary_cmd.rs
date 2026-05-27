use tauri::State;
use sqlx::SqlitePool;
use crate::db::glossary::{
    GlossaryEntry, create_entry, get_entry, list_entries_by_product, update_entry, delete_entry,
};

#[tauri::command(rename_all = "snake_case")]
pub async fn create_glossary_cmd(
    pool: State<'_, SqlitePool>,
    product_id: String,
    source_lang: String,
    source_text: String,
    target_lang: String,
    target_text: String,
) -> Result<GlossaryEntry, String> {
    let id = uuid::Uuid::new_v4().to_string();
    create_entry(
        &pool, &id, &product_id, &source_lang, &source_text, &target_lang, &target_text,
    )
    .await
    .map_err(|e| e.to_string())?;
    get_entry(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn list_glossary_cmd(
    pool: State<'_, SqlitePool>,
    product_id: String,
) -> Result<Vec<GlossaryEntry>, String> {
    list_entries_by_product(&pool, &product_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn update_glossary_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
    source_lang: String,
    source_text: String,
    target_lang: String,
    target_text: String,
) -> Result<GlossaryEntry, String> {
    update_entry(&pool, &id, &source_lang, &source_text, &target_lang, &target_text)
        .await
        .map_err(|e| e.to_string())?;
    get_entry(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn delete_glossary_cmd(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    delete_entry(&pool, &id).await.map_err(|e| e.to_string())
}