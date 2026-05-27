#[tauri::command(rename_all = "snake_case")]
pub async fn read_file_content(file_path: String) -> Result<String, String> {
    std::fs::read_to_string(&file_path).map_err(|e| format!("Read error: {}", e))
}
