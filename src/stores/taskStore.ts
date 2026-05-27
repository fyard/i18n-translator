import { create } from 'zustand';
import type { Task, Item } from '../types';
import { taskApi, itemApi, llmApi, exportApi } from '../lib/invoke';

interface TaskState {
  tasks: Task[];
  currentTask: Task | null;
  items: Item[];
  translating: boolean;
  stopRequested: boolean;
  stopMode: 'pause' | 'stop' | null;
  paused: boolean;
  translateProgress: { current: number; total: number; key: string; targetLang: string };
  loading: boolean;
  error: string | null;
  fetchTasks: (product_id: string) => Promise<void>;
  fetchAllTasks: () => Promise<void>;
  createTask: (name: string, product_id: string, provider_id: string, source_lang: string, source_file_path: string, file_format: string, input_mode: string, export_mode: string, source_data: string, preserve_markdown: number) => Promise<void>;
  updateTask: (id: string, name: string, product_id: string, provider_id: string, source_lang: string, source_file_path: string, file_format: string, input_mode: string, export_mode: string, source_data: string, preserve_markdown: number) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  parseAndCreateItems: (task_id: string, selected_fields?: string[]) => Promise<boolean>;
  fetchItems: (task_id: string) => Promise<void>;
  translateItem: (item_id: string, provider_id: string, product_id: string, source_lang: string, target_lang: string) => Promise<void>;
  translateBatchItems: () => Promise<void>;
  pauseTranslation: () => void;
  stopTranslation: () => void;
  setTranslating: (value: boolean) => void;
  markReviewed: (id: string) => Promise<void>;
  markRetranslate: (id: string) => Promise<void>;
  updateItemText: (id: string, translated_text: string, status: string) => Promise<void>;
  exportTask: (task_id: string, output_dir: string, export_mode: string) => Promise<void>;
  updateTaskStatus: (id: string, status: string) => Promise<void>;
  setCurrentTask: (task: Task | null) => void;
  clearError: () => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  currentTask: null,
  items: [],
  translating: false,
  stopRequested: false,
  stopMode: null,
  paused: false,
  translateProgress: { current: 0, total: 0, key: '', targetLang: '' },
  loading: false,
  error: null,

