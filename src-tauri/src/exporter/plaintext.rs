pub fn export_plaintext(translations: &[(String, String)]) -> String {
    translations
        .iter()
        .map(|(_, text)| text.as_str())
        .collect::<Vec<&str>>()
        .join("\n")
}