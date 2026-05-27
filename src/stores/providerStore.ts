import { create } from 'zustand';
import type { Provider } from '../types';
import { providerApi } from '../lib/invoke';

interface ProviderState {
  providers: Provider[];
  loading: boolean;
  error: string | null;
  fetchProviders: () => Promise<void>;
  createProvider: (name: string, format: string, endpoint: string, model_name: string) => Promise<void>;
  updateProvider: (id: string, name: string, format: string, endpoint: string, model_name: string) => Promise<void>;
  deleteProvider: (id: string) => Promise<void>;
}

export const useProviderStore = create<ProviderState>((set) => ({
  providers: [],
  loading: false,
  error: null,

  fetchProviders: async () => {
    set({ loading: true, error: null });
    try {
      const providers = await providerApi.list();
      set({ providers, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  createProvider: async (name, format, endpoint, model_name) => {
    set({ loading: true, error: null });
    try {
      await providerApi.create(name, format, endpoint, model_name);
      const providers = await providerApi.list();
      set({ providers, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  updateProvider: async (id, name, format, endpoint, model_name) => {
    set({ loading: true, error: null });
    try {
      await providerApi.update(id, name, format, endpoint, model_name);
      const providers = await providerApi.list();
      set({ providers, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  deleteProvider: async (id) => {
    set({ loading: true, error: null });
    try {
      await providerApi.delete(id);
      const providers = await providerApi.list();
      set({ providers, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },
}));