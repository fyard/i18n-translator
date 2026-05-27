import { useEffect, useState } from 'react';
import { useProductStore } from '../stores/productStore';
import Modal from './Modal';

const AVAILABLE_LANGUAGES = [
  { code: 'zh-Hans', label: '简体中文' },
  { code: 'zh-Hant', label: '繁体中文' },
  { code: 'zh-HK', label: '繁体中文（香港）' },
  { code: 'en', label: '英语' },
  { code: 'fr', label: '法语' },
  { code: 'ja', label: '日语' },
  { code: 'ko', label: '韩语' },
  { code: 'de', label: '德语' },
  { code: 'es', label: '西班牙语' },
];

export default function ProductList() {
  const { products, selectedProduct, fetchProducts, selectProduct, createProduct } = useProductStore();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSourceLang, setNewSourceLang] = useState('zh-Hans');
  const [newDescription, setNewDescription] = useState('');

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await createProduct(newName.trim(), newDescription, '[]', '', newSourceLang);
    setNewName('');
    setNewDescription('');
    setNewSourceLang('zh-Hans');
    setShowCreate(false);
  };

  const resetAndClose = () => {
    setNewName('');
    setNewDescription('');
    setNewSourceLang('zh-Hans');
    setShowCreate(false);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-lg">
        <h3 className="section-title" style={{ marginBottom: 0 }}>产品列表</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
          + 新增
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {products.map((product) => (
          <div
            key={product.id}
            onClick={() => selectProduct(product)}
            className={`card card-hover ${selectedProduct?.id === product.id ? 'card-selected' : ''}`}
            style={{
              padding: '10px 14px',
              marginBottom: 'var(--space-xs)',
              cursor: 'pointer',
            }}
          >
            <div className="text-base font-medium text-primary">{product.name}</div>
            <div className="text-xs text-tertiary mt-xs">{product.languages.length} 种目标语言</div>
          </div>
        ))}
        {products.length === 0 && (
          <div className="empty-state text-sm">暂无产品</div>
        )}
      </div>

      <Modal
        open={showCreate}
        onClose={resetAndClose}
        title="新增产品"
        footer={
          <>
            <button className="btn btn-secondary" onClick={resetAndClose}>取消</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={!newName.trim()}>创建</button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          <div>
            <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>名称</label>
            <input
              className="input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="产品名称"
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); }}
            />
          </div>
          <div>
            <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>源语言</label>
            <select className="select" value={newSourceLang} onChange={(e) => setNewSourceLang(e.target.value)}>
              {AVAILABLE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>描述</label>
            <textarea
              className="textarea"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              rows={3}
              placeholder="产品描述（可选）"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
