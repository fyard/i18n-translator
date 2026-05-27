use tauri::State;
use sqlx::SqlitePool;
use crate::db::item::list_items_by_task;
use crate::db::task::get_task;
use crate::exporter::json::export_json;
use crate::exporter::markdown::export_markdown;
use crate::exporter::plaintext::export_plaintext;
use std::fs;
use std::collections::HashMap;

fn build_merged_json(translations: &[(String, String)], target_lang: &str) -> String {
    let mut map = serde_json::Map::new();
    map.insert("language".to_string(), serde_json::Value::String(target_lang.to_string()));
    let items: Vec<serde_json::Value> = translations
        .iter()
        .map(|(key, text)| {
            let mut obj = serde_json::Map::new();
            obj.insert("key".to_string(), serde_json::Value::String(key.clone()));
            obj.insert("value".to_string(), serde_json::Value::String(text.clone()));
            serde_json::Value::Object(obj)
        })
        .collect();
    map.insert("translations".to_string(), serde_json::Value::Array(items));
    serde_json::to_string_pretty(&serde_json::Value::Object(map)).unwrap_or_default()
}

#[tauri::command(rename_all = "snake_case")]
pub async fn export_task_cmd(
    pool: State<'_, SqlitePool>,
    task_id: String,
    output_dir: String,
    export_mode: String,
) -> Result<(), String> {
    eprintln!("[export] starting export: task_id={}, output_dir={}, export_mode={}", task_id, output_dir, export_mode);
    let task = get_task(&pool, &task_id).await.map_err(|e| e.to_string())?;
    eprintln!("[export] task loaded: name={}, file_format={}, input_mode={}", task.name, task.file_format, task.input_mode);
    let items = list_items_by_task(&pool, &task_id)
        .await
        .map_err(|e| e.to_string())?;
    eprintln!("[export] items loaded: {} total", items.len());

    let mut by_lang: HashMap<String, Vec<(String, String)>> = HashMap::new();
    for item in &items {
        if item.status != "reviewed" {
            continue;
        }
        by_lang
            .entry(item.target_lang.clone())
            .or_default()
            .push((item.key.clone(), item.translated_text.clone()));
    }
    eprintln!("[export] reviewed items grouped: {} languages", by_lang.len());

    if export_mode == "single" {
        // Single merged file
        let all_translations: Vec<(String, String)> = by_lang
            .iter()
            .flat_map(|(lang, items)| {
                items.iter().map(move |(key, text)| {
                    (format!("{}.{}", lang, key), text.clone())
                })
            })
            .collect();

        let filename = format!("{}/translations.{}", output_dir, task.file_format);
        let content = match task.file_format.as_str() {
            "json" => {
                let mut map = serde_json::Map::new();
                for (lang, items) in &by_lang {
                    let lang_map: serde_json::Map<String, serde_json::Value> = items
                        .iter()
                        .map(|(key, text)| (key.clone(), serde_json::Value::String(text.clone())))
                        .collect();
                    map.insert(lang.clone(), serde_json::Value::Object(lang_map));
                }
                serde_json::to_string_pretty(&serde_json::Value::Object(map))
                    .map_err(|e| format!("Serialize error: {}", e))?
            }
            "markdown" => export_markdown(&all_translations),
            "plaintext" => export_plaintext(&all_translations),
            _ => return Err(format!("Unknown format: {}", task.file_format)),
        };
        eprintln!("[export] single mode: writing to {}", filename);
        fs::write(&filename, content).map_err(|e| format!("Write error: {}", e))?;
    } else {
        // Split mode: one file per language
        let original_content = if task.input_mode == "file" {
            fs::read_to_string(&task.source_file_path)
                .map_err(|e| format!("Cannot read source file: {}", e))?
        } else {
            String::new()
        };

        for (lang, translations) in &by_lang {
            let filename = format!("{}/{}.{}", output_dir, lang, task.file_format);
            eprintln!("[export] split mode: lang={}, {} items, filename={}", lang, translations.len(), filename);
            for (i, (k, v)) in translations.iter().enumerate().take(3) {
                let preview: String = v.chars().take(80).collect();
                eprintln!("[export]   [{}] key={}, translated_text={}", i, k, preview);
            }
            let content = if task.input_mode == "file" {
                match task.file_format.as_str() {
                    "json" => export_json(&original_content, translations)?,
                    "markdown" => export_markdown(translations),
                    "plaintext" => export_plaintext(translations),
                    _ => return Err(format!("Unknown format: {}", task.file_format)),
                }
            } else {
                build_merged_json(translations, lang)
            };
            fs::write(&filename, content).map_err(|e| format!("Write error: {}", e))?;
        }
    }

    eprintln!("[export] export complete successfully");
    Ok(())
}