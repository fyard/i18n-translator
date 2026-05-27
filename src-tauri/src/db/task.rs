use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

const TASK_COLS: &str = "id, name, product_id, provider_id, source_lang, source_file_path, file_format, status, created_at, updated_at, input_mode, export_mode, source_data, preserve_markdown";

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Task {
    pub id: String,
    pub name: String,
    pub product_id: String,
    pub provider_id: String,
    pub source_lang: String,
    pub source_file_path: String,
    pub file_format: String,
    pub status: String,
    pub created_at: String,
    pub updated_at: String,
    pub input_mode: String,
    pub export_mode: String,
    pub source_data: String,
    pub preserve_markdown: i32,
}

pub async fn create_task(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    product_id: &str,
    provider_id: &str,
    source_lang: &str,
    source_file_path: &str,
    file_format: &str,
    status: &str,
    created_at: &str,
    updated_at: &str,
    input_mode: &str,
    export_mode: &str,
    source_data: &str,
    preserve_markdown: i32,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        r#"INSERT INTO tasks (id, name, product_id, provider_id, source_lang, source_file_path, file_format, status, created_at, updated_at, input_mode, export_mode, source_data, preserve_markdown)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"#,
    )
    .bind(id)
    .bind(name)
    .bind(product_id)
    .bind(provider_id)
    .bind(source_lang)
    .bind(source_file_path)
    .bind(file_format)
    .bind(status)
    .bind(created_at)
    .bind(updated_at)
    .bind(input_mode)
    .bind(export_mode)
    .bind(source_data)
    .bind(preserve_markdown)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn get_task(pool: &SqlitePool, id: &str) -> Result<Task, sqlx::Error> {
    sqlx::query_as::<_, Task>(
        &format!("SELECT {} FROM tasks WHERE id = ?", TASK_COLS),
    )
    .bind(id)
    .fetch_one(pool)
    .await
}

pub async fn update_task_status(
    pool: &SqlitePool,
    id: &str,
    status: &str,
    updated_at: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?")
        .bind(status)
        .bind(updated_at)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn update_task(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    product_id: &str,
    provider_id: &str,
    source_lang: &str,
    source_file_path: &str,
    file_format: &str,
    input_mode: &str,
    export_mode: &str,
    source_data: &str,
    preserve_markdown: i32,
    updated_at: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE tasks SET name=?, product_id=?, provider_id=?, source_lang=?, source_file_path=?, file_format=?, input_mode=?, export_mode=?, source_data=?, preserve_markdown=?, updated_at=? WHERE id=?"
    )
    .bind(name)
    .bind(product_id)
    .bind(provider_id)
    .bind(source_lang)
    .bind(source_file_path)
    .bind(file_format)
    .bind(input_mode)
    .bind(export_mode)
    .bind(source_data)
    .bind(preserve_markdown)
    .bind(updated_at)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_task(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM tasks WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn list_tasks_by_product(
    pool: &SqlitePool,
    product_id: &str,
) -> Result<Vec<Task>, sqlx::Error> {
    sqlx::query_as::<_, Task>(
        &format!("SELECT {} FROM tasks WHERE product_id = ?", TASK_COLS),
    )
    .bind(product_id)
    .fetch_all(pool)
    .await
}

pub async fn list_all_tasks(
    pool: &SqlitePool,
) -> Result<Vec<Task>, sqlx::Error> {
    sqlx::query_as::<_, Task>(
        &format!("SELECT {} FROM tasks ORDER BY created_at DESC", TASK_COLS),
    )
    .fetch_all(pool)
    .await
}