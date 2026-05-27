#[test]
fn test_json_exporter_preserves_structure() {
    let original = r#"{"nav": {"home": "首页", "about": "关于"}, "footer": "版权所有"}"#;
    let translations = vec![
        ("nav.home".to_string(), "Home".to_string()),
        ("nav.about".to_string(), "About".to_string()),
        ("footer".to_string(), "Copyright".to_string()),
    ];
    let result = i18n_translator_lib::exporter::json::export_json(original, &translations).unwrap();
    let parsed: serde_json::Value = serde_json::from_str(&result).unwrap();
    assert_eq!(parsed["nav"]["home"], "Home");
    assert_eq!(parsed["nav"]["about"], "About");
    assert_eq!(parsed["footer"], "Copyright");
}

#[test]
fn test_json_exporter_invalid_original() {
    let original = "not json";
    let translations = vec![];
    let result = i18n_translator_lib::exporter::json::export_json(original, &translations);
    assert!(result.is_err());
}

#[test]
fn test_json_exporter_set_json_value_creates_nested_path() {
    let original = r#"{"a": "x"}"#;
    let translations = vec![
        ("a".to_string(), "y".to_string()),
        ("b.c".to_string(), "z".to_string()),
    ];
    let result = i18n_translator_lib::exporter::json::export_json(original, &translations).unwrap();
    let parsed: serde_json::Value = serde_json::from_str(&result).unwrap();
    assert_eq!(parsed["a"], "y");
    assert_eq!(parsed["b"]["c"], "z");
}

#[test]
fn test_markdown_exporter() {
    let translations = vec![
        ("Introduction".to_string(), "Introduction EN\nWelcome to our app.".to_string()),
    ];
    let result = i18n_translator_lib::exporter::markdown::export_markdown(&translations);
    assert!(result.contains("# Introduction"));
}

#[test]
fn test_markdown_exporter_multiple_sections() {
    let translations = vec![
        ("Intro".to_string(), "Intro text".to_string()),
        ("Usage".to_string(), "Usage text".to_string()),
    ];
    let result = i18n_translator_lib::exporter::markdown::export_markdown(&translations);
    assert!(result.contains("# Intro\nIntro text"));
    assert!(result.contains("# Usage\nUsage text"));
    assert!(result.contains("\n\n")); // sections are separated by double newline
}

#[test]
fn test_plaintext_exporter() {
    let translations = vec![
        ("full_document".to_string(), "Translated full text here".to_string()),
    ];
    let result = i18n_translator_lib::exporter::plaintext::export_plaintext(&translations);
    assert_eq!(result, "Translated full text here");
}

#[test]
fn test_plaintext_exporter_multiple_items() {
    let translations = vec![
        ("key1".to_string(), "Text A".to_string()),
        ("key2".to_string(), "Text B".to_string()),
    ];
    let result = i18n_translator_lib::exporter::plaintext::export_plaintext(&translations);
    assert_eq!(result, "Text A\nText B");
}