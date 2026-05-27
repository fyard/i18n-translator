use tauri::State;
use sqlx::SqlitePool;
use reqwest::Client;
use crate::db::provider::get_provider;
use crate::db::product::get_product;
use crate::db::task::get_task;
use crate::db::glossary::list_entries_by_product_and_langs;
use crate::db::item::{Item, list_items_by_task, update_item_translation};
use crate::llm::client::{LlmProviderConfig, translate};
use crate::llm::prompt::{GlossaryTerm, build_prompt};
use crate::commands::keychain_cmd::get_api_key_cached;

const MAX_RETRIES: u32 = 3;

async fn build_provider_config(pool: &SqlitePool, provider_id: &str) -> Result<LlmProviderConfig, String> {
    let provider = get_provider(pool, provider_id).await.map_err(|e| e.to_string())?;
    let api_key = get_api_key_cached(provider_id.to_string()).await?;
    Ok(LlmProviderConfig {
        format: provider.format,
        endpoint: provider.endpoint,
        model_name: provider.model_name,
        api_key,
    })
}

#[tauri::command(rename_all = "snake_case")]
pub async fn test_connection_cmd(
    http: State<'_, Client>,
    pool: State<'_, SqlitePool>,
    provider_id: String,
) -> Result<String, String> {
    let config = build_provider_config(&pool, &provider_id).await?;
    let result = translate(&http, &config, "Hello").await?;
    Ok(result.translated_text)
}

async fn translate_single_with_retry(http: &Client, config: &LlmProviderConfig, prompt: &str) -> Result<String, String> {
    let mut attempts = 0;
    loop {
        attempts += 1;
        let result = translate(http, config, prompt).await;
        match result {
            Ok(r) => return Ok(r.translated_text),
            Err(_e) if attempts < MAX_RETRIES => continue,
            Err(e) => return Err(format!("Translation failed after {} retries: {}", attempts, e)),
        }
    }
}

#[tauri::command(rename_all = "snake_case")]
pub async fn translate_item_cmd(
    http: State<'_, Client>,
    pool: State<'_, SqlitePool>,
    item_id: String,
    provider_id: String,
    product_id: String,
    source_lang: String,
    target_lang: String,
) -> Result<String, String> {
    let config = build_provider_config(&pool, &provider_id).await?;
    let product = get_product(&pool, &product_id).await.map_err(|e| e.to_string())?;
    let glossary_entries = list_entries_by_product_and_langs(
        &pool, &product_id, &source_lang, &target_lang,
    )
    .await
    .map_err(|e| e.to_string())?;
    let glossary: Vec<GlossaryTerm> = glossary_entries
        .iter()
        .map(|e| GlossaryTerm {
            source_text: e.source_text.clone(),
            target_text: e.target_text.clone(),
        })
        .collect();
    eprintln!(
        "[translate_item] glossary: product={}, {}→{}, {} terms",
        product_id, source_lang, target_lang, glossary.len()
    );
    for t in &glossary {
        eprintln!("[translate_item]   {} → {}", t.source_text, t.target_text);
    }
    let item: Item = sqlx::query_as::<_, Item>(
        "SELECT id, task_id, key, source_text, target_lang, translated_text, status, needs_retranslate FROM items WHERE id = ?",
    )
    .bind(&item_id)
    .fetch_one(&*pool)
    .await
    .map_err(|e| e.to_string())?;
    let task = get_task(&pool, &item.task_id).await.map_err(|e| e.to_string())?;
    let preserve_md = task.preserve_markdown == 1;
    let prompt = build_prompt(&target_lang, &glossary, &product.style_guide, &item.source_text, preserve_md, None);
    eprintln!("[translate_item] prompt length: {} chars", prompt.len());
    let translated_text = translate_single_with_retry(&http, &config, &prompt).await?;
    update_item_translation(&pool, &item_id, &translated_text, "translated")
        .await
        .map_err(|e| e.to_string())?;
    Ok(translated_text)
}

#[tauri::command(rename_all = "snake_case")]
pub async fn translate_batch_cmd(
    http: State<'_, Client>,
    pool: State<'_, SqlitePool>,
    task_id: String,
    provider_id: String,
    product_id: String,
    source_lang: String,
) -> Result<(), String> {
    let config = build_provider_config(&pool, &provider_id).await?;
    let product = get_product(&pool, &product_id).await.map_err(|e| e.to_string())?;
    let task = get_task(&pool, &task_id).await.map_err(|e| e.to_string())?;
    let preserve_md = task.preserve_markdown == 1;
    let items = list_items_by_task(&pool, &task_id).await.map_err(|e| e.to_string())?;
    let pending_items: Vec<&Item> = items
        .iter()
        .filter(|i| i.status == "pending" || i.needs_retranslate == 1)
        .collect();

    for item in &pending_items {
        let glossary_entries = list_entries_by_product_and_langs(
            &pool, &product_id, &source_lang, &item.target_lang,
        )
        .await
        .map_err(|e| e.to_string())?;
        let glossary: Vec<GlossaryTerm> = glossary_entries
            .iter()
            .map(|e| GlossaryTerm {
                source_text: e.source_text.clone(),
                target_text: e.target_text.clone(),
            })
            .collect();
        let prompt = build_prompt(&item.target_lang, &glossary, &product.style_guide, &item.source_text, preserve_md, None);
        let result = translate_single_with_retry(&http, &config, &prompt).await;
        match result {
            Ok(translated_text) => {
                update_item_translation(&pool, &item.id, &translated_text, "translated")
                    .await
                    .map_err(|e| e.to_string())?;
            }
            Err(_) => {
                update_item_translation(&pool, &item.id, "", "rejected")
                    .await
                    .map_err(|e| e.to_string())?;
            }
        }
    }
    Ok(())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn retranslate_item_cmd(
    http: State<'_, Client>,
    pool: State<'_, SqlitePool>,
    item_id: String,
    provider_id: String,
    product_id: String,
    source_lang: String,
    target_lang: String,
    requirements: String,
    fragment_mode: bool,
) -> Result<String, String> {
    let config = build_provider_config(&pool, &provider_id).await?;
    let product = get_product(&pool, &product_id).await.map_err(|e| e.to_string())?;
    let glossary_entries = list_entries_by_product_and_langs(
        &pool, &product_id, &source_lang, &target_lang,
    )
    .await
    .map_err(|e| e.to_string())?;
    let glossary: Vec<GlossaryTerm> = glossary_entries
        .iter()
        .map(|e| GlossaryTerm {
            source_text: e.source_text.clone(),
            target_text: e.target_text.clone(),
        })
        .collect();
    let item: Item = sqlx::query_as::<_, Item>(
        "SELECT id, task_id, key, source_text, target_lang, translated_text, status, needs_retranslate FROM items WHERE id = ?",
    )
    .bind(&item_id)
    .fetch_one(&*pool)
    .await
    .map_err(|e| e.to_string())?;
    let task = get_task(&pool, &item.task_id).await.map_err(|e| e.to_string())?;
    let preserve_md = task.preserve_markdown == 1;

    let source_for_prompt = if fragment_mode {
        &item.source_text
    } else {
        &item.source_text
    };

    let req = if requirements.is_empty() { None } else { Some(requirements.as_str()) };
    let prompt = build_prompt(&target_lang, &glossary, &product.style_guide, source_for_prompt, preserve_md, req);
    let translated_text = translate_single_with_retry(&http, &config, &prompt).await?;
    update_item_translation(&pool, &item_id, &translated_text, "translated")
        .await
        .map_err(|e| e.to_string())?;
    Ok(translated_text)
}