use crate::parser::ParsedItem;

pub fn parse_plaintext(content: &str) -> Result<Vec<ParsedItem>, String> {
    let trimmed = content.trim();
    if trimmed.is_empty() {
        return Err("Plaintext content is empty".to_string());
    }

    Ok(vec![ParsedItem {
        key: "full_document".to_string(),
        source_text: trimmed.to_string(),
    }])
}