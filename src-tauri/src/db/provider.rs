use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Provider {
    pub id: String,
    pub name: String,
    pub format: String,
    pub endpoint: String,
    pub model_name: String,
}

pub async fn create_provider(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    format: &str,
    endpoint: &str,
    model_name: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO providers (id, name, format, endpoint, model_name) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(id)
    .bind(name)
    .bind(format)
    .bind(endpoint)
    .bind(model_name)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn list_providers(pool: &SqlitePool) -> Result<Vec<Provider>, sqlx::Error> {
    sqlx::query_as::<_, Provider>("SELECT id, name, format, endpoint, model_name FROM providers")
        .fetch_all(pool)
        .await
}

pub async fn get_provider(pool: &SqlitePool, id: &str) -> Result<Provider, sqlx::Error> {
    sqlx::query_as::<_, Provider>(
        "SELECT id, name, format, endpoint, model_name FROM providers WHERE id = ?",
    )
    .bind(id)
    .fetch_one(pool)
    .await
}

pub async fn update_provider(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    format: &str,
    endpoint: &str,
    model_name: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE providers SET name = ?, format = ?, endpoint = ?, model_name = ? WHERE id = ?",
    )
    .bind(name)
    .bind(format)
    .bind(endpoint)
    .bind(model_name)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_provider(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM providers WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}