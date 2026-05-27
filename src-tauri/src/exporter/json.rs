use serde_json::{Map, Value};

fn safe_slice(s: &str, max_chars: usize) -> &str {
    match s.char_indices().nth(max_chars) {
        Some((byte_idx, _)) => &s[..byte_idx],
        None => s,
    }
}

/// Read the original JSON, replace values at dot-separated key paths with translations,
/// preserving the full original structure.
pub fn export_json(original: &str, translations: &[(String, String)]) -> Result<String, String> {
    let mut root: Value = serde_json::from_str(original)
        .map_err(|e| format!("Failed to parse original JSON: {}", e))?;

    for (key_path, translated_text) in translations {
        let parts: Vec<&str> = key_path.split('.').filter(|s| !s.is_empty()).collect();
        eprintln!("[export_json] setting {} = {:?}", key_path, safe_slice(translated_text, 80));
        set_by_path(&mut root, &parts, translated_text);
    }

    // Verify one key was actually set
    if let Some((k, _v)) = translations.first() {
        let parts: Vec<&str> = k.split('.').filter(|s| !s.is_empty()).collect();
        let mut check: &Value = &root;
        for p in &parts {
            match check {
                Value::Object(m) => { check = m.get(*p).unwrap_or(&Value::Null); }
                Value::Array(a) => {
                    if let Ok(idx) = p.parse::<usize>() {
                        check = a.get(idx).unwrap_or(&Value::Null);
                    } else { break; }
                }
                _ => break,
            }
        }
        if let Value::String(s) = check {
            eprintln!("[export_json] VERIFY: {} = {:?}", k, safe_slice(s, 80));
        } else {
            eprintln!("[export_json] VERIFY: {} NOT FOUND or not a string", k);
        }
    }

    serde_json::to_string_pretty(&root)
        .map_err(|e| format!("Failed to serialize JSON: {}", e))
}

fn set_by_path(value: &mut Value, parts: &[&str], new_value: &str) {
    if parts.is_empty() {
        return;
    }

    if parts.len() == 1 {
        // Leaf — set the value
        let key = parts[0];
        match value {
            Value::Object(map) => {
                eprintln!("[export_json]   leaf: map[{}] = {:?}", key, safe_slice(new_value, 80));
                map.insert(key.to_string(), Value::String(new_value.to_string()));
            }
            Value::Array(arr) => {
                if let Ok(idx) = key.parse::<usize>() {
                    eprintln!("[export_json]   leaf: arr[{}] = {:?}", idx, safe_slice(new_value, 80));
                    while idx >= arr.len() {
                        arr.push(Value::Null);
                    }
                    arr[idx] = Value::String(new_value.to_string());
                } else {
                    eprintln!("[export_json]   leaf: SKIP — array but non-numeric key {}", key);
                }
            }
            _ => {
                eprintln!("[export_json]   leaf: SKIP — not an object or array");
            }
        }
        return;
    }

    // Intermediate — navigate or create
    let first = parts[0];
    let rest = &parts[1..];

    match value {
        Value::Object(map) => {
            if !map.contains_key(first) {
                eprintln!("[export_json]   creating missing key {}", first);
                map.insert(first.to_string(), Value::Object(Map::new()));
            }
            if let Some(child) = map.get_mut(first) {
                set_by_path(child, rest, new_value);
            }
        }
        Value::Array(arr) => {
            if let Ok(idx) = first.parse::<usize>() {
                while idx >= arr.len() {
                    arr.push(Value::Object(Map::new()));
                }
                set_by_path(&mut arr[idx], rest, new_value);
            } else {
                eprintln!("[export_json]   SKIP — array but non-numeric key {}", first);
            }
        }
        _ => {
            eprintln!("[export_json]   SKIP — not an object or array at {}", first);
        }
    }
}
