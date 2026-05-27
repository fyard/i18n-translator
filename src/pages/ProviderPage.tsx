import { useState } from 'react';
import ProviderList from '../components/ProviderList';
import ProviderForm from '../components/ProviderForm';
import type { Provider } from '../types';

export default function ProviderPage() {
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const handleEdit = (provider: Provider) => {
    setEditingProvider(provider);
    setShowCreate(false);
  };

  const handleClose = () => {
    setEditingProvider(null);
    setShowCreate(false);
  };

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <div style={{ width: 260, padding: 'var(--space-lg)', borderRight: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <h3 className="section-title mb-lg">配置</h3>
        <button className="btn btn-primary" onClick={() => { setShowCreate(true); setEditingProvider(null); }} style={{ width: '100%' }}>
          + 新增模型
        </button>
      </div>
      <div style={{ flex: 1, padding: 'var(--space-lg)', overflow: 'auto' }}>
        {(showCreate || editingProvider) ? (
          <ProviderForm provider={editingProvider} onClose={handleClose} />
        ) : (
          <ProviderList onEdit={handleEdit} />
        )}
      </div>
    </div>
  );
}
