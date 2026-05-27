use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Product {
    pub id: String,
    pub name: String,
    pub description: String,
    pub languages: String, // JSON string, parsed on frontend
    pub style_guide: String,
    pub source_lang: String,
}

pub async fn create_product(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    description: &str,
    languages: &str,
    style_guide: &str,
    source_lang: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO products (id, name, description, languages, style_guide, source_lang) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(id)
    .bind(name)
    .bind(description)
    .bind(languages)
    .bind(style_guide)
    .bind(source_lang)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn list_products(pool: &SqlitePool) -> Result<Vec<Product>, sqlx::Error> {
    sqlx::query_as::<_, Product>(
        "SELECT id, name, description, languages, style_guide, source_lang FROM products",
    )
    .fetch_all(pool)
    .await
}

pub async fn get_product(pool: &SqlitePool, id: &str) -> Result<Product, sqlx::Error> {
    sqlx::query_as::<_, Product>(
        "SELECT id, name, description, languages, style_guide, source_lang FROM products WHERE id = ?",
    )
    .bind(id)
    .fetch_one(pool)
    .await
}

pub async fn update_product(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    description: &str,
    languages: &str,
    style_guide: &str,
    source_lang: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE products SET name = ?, description = ?, languages = ?, style_guide = ?, source_lang = ? WHERE id = ?",
    )
    .bind(name)
    .bind(description)
    .bind(languages)
    .bind(style_guide)
    .bind(source_lang)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_product(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM products WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}