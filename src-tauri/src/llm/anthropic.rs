use reqwest::Client;
use serde_json::json;

use crate::llm::client::{LlmProviderConfig, LlmResult};

/// Build the Anthropic-format request body. Exposed for testing.
pub fn build_request_body(model: &str, prompt: &str) -> String {
    json!({
        "model": model,
        "messages": [
            { "role": "user", "content": prompt }
        ],
        "max_tokens": 4096
    })
    .to_string()
}

/// Call an Anthropic-format LLM endpoint and return the translated text.
pub async fn call_anthropic(
    http: &Client,
    config: &LlmProviderConfig,
    prompt: &str,
) -> Result<LlmResult, String> {
    let url = format!("{}/v1/messages", config.endpoint.trim_end_matches('/'));
    let body = build_request_body(&config.model_name, prompt);

    let resp = http
        .post(&url)
        .header("x-api-key", &config.api_key)
        .header("anthropic-version", "2023-06-01")
        .header("Content-Type", "application/json")
        .body(body)
        .send()
        .await
        .map_err(|e| format!("Anthropic request failed: {}", e))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        return Err(format!("Anthropic API error ({}): {}", status, text));
    }

    let json_val: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("Anthropic response parse error: {}", e))?;

    let text = json_val["content"][0]["text"]
        .as_str()
        .ok_or_else(|| "Anthropic response missing content[0].text".to_string())?;

    Ok(LlmResult {
        translated_text: text.to_string(),
    })
}