use reqwest::Client;
use serde_json::json;

use crate::llm::client::{LlmProviderConfig, LlmResult};

/// Build the OpenAI-format request body. Exposed for testing.
pub fn build_request_body(model: &str, prompt: &str) -> String {
    json!({
        "model": model,
        "messages": [
            { "role": "system", "content": "You are a professional translator." },
            { "role": "user", "content": prompt }
        ],
        "temperature": 0.3
    })
    .to_string()
}

/// Call an OpenAI-format LLM endpoint and return the translated text.
pub async fn call_openai(
    http: &Client,
    config: &LlmProviderConfig,
    prompt: &str,
) -> Result<LlmResult, String> {
    let url = format!("{}/chat/completions", config.endpoint.trim_end_matches('/'));
    let body = build_request_body(&config.model_name, prompt);

    let resp = http
        .post(&url)
        .header("Authorization", format!("Bearer {}", config.api_key))
        .header("Content-Type", "application/json")
        .body(body)
        .send()
        .await
        .map_err(|e| format!("OpenAI request failed: {}", e))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        return Err(format!("OpenAI API error ({}): {}", status, text));
    }

    let json: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("OpenAI response parse error: {}", e))?;

    let content = json["choices"][0]["message"]["content"]
        .as_str()
        .ok_or_else(|| "OpenAI response missing choices[0].message.content".to_string())?;

    Ok(LlmResult {
        translated_text: content.to_string(),
    })
}