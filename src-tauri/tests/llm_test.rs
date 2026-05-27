use i18n_translator_lib::llm::prompt::{build_prompt, GlossaryTerm};
use i18n_translator_lib::llm::anthropic::build_request_body as anthropic_build_request_body;
use i18n_translator_lib::llm::openai::build_request_body as openai_build_request_body;

#[test]
fn test_build_translation_prompt_with_glossary() {
    let glossary = vec![
        GlossaryTerm {
            source_text: "告警".to_string(),
            target_text: "alert".to_string(),
        },
        GlossaryTerm {
            source_text: "提交".to_string(),
            target_text: "Submit".to_string(),
        },
    ];
    let prompt = build_prompt(
        "en",
        &glossary,
        "简洁、专业、符合软件界面用语习惯",
        "首页 欢迎来到告警系统 请提交您的信息",
    );
    assert!(prompt.contains("英文"));
    assert!(prompt.contains("告警 → alert"));
    assert!(prompt.contains("提交 → Submit"));
    assert!(prompt.contains("简洁、专业"));
    assert!(prompt.contains("首页 欢迎来到告警系统"));
}

#[test]
fn test_build_translation_prompt_without_glossary() {
    let glossary: Vec<GlossaryTerm> = vec![];
    let prompt = build_prompt("zh-Hans", &glossary, "", "Hello World");
    assert!(prompt.contains("简体中文"));
    assert!(prompt.contains("Hello World"));
    assert!(!prompt.contains("术语表"));
}

#[tokio::test]
async fn test_openai_request_body_format() {
    let body = openai_build_request_body("gpt-4o", "Translate this text");
    let parsed: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(parsed["model"], "gpt-4o");
    assert_eq!(parsed["messages"][0]["role"], "system");
    assert_eq!(parsed["messages"][1]["role"], "user");
    assert_eq!(parsed["messages"][1]["content"], "Translate this text");
    assert_eq!(parsed["temperature"], 0.3);
}

#[test]
fn test_anthropic_request_body_format() {
    let body = anthropic_build_request_body("claude-sonnet-4-6", "Translate this text");
    let parsed: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(parsed["model"], "claude-sonnet-4-6");
    assert_eq!(parsed["messages"][0]["role"], "user");
    assert_eq!(parsed["messages"][0]["content"], "Translate this text");
    assert_eq!(parsed["max_tokens"], 4096);
}