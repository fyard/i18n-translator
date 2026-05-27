use tauri::State;
use sqlx::SqlitePool;
use crate::db::product::{Product, create_product, list_products, get_product, update_product, delete_product};

#[tauri::command(rename_all = "snake_case")]
pub async fn create_product_cmd(
    pool: State<'_, SqlitePool>,
    name: String,
    description: String,
    languages: String,
    style_guide: String,
    source_lang: String,
) -> Result<Product, String> {
    let id = uuid::Uuid::new_v4().to_string();
    create_product(&pool, &id, &name, &description, &languages, &style_guide, &source_lang)
        .await
        .map_err(|e| e.to_string())?;
    get_product(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn list_products_cmd(pool: State<'_, SqlitePool>) -> Result<Vec<Product>, String> {
    list_products(&pool).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn update_product_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
    name: String,
    description: String,
    languages: String,
    style_guide: String,
    source_lang: String,
) -> Result<Product, String> {
    update_product(&pool, &id, &name, &description, &languages, &style_guide, &source_lang)
        .await
        .map_err(|e| e.to_string())?;
    get_product(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn delete_product_cmd(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    delete_product(&pool, &id).await.map_err(|e| e.to_string())
}