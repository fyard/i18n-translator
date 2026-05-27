pub mod db;
pub mod exporter;
pub mod llm;
pub mod parser;
pub mod commands;

use sqlx::SqlitePool;
use reqwest::Client;
use tauri::Manager;
use commands::provider_cmd::*;
use commands::product_cmd::*;
use commands::glossary_cmd::*;
use commands::task_cmd::*;
use commands::item_cmd::*;
use commands::llm_cmd::*;
use commands::export_cmd::*;
use commands::keychain_cmd::*;
use commands::fs_cmd::*;

async fn setup_db(app: &tauri::App) -> Result<SqlitePool, Box<dyn std::error::Error>> {
    let app_dir = app.path().app_data_dir()?;
    let db_path = app_dir.join("i18n_translator.sqlite");
    db::init::init_db(&db_path).await.map_err(|e| Box::new(e) as Box<dyn std::error::Error>)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .plugin(tauri_plugin_keychain::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let pool = tauri::async_runtime::block_on(setup_db(app))?;
            let http = Client::new();
            app.manage(pool);
            app.manage(http);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            create_provider_cmd, list_providers_cmd, update_provider_cmd, delete_provider_cmd,
            create_product_cmd, list_products_cmd, update_product_cmd, delete_product_cmd,
            create_glossary_cmd, list_glossary_cmd, update_glossary_cmd, delete_glossary_cmd,
            create_task_cmd, get_task_cmd, update_task_status_cmd, update_task_cmd, delete_task_cmd, list_tasks_cmd, list_all_tasks_cmd,
            create_item_cmd, parse_and_create_items_cmd, list_items_cmd, update_item_cmd, mark_retranslate_cmd, mark_reviewed_cmd, reset_items_cmd,
            test_connection_cmd, translate_item_cmd, translate_batch_cmd, retranslate_item_cmd,
            export_task_cmd,
            save_api_key, get_api_key, delete_api_key,
            read_file_content,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}