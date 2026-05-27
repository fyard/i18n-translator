use tauri::State;
use sqlx::SqlitePool;
use crate::db::task::{Task, create_task, get_task, update_task_status, update_task, delete_task, list_tasks_by_product, list_all_tasks};

#[tauri::command(rename_all = "snake_case")]
pub async fn create_task_cmd(
    pool: State<'_, SqlitePool>,
    name: String,
    product_id: String,
    provider_id: String,
    source_lang: String,
    source_file_path: String,
    file_format: String,
    input_mode: String,
    export_mode: String,
    source_data: String,
    preserve_markdown: i32,
) -> Result<Task, String> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let status = "draft";
    create_task(
        &pool, &id, &name, &product_id, &provider_id, &source_lang,
        &source_file_path, &file_format, status, &now, &now,
        &input_mode, &export_mode, &source_data, preserve_markdown,
    )
    .await
    .map_err(|e| e.to_string())?;
    get_task(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn get_task_cmd(pool: State<'_, SqlitePool>, id: String) -> Result<Task, String> {
    get_task(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn update_task_status_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
    status: String,
) -> Result<Task, String> {
    let now = chrono::Utc::now().to_rfc3339();
    update_task_status(&pool, &id, &status, &now)
        .await
        .map_err(|e| e.to_string())?;
    get_task(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn update_task_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
    name: String,
    product_id: String,
    provider_id: String,
    source_lang: String,
    source_file_path: String,
    file_format: String,
    input_mode: String,
    export_mode: String,
    source_data: String,
    preserve_markdown: i32,
) -> Result<Task, String> {
    let now = chrono::Utc::now().to_rfc3339();
    update_task(
        &pool, &id, &name, &product_id, &provider_id, &source_lang,
        &source_file_path, &file_format, &input_mode, &export_mode,
        &source_data, preserve_markdown, &now,
    )
    .await
    .map_err(|e| e.to_string())?;
    get_task(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn delete_task_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
) -> Result<(), String> {
    delete_task(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn list_tasks_cmd(
    pool: State<'_, SqlitePool>,
    product_id: String,
) -> Result<Vec<Task>, String> {
    list_tasks_by_product(&pool, &product_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn list_all_tasks_cmd(
    pool: State<'_, SqlitePool>,
) -> Result<Vec<Task>, String> {
    list_all_tasks(&pool)
        .await
        .map_err(|e| e.to_string())
}
