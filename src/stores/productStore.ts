import { create } from 'zustand';
import type { Product, GlossaryEntry } from '../types';
import { productApi, glossaryApi } from '../lib/invoke';

interface ProductState {
  products: Product[];
  selectedProduct: Product | null;
  glossaryEntries: GlossaryEntry[];
  loading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
  selectProduct: (product: Product) => Promise<void>;
  createProduct: (name: string, description: string, languages: string, style_guide: string, source_lang: string) => Promise<void>;
  updateProduct: (id: string, name: string, description: string, languages: string, style_guide: string, source_lang: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addGlossaryEntry: (product_id: string, source_lang: string, source_text: string, target_lang: string, target_text: string) => Promise<void>;
  deleteGlossaryEntry: (id: string) => Promise<void>;
}

function parseLanguages(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return []; }
  }
  return [];
}

function mapProduct(p: Record<string, unknown>): Product {
  return {
    ...p,
    languages: parseLanguages(p.languages),
  } as Product;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  selectedProduct: null,
  glossaryEntries: [],
  loading: false,
  error: null,

  fetchProducts: async () => {
    set({ loading: true, error: null });
    try {
      const rawProducts = await productApi.list();
      const products = rawProducts.map((p) => mapProduct(p as unknown as Record<string, unknown>));
      set({ products, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  selectProduct: async (product) => {
    set({ selectedProduct: product, loading: true, error: null });
    try {
      const glossaryEntries = await glossaryApi.list(product.id);
      set({ glossaryEntries, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  createProduct: async (name, description, languages, style_guide, source_lang) => {
    set({ loading: true, error: null });
    try {
      await productApi.create(name, description, languages, style_guide, source_lang);
      const rawProducts = await productApi.list();
      const products = rawProducts.map((p) => mapProduct(p as unknown as Record<string, unknown>));
      set({ products, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  updateProduct: async (id, name, description, languages, style_guide, source_lang) => {
    set({ loading: true, error: null });
    try {
      await productApi.update(id, name, description, languages, style_guide, source_lang);
      const rawProducts = await productApi.list();
      const products = rawProducts.map((p) => mapProduct(p as unknown as Record<string, unknown>));
      // If the updated product was selected, refresh it too
      const selectedProduct = get().selectedProduct;
      if (selectedProduct && selectedProduct.id === id) {
        const updated = products.find((p) => p.id === id) ?? null;
        set({ products, selectedProduct: updated, loading: false });
      } else {
        set({ products, loading: false });
      }
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  deleteProduct: async (id) => {
    set({ loading: true, error: null });
    try {
      await productApi.delete(id);
      const rawProducts = await productApi.list();
      const products = rawProducts.map((p) => mapProduct(p as unknown as Record<string, unknown>));
      const selectedProduct = get().selectedProduct;
      if (selectedProduct && selectedProduct.id === id) {
        set({ products, selectedProduct: null, glossaryEntries: [], loading: false });
      } else {
        set({ products, loading: false });
      }
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  addGlossaryEntry: async (product_id, source_lang, source_text, target_lang, target_text) => {
    set({ loading: true, error: null });
    try {
      await glossaryApi.create(product_id, source_lang, source_text, target_lang, target_text);
      const glossaryEntries = await glossaryApi.list(product_id);
      set({ glossaryEntries, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  deleteGlossaryEntry: async (id) => {
    const product = get().selectedProduct;
    if (!product) return;
    set({ loading: true, error: null });
    try {
      await glossaryApi.delete(id);
      const glossaryEntries = await glossaryApi.list(product.id);
      set({ glossaryEntries, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },
}));