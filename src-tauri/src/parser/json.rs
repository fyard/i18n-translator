use serde_json::Value;
use crate::parser::ParsedItem;

pub fn parse_json(content: &str) -> Result<Vec<ParsedItem>, String> {
    let root: Value = serde_json::from_str(content)
        .map_err(|e| format!("Failed to parse JSON: {}", e))?;

    let mut items = Vec::new();
    flatten_value(&root, "", &mut items);
    Ok(items)
}

fn flatten_value(value: &Value, prefix: &str, items: &mut Vec<ParsedItem>) {
    match value {
        Value::Object(map) => {
            for (key, val) in map {
                let new_prefix = if prefix.is_empty() {
                    key.clone()
                } else {
                    format!("{}.{}", prefix, key)
                };
                flatten_value(val, &new_prefix, items);
            }
        }
        Value::Array(arr) => {
            for (i, val) in arr.iter().enumerate() {
                let new_prefix = if prefix.is_empty() {
                    i.to_string()
                } else {
                    format!("{}.{}", prefix, i)
                };
                flatten_value(val, &new_prefix, items);
            }
        }
        Value::String(s) => {
            items.push(ParsedItem {
                key: prefix.to_string(),
                source_text: s.clone(),
            });
        }
        Value::Number(n) => {
            items.push(ParsedItem {
                key: prefix.to_string(),
                source_text: n.to_string(),
            });
        }
        Value::Bool(b) => {
            items.push(ParsedItem {
                key: prefix.to_string(),
                source_text: b.to_string(),
            });
        }
        Value::Null => {
            items.push(ParsedItem {
                key: prefix.to_string(),
                source_text: "null".to_string(),
            });
        }
    }
}