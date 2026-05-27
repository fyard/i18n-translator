use tauri::State;
use sqlx::SqlitePool;
use crate::db::provider::{Provider, create_provider, list_providers, get_provider, update_provider, delete_provider};

#[tauri::command(rename_all = "snake_case")]
pub async fn create_provider_cmd(
    pool: State<'_, SqlitePool>,
    name: String,
    format: String,
    endpoint: String,
    model_name: String,
) -> Result<Provider, String> {
    let id = uuid::Uuid::new_v4().to_string();
    create_provider(&pool, &id, &name, &format, &endpoint, &model_name)
        .await
        .map_err(|e| e.to_string())?;
    get_provider(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn list_providers_cmd(pool: State<'_, SqlitePool>) -> Result<Vec<Provider>, String> {
    list_providers(&pool).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn update_provider_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
    name: String,
    format: String,
    endpoint: String,
    model_name: String,
) -> Result<Provider, String> {
    update_provider(&pool, &id, &name, &format, &endpoint, &model_name)
        .await
        .map_err(|e| e.to_string())?;
    get_provider(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn delete_provider_cmd(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    delete_provider(&pool, &id).await.map_err(|e| e.to_string())
}