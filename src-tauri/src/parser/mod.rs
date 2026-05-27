pub mod json;
pub mod markdown;
pub mod plaintext;
pub mod manual;

#[derive(Debug, serde::Serialize, serde::Deserialize)]
pub struct ParsedItem {
    pub key: String,
    pub source_text: String,
}