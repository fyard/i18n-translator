pub fn export_markdown(translations: &[(String, String)]) -> String {
    translations
        .iter()
        .map(|(heading, body)| format!("# {}\n{}", heading, body))
        .collect::<Vec<String>>()
        .join("\n\n")
}