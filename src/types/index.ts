export interface Provider {
  id: string;
  name: string;
  format: 'openai' | 'anthropic';
  endpoint: string;
  model_name: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  languages: string[]; // JSON array parsed from backend
  style_guide: string;
  source_lang: string;
}

export interface GlossaryEntry {
  id: string;
  product_id: string;
  source_lang: string;
  source_text: string;
  target_lang: string;
  target_text: string;
}

export interface Task {
  id: string;
  name: string;
  product_id: string;
  provider_id: string;
  source_lang: string;
  source_file_path: string;
  file_format: 'json' | 'markdown' | 'plaintext';
  status: 'draft' | 'translating' | 'reviewing' | 'completed';
  created_at: string;
  updated_at: string;
  input_mode: 'file' | 'manual';
  export_mode: 'single' | 'split';
  source_data: string;
  preserve_markdown: number;
}

export interface Item {
  id: string;
  task_id: string;
  key: string;
  source_text: string;
  target_lang: string;
  translated_text: string;
  status: 'pending' | 'translated' | 'reviewed' | 'rejected';
  needs_retranslate: number; // SQLite INTEGER, 0=false, 1=true
}

export interface ParsedItem {
  key: string;
  source_text: string;
}

export type ItemStatus = Item['status'];
export type TaskStatus = Task['status'];
export type ProviderFormat = Provider['format'];
export type FileFormat = Task['file_format'];