use crate::parser::ParsedItem;

pub fn parse_markdown(content: &str) -> Result<Vec<ParsedItem>, String> {
    let lines: Vec<&str> = content.lines().collect();

    let mut items: Vec<ParsedItem> = Vec::new();
    let mut current_key: Option<String> = None;
    let mut current_body: Vec<String> = Vec::new();

    for line in &lines {
        if line.trim().starts_with('#') {
            // Save previous section if exists
            if let Some(key) = current_key.take() {
                let body = current_body.join("\n").trim().to_string();
                if !body.is_empty() {
                    items.push(ParsedItem {
                        key,
                        source_text: body,
                    });
                }
                current_body.clear();
            }

            // Extract heading text (remove leading # characters and whitespace)
            let heading = line.trim()
                .trim_start_matches('#')
                .trim()
                .to_string();
            current_key = Some(heading);
        } else {
            if current_key.is_some() {
                current_body.push(line.to_string());
            } else {
                // Content before any heading — accumulate for full_document fallback
                current_body.push(line.to_string());
            }
        }
    }

    // Save the last section
    if let Some(key) = current_key {
        let body = current_body.join("\n").trim().to_string();
        if !body.is_empty() {
            items.push(ParsedItem {
                key,
                source_text: body,
            });
        }
    }

    // If no headings were found, treat the whole document as one item
    if items.is_empty() {
        let trimmed = content.trim();
        if trimmed.is_empty() {
            return Err("Markdown content is empty".to_string());
        }
        items.push(ParsedItem {
            key: "full_document".to_string(),
            source_text: trimmed.to_string(),
        });
    }

    Ok(items)
}