import { useState } from 'react';
import { useTaskStore } from '../stores/taskStore';
import { useProductStore } from '../stores/productStore';
import JsonFieldTree from './JsonFieldTree';

interface TaskPreviewProps {
  onNext: () => void;
  onBack: () => void;
}

export default function TaskPreview({ onNext, onBack }: TaskPreviewProps) {
  const { currentTask, parseAndCreateItems, loading, error, clearError } = useTaskStore();
  const { products } = useProductStore();
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [localError, setLocalError] = useState('');

  if (!currentTask) {
    return <div className="empty-state">请先创建一个任务</div>;
  }

  const product = products.find((p) => p.id === currentTask.product_id);
  const targetLangs = product?.languages.filter((l) => l !== currentTask.source_lang) ?? [];
  const isManual = currentTask.input_mode === 'manual';
  const isJson = currentTask.file_format === 'json';

  let manualEntries: string[] = [];
  if (isManual && currentTask.source_data) {
    try {
      const parsed = JSON.parse(currentTask.source_data);
      manualEntries = parsed.map((e: { source_text: string }) => e.source_text);
    } catch {}
  }

  const handleConfirm = async () => {
    setLocalError('');
    clearError();
    const success = await parseAndCreateItems(currentTask.id, selectedFields);
    if (success) {
      onNext();
    } else {
      const storeError = useTaskStore.getState().error;
      setLocalError(storeError || '解析失败，请返回修改源数据');
    }
  };

  const displayError = localError || error;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 'var(--space-lg)' }}>
      {/* Stats Bar */}
      <div className="card" style={{ padding: 'var(--space-md) var(--space-lg)' }}>
        <div className="flex items-center gap-lg flex-wrap">
          <div className="flex items-center gap-sm">
            <span className="text-sm text-secondary">任务:</span>
            <span className="text-sm text-primary font-medium">{currentTask.name || '未命名'}</span>
          </div>
          <div className="flex items-center gap-sm">
            <span className="text-sm text-secondary">产品:</span>
            <span className="text-sm text-primary font-medium">{product?.name || '-'}</span>
          </div>
          <div className="flex items-center gap-sm">
            <span className="text-sm text-secondary">输入方式:</span>
            <span className="badge badge-accent">{isManual ? '手动录入' : '文件上传'}</span>
          </div>
          <div className="flex items-center gap-sm">
            <span className="text-sm text-secondary">格式:</span>
            <span className="text-sm text-primary font-medium">{currentTask.file_format}</span>
          </div>
          <div className="flex items-center gap-sm">
            <span className="text-sm text-secondary">目标语言:</span>
            <span className="text-sm text-primary font-medium">{targetLangs.length} 种 ({targetLangs.join(', ') || '无'})</span>
          </div>
          {currentTask.preserve_markdown === 1 && (
            <span className="badge badge-warning">保留MD格式</span>
          )}
        </div>
      </div>

      {/* Error */}
      {displayError && (
        <div className="card" style={{
          background: 'var(--bg-danger)',
          borderLeft: '3px solid var(--danger)',
          padding: 'var(--space-md) var(--space-lg)',
        }}>
          <div className="text-sm font-medium" style={{ color: 'var(--danger)', marginBottom: 'var(--space-xs)' }}>
            解析失败
          </div>
          <div className="text-sm" style={{ color: 'var(--danger)', opacity: 0.85 }}>
            {displayError}
          </div>
        </div>
      )}

      {/* Source Content — full width */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <div className="card" style={{ height: '100%' }}>
          <h3 className="section-title mb-md">源内容</h3>

          {isManual ? (
            <div className="flex flex-col gap-sm">
              {manualEntries.map((text, idx) => (
                <div key={idx} className="card card-hover" style={{ padding: 'var(--space-md)' }}>
                  <div className="flex items-center justify-between mb-xs">
                    <span className="text-xs text-tertiary">#{idx + 1}</span>
                    <span className="text-xs text-tertiary">{text.length} 字</span>
                  </div>
                  <div className="text-sm text-primary" style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                    {text}
                  </div>
                </div>
              ))}
            </div>
          ) : isJson ? (
            <JsonFieldTree onSelectionChange={setSelectedFields} />
          ) : (
            <div className="text-sm text-secondary">
              完整文件翻译: {currentTask.source_file_path}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-sm justify-end">
        <button className="btn btn-secondary" onClick={onBack}>返回修改</button>
        <button className="btn btn-primary" onClick={handleConfirm} disabled={loading}>
          {loading ? '解析中...' : '确认并开始翻译'}
        </button>
      </div>
    </div>
  );
}