  fetchTasks: async (product_id) => {
    set({ loading: true, error: null });
    try {
      const tasks = await taskApi.list(product_id);
      set({ tasks, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  fetchAllTasks: async () => {
    set({ loading: true, error: null });
    try {
      const tasks = await taskApi.listAll();
      set({ tasks, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  createTask: async (name, product_id, provider_id, source_lang, source_file_path, file_format, input_mode, export_mode, source_data, preserve_markdown) => {
    set({ loading: true, error: null });
    try {
      const newTask = await taskApi.create(name, product_id, provider_id, source_lang, source_file_path, file_format, input_mode, export_mode, source_data, preserve_markdown);
      const tasks = await taskApi.listAll();
      set({ tasks, currentTask: newTask, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  updateTask: async (id, name, product_id, provider_id, source_lang, source_file_path, file_format, input_mode, export_mode, source_data, preserve_markdown) => {
    set({ loading: true, error: null });
    try {
      const updated = await taskApi.update(id, name, product_id, provider_id, source_lang, source_file_path, file_format, input_mode, export_mode, source_data, preserve_markdown);
      const tasks = await taskApi.listAll();
      set({ tasks, currentTask: updated, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  deleteTask: async (id) => {
    set({ loading: true, error: null });
    try {
      await taskApi.delete(id);
      const tasks = await taskApi.listAll();
      const currentTask = get().currentTask;
      if (currentTask && currentTask.id === id) {
        set({ tasks, currentTask: null, items: [], loading: false });
      } else {
        set({ tasks, loading: false });
      }
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  parseAndCreateItems: async (task_id, selected_fields = []) => {
    set({ loading: true, error: null });
    try {
      await itemApi.parseAndCreate(task_id, selected_fields);
      const items = await itemApi.list(task_id);
      const task = await taskApi.get(task_id);
      set({ items, currentTask: task, loading: false });
      return true;
    } catch (err) {
      set({ error: String(err), loading: false });
      return false;
    }
  },

  fetchItems: async (task_id) => {
    set({ loading: true, error: null });
    try {
      const items = await itemApi.list(task_id);
      set({ items, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  translateItem: async (item_id, provider_id, product_id, source_lang, target_lang) => {
    set({ translating: true, error: null });
    try {
      await llmApi.translateItem(item_id, provider_id, product_id, source_lang, target_lang);
      const currentTask = get().currentTask;
      if (currentTask) {
        const items = await itemApi.list(currentTask.id);
        set({ items, translating: false });
      } else {
        set({ translating: false });
      }
    } catch (err) {
      set({ error: String(err), translating: false });
    }
  },

  translateBatchItems: async () => {
    const { currentTask, items } = get();
    if (!currentTask) return;

    const pending = items.filter(
      (i) => i.status === 'pending' || i.needs_retranslate === 1
    );
    if (pending.length === 0) return;

    set({
      translating: true,
      stopRequested: false,
      stopMode: null,
      paused: false,
      translateProgress: { current: 0, total: pending.length, key: '', targetLang: '' },
    });

    for (let i = 0; i < pending.length; i++) {
      if (get().stopRequested) break;

      const item = pending[i];
      set({
        translateProgress: {
          current: i + 1,
          total: pending.length,
          key: item.key,
          targetLang: item.target_lang,
        },
      });

      if (!item.source_text.trim()) {
        // Empty source — set empty translation, skip LLM
        try {
          await itemApi.update(item.id, '', 'translated');
        } catch (err) {
          console.error(`Failed to skip empty item ${item.key}:`, err);
        }
      } else {
        try {
          await llmApi.translateItem(
            item.id,
            currentTask.provider_id,
            currentTask.product_id,
            currentTask.source_lang,
            item.target_lang,
          );
        } catch (err) {
          console.error(`Translation failed for item ${item.key}:`, err);
        }
      }

      try {
        const refreshed = await itemApi.list(currentTask.id);
        set({ items: refreshed });
      } catch {
        // Keep stale items if refresh fails
      }
    }

    if (get().stopRequested) {
      if (get().stopMode === 'stop') {
        // Full stop: reset all items clear, task back to draft
        try {
          await itemApi.resetForTask(currentTask.id);
          const refreshed = await itemApi.list(currentTask.id);
          const updated = await taskApi.updateStatus(currentTask.id, 'draft');
          set({ items: refreshed, currentTask: updated, translating: false, stopRequested: false, stopMode: null, paused: false });
        } catch {
          set({ translating: false, stopRequested: false, stopMode: null, paused: false });
        }
      } else {
        // Pause: keep translated items, mark as paused
        set({ translating: false, stopRequested: false, stopMode: null, paused: true });
      }
    } else {
      try {
        const task = await taskApi.get(currentTask.id);
        set({ currentTask: task, translating: false, paused: false });
      } catch {
        set({ translating: false, paused: false });
      }
    }
  },

  pauseTranslation: () => {
    set({ stopRequested: true, stopMode: 'pause' });
  },

  stopTranslation: () => {
    set({ stopRequested: true, stopMode: 'stop' });
  },

  markReviewed: async (id) => {
    try {
      await itemApi.markReviewed(id);
      const currentTask = get().currentTask;
      if (currentTask) {
        const items = await itemApi.list(currentTask.id);
        set({ items });
      }
    } catch (err) {
      set({ error: String(err) });
    }
  },

  markRetranslate: async (id) => {
    try {
      await itemApi.markRetranslate(id);
      const currentTask = get().currentTask;
      if (currentTask) {
        const items = await itemApi.list(currentTask.id);
        set({ items });
      }
    } catch (err) {
      set({ error: String(err) });
    }
  },

  updateItemText: async (id, translated_text, status) => {
    try {
      await itemApi.update(id, translated_text, status);
      const currentTask = get().currentTask;
      if (currentTask) {
        const items = await itemApi.list(currentTask.id);
        set({ items });
      }
    } catch (err) {
      set({ error: String(err) });
    }
  },

  exportTask: async (task_id, output_dir, export_mode) => {
    set({ loading: true, error: null });
    try {
      await exportApi.exportTask(task_id, output_dir, export_mode);
      set({ loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  updateTaskStatus: async (id, status) => {
    try {
      const updated = await taskApi.updateStatus(id, status);
      const currentTask = get().currentTask;
      if (currentTask && currentTask.id === id) {
        set({ currentTask: updated });
      }
      const tasks = await taskApi.listAll();
      set({ tasks });
    } catch (err) {
      set({ error: String(err) });
    }
  },

  setTranslating: (value) => set({ translating: value }),

  setCurrentTask: (task) => set({ currentTask: task }),

  clearError: () => set({ error: null }),
}));
