#[test]
fn test_json_parser_flatten_nested_object() {
    let json_content = r#"{"nav": {"home": "首页", "about": "关于"}, "footer": "版权所有"}"#;
    let items = i18n_translator_lib::parser::json::parse_json(json_content).unwrap();
    assert_eq!(items.len(), 3);
    let home = items.iter().find(|i| i.key == "nav.home").unwrap();
    assert_eq!(home.source_text, "首页");
    let footer = items.iter().find(|i| i.key == "footer").unwrap();
    assert_eq!(footer.source_text, "版权所有");
}

#[test]
fn test_json_parser_handles_string_leaf() {
    let json_content = r#"{"key": "value"}"#;
    let items = i18n_translator_lib::parser::json::parse_json(json_content).unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].key, "key");
    assert_eq!(items[0].source_text, "value");
}

#[test]
fn test_json_parser_handles_number_leaf() {
    let json_content = r#"{"count": 42}"#;
    let items = i18n_translator_lib::parser::json::parse_json(json_content).unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].key, "count");
    assert_eq!(items[0].source_text, "42");
}

#[test]
fn test_json_parser_handles_bool_leaf() {
    let json_content = r#"{"enabled": true, "disabled": false}"#;
    let items = i18n_translator_lib::parser::json::parse_json(json_content).unwrap();
    assert_eq!(items.len(), 2);
    let enabled = items.iter().find(|i| i.key == "enabled").unwrap();
    assert_eq!(enabled.source_text, "true");
    let disabled = items.iter().find(|i| i.key == "disabled").unwrap();
    assert_eq!(disabled.source_text, "false");
}

#[test]
fn test_json_parser_handles_null_leaf() {
    let json_content = r#"{"missing": null}"#;
    let items = i18n_translator_lib::parser::json::parse_json(json_content).unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].key, "missing");
    assert_eq!(items[0].source_text, "null");
}

#[test]
fn test_json_parser_handles_array() {
    let json_content = r#"{"tags": ["a", "b", "c"]}"#;
    let items = i18n_translator_lib::parser::json::parse_json(json_content).unwrap();
    assert_eq!(items.len(), 3);
    assert_eq!(items[0].key, "tags.0");
    assert_eq!(items[0].source_text, "a");
    assert_eq!(items[1].key, "tags.1");
    assert_eq!(items[1].source_text, "b");
    assert_eq!(items[2].key, "tags.2");
    assert_eq!(items[2].source_text, "c");
}

#[test]
fn test_json_parser_invalid_json() {
    let json_content = "not json";
    let result = i18n_translator_lib::parser::json::parse_json(json_content);
    assert!(result.is_err());
}

#[test]
fn test_markdown_parser_split_by_heading() {
    let md_content = "# Introduction\nWelcome to our app.\n\n## Features\nFeature list here.\n\n## Usage\nHow to use.";
    let items = i18n_translator_lib::parser::markdown::parse_markdown(md_content).unwrap();
    assert_eq!(items.len(), 3);
    assert_eq!(items[0].key, "Introduction");
    assert!(items[0].source_text.contains("Welcome"));
}

#[test]
fn test_markdown_parser_no_headings() {
    let md_content = "Just some plain text without headings.";
    let items = i18n_translator_lib::parser::markdown::parse_markdown(md_content).unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].key, "full_document");
    assert_eq!(items[0].source_text, "Just some plain text without headings.");
}

#[test]
fn test_plaintext_parser() {
    let content = "Hello world";
    let items = i18n_translator_lib::parser::plaintext::parse_plaintext(content).unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].key, "full_document");
    assert_eq!(items[0].source_text, "Hello world");
}

#[test]
fn test_plaintext_parser_empty() {
    let content = "";
    let result = i18n_translator_lib::parser::plaintext::parse_plaintext(content);
    assert!(result.is_err());
}