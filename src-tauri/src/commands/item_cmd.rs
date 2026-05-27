use tauri::State;
use sqlx::SqlitePool;
use crate::db::item::{
    Item, create_item, list_items_by_task, update_item_translation, mark_needs_retranslate,
    mark_reviewed, reset_items_for_task,
};
use crate::db::task::get_task;
use crate::db::product::get_product;
use crate::parser::{json, markdown, plaintext, manual};

#[tauri::command(rename_all = "snake_case")]
pub async fn create_item_cmd(
    pool: State<'_, SqlitePool>,
    task_id: String,
    key: String,
    source_text: String,
    target_lang: String,
    translated_text: String,
    status: String,
    needs_retranslate: i32,
) -> Result<Item, String> {
    let id = uuid::Uuid::new_v4().to_string();
    create_item(
        &pool, &id, &task_id, &key, &source_text,
        &target_lang, &translated_text, &status, needs_retranslate,
    )
    .await
    .map_err(|e| e.to_string())?;
    sqlx::query_as::<_, Item>(
        "SELECT id, task_id, key, source_text, target_lang, translated_text, status, needs_retranslate FROM items WHERE id = ?",
    )
    .bind(&id)
    .fetch_one(&*pool)
    .await
    .map_err(|e| e.to_string())
}

/// Check if a parsed item key should be included based on selected fields.
/// selected_fields may contain paths like "auth.title" or aggregate patterns like "items[*].name".
fn is_field_selected(parsed_key: &str, selected_fields: &[String]) -> bool {
    if selected_fields.is_empty() {
        return true;
    }
    for field in selected_fields {
        if parsed_key == field.as_str() {
            return true;
        }
        // Handle array aggregate: "menu.items[*].name" should match "menu.0.name"
        if field.contains("[*]") {
            // Normalize the selected field: remove "items[*]" segments entirely
            let pattern_normalized = field
                .replace(".items[*].", ".")
                .replace("items[*].", "")
                .replace(".items[*]", "");
            // Normalize the parsed key: drop purely-numeric segments (array indices)
            let key_normalized = drop_numeric_segments(parsed_key);
            if key_normalized == pattern_normalized {
                return true;
            }
        }
        // Check if parsed_key starts with field (for nested selection)
        if parsed_key.starts_with(&format!("{}.", field)) {
            return true;
        }
    }
    false
}

fn drop_numeric_segments(key: &str) -> String {
    let parts: Vec<&str> = key
        .split('.')
        .filter(|p| !p.chars().all(|c| c.is_ascii_digit()))
        .collect();
    parts.join(".")
}

#[tauri::command(rename_all = "snake_case")]
pub async fn parse_and_create_items_cmd(
    pool: State<'_, SqlitePool>,
    task_id: String,
    selected_fields: Vec<String>,
) -> Result<Vec<Item>, String> {
    let task = get_task(&pool, &task_id).await.map_err(|e| e.to_string())?;
    let product = get_product(&pool, &task.product_id).await.map_err(|e| e.to_string())?;

    let target_langs: Vec<String> = serde_json::from_str(&product.languages)
        .unwrap_or_default();
    let target_langs: Vec<String> = target_langs
        .into_iter()
        .filter(|l| l != &task.source_lang)
        .collect();

    if target_langs.is_empty() {
        return Err("No target languages configured for this product".to_string());
    }

    // Delete existing items before re-parsing (prevents duplicates on edit)
    sqlx::query("DELETE FROM items WHERE task_id = ?")
        .bind(&task_id)
        .execute(&*pool)
        .await
        .map_err(|e| e.to_string())?;

    let parsed_items = if task.input_mode == "manual" {
        manual::parse_manual(&task.source_data)?
    } else {
        let content = std::fs::read_to_string(&task.source_file_path)
            .map_err(|e| format!("Failed to read source file: {}", e))?;
        match task.file_format.as_str() {
            "json" => json::parse_json(&content)?,
            "markdown" => markdown::parse_markdown(&content)?,
            "plaintext" => plaintext::parse_plaintext(&content)?,
            _ => return Err(format!("Unsupported file format: {}", task.file_format)),
        }
    };

    // Filter by selected fields
    let filtered_items: Vec<_> = parsed_items
        .iter()
        .filter(|item| is_field_selected(&item.key, &selected_fields))
        .collect();

    if filtered_items.is_empty() {
        return Err(format!(
            "No matching fields found. Checked {} fields, but none matched the {} selected field(s).",
            parsed_items.len(),
            selected_fields.len()
        ));
    }

    let mut created = Vec::new();
    for parsed in &filtered_items {
        for lang in &target_langs {
            let id = uuid::Uuid::new_v4().to_string();
            create_item(
                &pool, &id, &task_id, &parsed.key, &parsed.source_text,
                lang, "", "pending", 0,
            )
            .await
            .map_err(|e| e.to_string())?;
            created.push(Item {
                id,
                task_id: task_id.clone(),
                key: parsed.key.clone(),
                source_text: parsed.source_text.clone(),
                target_lang: lang.clone(),
                translated_text: String::new(),
                status: "pending".to_string(),
                needs_retranslate: 0,
            });
        }
    }

    // Update task status to translating
    let now = chrono::Utc::now().to_rfc3339();
    crate::db::task::update_task_status(&pool, &task_id, "translating", &now)
        .await
        .map_err(|e| e.to_string())?;

    Ok(created)
}

#[tauri::command(rename_all = "snake_case")]
pub async fn list_items_cmd(
    pool: State<'_, SqlitePool>,
    task_id: String,
) -> Result<Vec<Item>, String> {
    list_items_by_task(&pool, &task_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn update_item_cmd(
    pool: State<'_, SqlitePool>,
    id: String,
    translated_text: String,
    status: String,
) -> Result<Item, String> {
    update_item_translation(&pool, &id, &translated_text, &status)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query_as::<_, Item>(
        "SELECT id, task_id, key, source_text, target_lang, translated_text, status, needs_retranslate FROM items WHERE id = ?",
    )
    .bind(&id)
    .fetch_one(&*pool)
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn mark_retranslate_cmd(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    mark_needs_retranslate(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn mark_reviewed_cmd(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    mark_reviewed(&pool, &id).await.map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn reset_items_cmd(pool: State<'_, SqlitePool>, task_id: String) -> Result<(), String> {
    reset_items_for_task(&pool, &task_id).await.map_err(|e| e.to_string())
}
