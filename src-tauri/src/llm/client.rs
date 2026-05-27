use reqwest::Client;
use serde::{Deserialize, Serialize};

use crate::llm::anthropic::call_anthropic;
use crate::llm::openai::call_openai;

#[derive(Debug, Serialize, Deserialize)]
pub struct LlmProviderConfig {
    pub format: String,
    pub endpoint: String,
    pub model_name: String,
    pub api_key: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LlmResult {
    pub translated_text: String,
}

pub async fn translate(
    http: &Client,
    config: &LlmProviderConfig,
    prompt: &str,
) -> Result<LlmResult, String> {
    match config.format.as_str() {
        "openai" => call_openai(http, config, prompt).await,
        "anthropic" => call_anthropic(http, config, prompt).await,
        _ => Err(format!("Unknown LLM format: {}", config.format)),
    }
}