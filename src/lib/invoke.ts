import { invoke } from '@tauri-apps/api/core';
import type { Provider, Product, GlossaryEntry, Task, Item } from '../types';

export const providerApi = {
  create: (name: string, format: string, endpoint: string, model_name: string) =>
    invoke<Provider>('create_provider_cmd', { name, format, endpoint, model_name }),
  list: () => invoke<Provider[]>('list_providers_cmd'),
  update: (id: string, name: string, format: string, endpoint: string, model_name: string) =>
    invoke<Provider>('update_provider_cmd', { id, name, format, endpoint, model_name }),
  delete: (id: string) => invoke<void>('delete_provider_cmd', { id }),
};

export const productApi = {
  create: (name: string, description: string, languages: string, style_guide: string, source_lang: string) =>
    invoke<Product>('create_product_cmd', { name, description, languages, style_guide, source_lang }),
  list: () => invoke<Product[]>('list_products_cmd'),
  update: (id: string, name: string, description: string, languages: string, style_guide: string, source_lang: string) =>
    invoke<Product>('update_product_cmd', { id, name, description, languages, style_guide, source_lang }),
  delete: (id: string) => invoke<void>('delete_product_cmd', { id }),
};

export const glossaryApi = {
  create: (product_id: string, source_lang: string, source_text: string, target_lang: string, target_text: string) =>
    invoke<GlossaryEntry>('create_glossary_cmd', { product_id, source_lang, source_text, target_lang, target_text }),
  list: (product_id: string) => invoke<GlossaryEntry[]>('list_glossary_cmd', { product_id }),
  update: (id: string, source_lang: string, source_text: string, target_lang: string, target_text: string) =>
    invoke<GlossaryEntry>('update_glossary_cmd', { id, source_lang, source_text, target_lang, target_text }),
  delete: (id: string) => invoke<void>('delete_glossary_cmd', { id }),
};

export const taskApi = {
  create: (name: string, product_id: string, provider_id: string, source_lang: string, source_file_path: string, file_format: string, input_mode: string, export_mode: string, source_data: string, preserve_markdown: number) =>
    invoke<Task>('create_task_cmd', { name, product_id, provider_id, source_lang, source_file_path, file_format, input_mode, export_mode, source_data, preserve_markdown }),
  get: (id: string) => invoke<Task>('get_task_cmd', { id }),
  updateStatus: (id: string, status: string) =>
    invoke<Task>('update_task_status_cmd', { id, status }),
  update: (id: string, name: string, product_id: string, provider_id: string, source_lang: string, source_file_path: string, file_format: string, input_mode: string, export_mode: string, source_data: string, preserve_markdown: number) =>
    invoke<Task>('update_task_cmd', { id, name, product_id, provider_id, source_lang, source_file_path, file_format, input_mode, export_mode, source_data, preserve_markdown }),
  delete: (id: string) => invoke<void>('delete_task_cmd', { id }),
  list: (product_id: string) => invoke<Task[]>('list_tasks_cmd', { product_id }),
  listAll: () => invoke<Task[]>('list_all_tasks_cmd'),
};

export const itemApi = {
  create: (task_id: string, key: string, source_text: string, target_lang: string, translated_text: string, status: string, needs_retranslate: number) =>
    invoke<Item>('create_item_cmd', { task_id, key, source_text, target_lang, translated_text, status, needs_retranslate }),
  parseAndCreate: (task_id: string, selected_fields: string[]) =>
    invoke<Item[]>('parse_and_create_items_cmd', { task_id, selected_fields }),
  list: (task_id: string) => invoke<Item[]>('list_items_cmd', { task_id }),
  update: (id: string, translated_text: string, status: string) =>
    invoke<Item>('update_item_cmd', { id, translated_text, status }),
  markRetranslate: (id: string) => invoke<void>('mark_retranslate_cmd', { id }),
  markReviewed: (id: string) => invoke<void>('mark_reviewed_cmd', { id }),
  resetForTask: (task_id: string) => invoke<void>('reset_items_cmd', { task_id }),
};

export const llmApi = {
  testConnection: (provider_id: string) => invoke<string>('test_connection_cmd', { provider_id }),
  translateItem: (item_id: string, provider_id: string, product_id: string, source_lang: string, target_lang: string) =>
    invoke<string>('translate_item_cmd', { item_id, provider_id, product_id, source_lang, target_lang }),
  translateBatch: (task_id: string, provider_id: string, product_id: string, source_lang: string) =>
    invoke<void>('translate_batch_cmd', { task_id, provider_id, product_id, source_lang }),
  retranslateItem: (item_id: string, provider_id: string, product_id: string, source_lang: string, target_lang: string, requirements: string, fragment_mode: boolean) =>
    invoke<string>('retranslate_item_cmd', { item_id, provider_id, product_id, source_lang, target_lang, requirements, fragment_mode }),
};

export const keychainApi = {
  saveApiKey: (provider_id: string, api_key: string) =>
    invoke<void>('save_api_key', { provider_id, api_key }),
  getApiKey: (provider_id: string) =>
    invoke<string>('get_api_key', { provider_id }),
  deleteApiKey: (provider_id: string) =>
    invoke<void>('delete_api_key', { provider_id }),
};

export const exportApi = {
  exportTask: (task_id: string, output_dir: string, export_mode: string) =>
    invoke<void>('export_task_cmd', { task_id, output_dir, export_mode }),
};

export const fsApi = {
  readFileContent: (file_path: string) => invoke<string>('read_file_content', { file_path }),
};