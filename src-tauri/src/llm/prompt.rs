use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct GlossaryTerm {
    pub source_text: String,
    pub target_text: String,
}

pub fn build_prompt(
    target_lang: &str,
    glossary: &[GlossaryTerm],
    style_guide: &str,
    source_text: &str,
    preserve_markdown: bool,
    retranslate_requirements: Option<&str>,
) -> String {
    let lang_name = lang_display_name(target_lang);

    let glossary_section = if glossary.is_empty() {
        String::new()
    } else {
        let terms = glossary
            .iter()
            .map(|t| format!("{} → {}", t.source_text, t.target_text))
            .collect::<Vec<_>>()
            .join("\n");
        format!("术语表（必须严格遵循）：\n{}", terms)
    };

    let style_section = if style_guide.is_empty() {
        String::new()
    } else {
        format!("翻译风格要求：{}", style_guide)
    };

    let markdown_section = if preserve_markdown {
        "\n\n重要：请保留原文中的 Markdown 格式（标题、加粗、斜体、列表、链接、代码块等），只翻译文本内容，不要修改任何格式标记。".to_string()
    } else {
        String::new()
    };

    let requirements_section = match retranslate_requirements {
        Some(req) if !req.is_empty() => format!("\n\n额外翻译要求：{}", req),
        _ => String::new(),
    };

    format!(
        "你是专业软件翻译专家，擅长将软件界面文案翻译为{lang_name}。\n\n{glossary_section}\n\n{style_section}{markdown_section}{requirements_section}\n\n注意事项：\n- URL 链接和网址（http://、https:// 开头）保持原样不翻译\n- Markdown 链接语法中的 URL 部分保持原样，仅翻译链接文本\n- 代码、变量名、占位符（如 {{0}}、%s、%d）保持原样\n- 数字、日期格式、标点符号按目标语言习惯处理\n\n请翻译以下内容，直接输出翻译结果，不要添加任何解释或注释：\n{source_text}"
    )
}

fn lang_display_name(code: &str) -> &str {
    match code {
        "zh-Hans" => "简体中文",
        "zh-Hant" => "繁体中文",
        "zh-HK" => "繁体中文（香港）",
        "en" => "英文",
        "fr" => "法语",
        "ja" => "日语",
        "ko" => "韩语",
        "de" => "德语",
        "es" => "西班牙语",
        "pt" => "葡萄牙语",
        "ru" => "俄语",
        "ar" => "阿拉伯语",
        "it" => "意大利语",
        "th" => "泰语",
        "vi" => "越南语",
        "id" => "印尼语",
        "ms" => "马来语",
        _ => code,
    }
}