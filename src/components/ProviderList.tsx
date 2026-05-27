import { useEffect, useState } from 'react';
import { useProviderStore } from '../stores/providerStore';
import type { Provider } from '../types';
import ConfirmDialog from './ConfirmDialog';

interface ProviderListProps {
  onEdit: (provider: Provider) => void;
}

export default function ProviderList({ onEdit }: ProviderListProps) {
  const { providers, fetchProviders, deleteProvider } = useProviderStore();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchProviders();
  }, [fetchProviders]);

  return (
    <div>
      <h3 className="section-title mb-lg">模型列表</h3>
      {providers.map((provider) => (
        <div key={provider.id} className="card card-hover mb-sm" style={{ padding: 'var(--space-md) var(--space-lg)' }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-md font-semibold text-primary mb-xs">{provider.name}</div>
              <div className="flex gap-lg text-xs text-secondary">
                <span>格式: <span className="text-primary">{provider.format}</span></span>
                <span>模型: <span className="text-primary">{provider.model_name}</span></span>
                <span>端点: <span className="text-primary font-mono">{provider.endpoint}</span></span>
              </div>
            </div>
            <div className="flex gap-sm">
              <button className="btn btn-secondary btn-sm" onClick={() => onEdit(provider)}>编辑</button>
              <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(provider.id)}>删除</button>
            </div>
          </div>
        </div>
      ))}
      {providers.length === 0 && (
        <div className="empty-state text-sm">暂无模型配置</div>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteProvider(deleteId);
            setDeleteId(null);
          }
        }}
        title="删除模型"
        message="确定删除此模型配置吗？"
        confirmLabel="删除"
      />
    </div>
  );
}
