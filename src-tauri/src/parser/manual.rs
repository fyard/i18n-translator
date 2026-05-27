use crate::parser::ParsedItem;

/// Parse user-entered manual source data (JSON array of source texts).
/// Expected format: [{"source_text": "..."}, ...]
pub fn parse_manual(data: &str) -> Result<Vec<ParsedItem>, String> {
    let raw: Vec<serde_json::Value> =
        serde_json::from_str(data).map_err(|e| format!("Invalid manual data JSON: {}", e))?;

    let items: Vec<ParsedItem> = raw
        .iter()
        .enumerate()
        .filter_map(|(idx, entry)| {
            entry.get("source_text").and_then(|v| v.as_str()).map(|text| {
                if text.trim().is_empty() {
                    return None;
                }
                Some(ParsedItem {
                    key: format!("text_{}", idx),
                    source_text: text.to_string(),
                })
            })
        })
        .flatten()
        .collect();

    if items.is_empty() {
        return Err("No valid source_text entries found in manual data".to_string());
    }

    Ok(items)
}
