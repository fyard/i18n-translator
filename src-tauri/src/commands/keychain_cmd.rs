use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use security_framework::passwords::{delete_generic_password, get_generic_password, set_generic_password};

const SERVICE_NAME: &str = "i18n-translator";

fn key_cache() -> &'static Mutex<HashMap<String, String>> {
    static CACHE: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Fetch API key from Keychain, with in-memory cache to avoid repeated auth prompts.
pub async fn get_api_key_cached(provider_id: String) -> Result<String, String> {
    // Check cache first
    if let Some(key) = key_cache().lock().unwrap().get(&provider_id) {
        return Ok(key.clone());
    }
    // Fetch from Keychain and cache
    let bytes = get_generic_password(SERVICE_NAME, &format!("provider_{}", provider_id))
        .map_err(|e| e.to_string())?;
    let key = String::from_utf8(bytes).map_err(|e| e.to_string())?;
    key_cache().lock().unwrap().insert(provider_id, key.clone());
    Ok(key)
}

pub fn clear_key_cache() {
    key_cache().lock().unwrap().clear();
}

#[tauri::command(rename_all = "snake_case")]
pub async fn save_api_key(provider_id: String, api_key: String) -> Result<(), String> {
    // Update cache
    key_cache().lock().unwrap().insert(provider_id.clone(), api_key.clone());
    set_generic_password(SERVICE_NAME, &format!("provider_{}", provider_id), api_key.as_bytes())
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn get_api_key(provider_id: String) -> Result<String, String> {
    let bytes = get_generic_password(SERVICE_NAME, &format!("provider_{}", provider_id))
        .map_err(|e| e.to_string())?;
    String::from_utf8(bytes).map_err(|e| e.to_string())
}

#[tauri::command(rename_all = "snake_case")]
pub async fn delete_api_key(provider_id: String) -> Result<(), String> {
    // Remove from cache
    key_cache().lock().unwrap().remove(&provider_id);
    delete_generic_password(SERVICE_NAME, &format!("provider_{}", provider_id))
        .map_err(|e| e.to_string())?;
    Ok(())
}