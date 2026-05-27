import { useEffect, useState, useMemo } from 'react';
import { useTaskStore } from '../stores/taskStore';
import { useProviderStore } from '../stores/providerStore';
import TextPreview from './TextPreview';

interface TaskProgressProps {
  onNext: () => void;
  onEdit: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  pending: '待翻译',
  translated: '已翻译',
  reviewed: '已审校',
  rejected: '已拒绝',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'var(--text-tertiary)',
  translated: 'var(--success)',
  reviewed: 'var(--accent)',
  rejected: 'var(--danger)',
};

export default function TaskProgress({ onNext, onEdit }: TaskProgressProps) {
  const {
    currentTask, items, translating, translateProgress, error, stopRequested, stopMode, paused,
    fetchItems, translateBatchItems, pauseTranslation, stopTranslation, clearError,
  } = useTaskStore();
  const { providers } = useProviderStore();

  useEffect(() => {
    if (currentTask) {
      fetchItems(currentTask.id);
      clearError();
    }
  }, [currentTask?.id]);

  if (!currentTask) {
    return <div className="empty-state">请先创建一个任务</div>;
  }

  const provider = providers.find((p) => p.id === currentTask.provider_id);
  const pendingItems = items.filter((i) => i.status === 'pending' || i.needs_retranslate === 1);
  const translatedItems = items.filter((i) => i.status === 'translated');
  const reviewedItems = items.filter((i) => i.status === 'reviewed');
  const rejectedItems = items.filter((i) => i.status === 'rejected');
  const total = items.length;
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return items;
    if (statusFilter === 'empty_source') return items.filter((i) => !i.source_text.trim());
    return items.filter((i) => i.status === statusFilter);
  }, [items, statusFilter]);
  const completed = translatedItems.length + reviewedItems.length;
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex items-center justify-between mb-lg">
        <h3 className="section-title" style={{ marginBottom: 0 }}>翻译进度</h3>
        <span className="text-sm text-secondary">{currentTask.name || '未命名任务'}</span>
      </div>

      {/* Error display */}
      {error && (
        <div className="mb-lg" style={{
          background: 'var(--bg-danger)',
          borderLeft: '3px solid var(--danger)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-md)',
        }}>
          <div className="text-sm font-medium" style={{ color: 'var(--danger)', marginBottom: 'var(--space-xs)' }}>
            翻译错误
          </div>
          <div className="text-sm" style={{ color: 'var(--danger)', opacity: 0.85 }}>
            {error}
          </div>
        </div>
      )}

      {/* No items — need to go back */}
      {total === 0 && !translating && (
        <div className="mb-lg" style={{
          background: 'var(--bg-warning)',
          borderLeft: '3px solid var(--warning)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-md)',
        }}>
          <div className="text-sm font-medium" style={{ color: 'var(--warning)', marginBottom: 'var(--space-xs)' }}>
            暂无翻译条目
          </div>
          <div className="text-sm" style={{ color: 'var(--warning)', opacity: 0.85, marginBottom: 'var(--space-sm)' }}>
            可能是源数据解析失败，请返回修改任务配置后重新解析。
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onEdit}>
            返回修改
          </button>
        </div>
      )}

      {/* Progress Bar */}
      {total > 0 && (
        <div className="mb-lg">
          <div className="flex items-center justify-between mb-sm">
            <span className="text-sm text-secondary">进度</span>
            <span className="text-sm font-semibold text-primary">{completed}/{total} ({progressPct}%)</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-bar-fill"
              style={{
                width: `${progressPct}%`,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Live Progress Indicator */}
      {translating && translateProgress.total > 0 && (
        <div className="mb-lg" style={{
          background: 'var(--bg-accent)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-md)',
          borderLeft: '3px solid var(--accent)',
        }}>
          <div className="text-sm font-medium" style={{ color: 'var(--accent)' }}>
            正在翻译 ({translateProgress.current}/{translateProgress.total})
          </div>
          <div className="text-xs text-secondary mt-xs font-mono">
            {translateProgress.key} → {translateProgress.targetLang}
          </div>
        </div>
      )}

      {/* Stopped/Paused indicator */}
      {stopRequested && translating && (
        <div className="mb-lg" style={{
          background: 'var(--bg-warning)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-md)',
          borderLeft: '3px solid var(--warning)',
        }}>
          <div className="text-sm" style={{ color: 'var(--warning)' }}>
            {stopMode === 'pause' ? '正在暂停翻译...' : '正在停止翻译...'}
          </div>
        </div>
      )}

      {/* Stat Cards */}
      {total > 0 && (
        <div className="flex gap-md mb-lg">
          <div className="card" style={{ flex: 1, padding: 'var(--space-md)', textAlign: 'center' }}>
            <div className="text-xs text-secondary">待翻译</div>
            <div className="text-xl font-bold" style={{ color: 'var(--warning)' }}>{pendingItems.length}</div>
          </div>
          <div className="card" style={{ flex: 1, padding: 'var(--space-md)', textAlign: 'center' }}>
            <div className="text-xs text-secondary">已翻译</div>
            <div className="text-xl font-bold" style={{ color: 'var(--success)' }}>{translatedItems.length}</div>
          </div>
          <div className="card" style={{ flex: 1, padding: 'var(--space-md)', textAlign: 'center' }}>
            <div className="text-xs text-secondary">已审校</div>
            <div className="text-xl font-bold" style={{ color: 'var(--accent)' }}>{reviewedItems.length}</div>
          </div>
          <div className="card" style={{ flex: 1, padding: 'var(--space-md)', textAlign: 'center' }}>
            <div className="text-xs text-secondary">失败</div>
            <div className="text-xl font-bold" style={{ color: 'var(--danger)' }}>{rejectedItems.length}</div>
          </div>
        </div>
      )}

      <div className="text-xs text-secondary mb-md">
        模型: {provider ? `${provider.name} (${provider.model_name})` : '未选择'}
      </div>

      {/* Actions */}
      <div className="flex gap-sm mb-lg">
        {pendingItems.length > 0 && !translating && (
          <button className="btn btn-primary" onClick={translateBatchItems}>
            {paused ? '继续翻译' : '开始翻译'}
          </button>
        )}
        {translating && (
          <>
            <button className="btn btn-secondary" onClick={pauseTranslation}>
              暂停翻译
            </button>
            <button className="btn btn-danger" onClick={stopTranslation}>
              停止翻译
            </button>
          </>
        )}
        {total > 0 && pendingItems.length === 0 && !translating && (
          <button className="btn btn-primary" onClick={onNext}>进入审校</button>
        )}
      </div>

      {/* Filter */}
      <div className="flex gap-sm items-center mb-md">
        <span className="text-xs text-secondary">筛选:</span>
        {(['all', 'pending', 'translated', 'empty_source'] as const).map((tab) => (
          <button
            key={tab}
            className={`pill ${statusFilter === tab ? 'pill-active' : ''}`}
            onClick={() => setStatusFilter(tab)}
          >
            {{ all: `全部 (${total})`, pending: `待翻译 (${pendingItems.length})`, translated: `已翻译 (${translatedItems.length})`, empty_source: '原文为空' }[tab]}
          </button>
        ))}
      </div>

      {/* Items List */}
      {filteredItems.length > 0 ? (
        <div className="flex flex-col gap-xs" style={{ flex: 1, overflow: 'auto' }}>
          {filteredItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between card" style={{ padding: '8px 12px' }}>
              <div className="flex items-center gap-sm" style={{ flex: 1, minWidth: 0 }}>
                <TextPreview
                  sourceText={item.source_text}
                  translatedText={item.translated_text || undefined}
                  label={item.key}
                />
                {!item.source_text.trim() && (
                  <span className="badge badge-muted" style={{ fontSize: 'var(--font-size-xs)' }}>空原文</span>
                )}
                <span className="text-sm text-secondary">→ {item.target_lang}</span>
              </div>
              <span className="badge" style={{
                background: item.status === 'reviewed' ? 'var(--bg-accent)' :
                            item.status === 'translated' ? 'var(--bg-success)' :
                            item.status === 'rejected' ? 'var(--bg-danger)' : 'var(--bg-hover)',
                color: STATUS_COLORS[item.status] || 'var(--text-secondary)',
                flexShrink: 0,
                marginLeft: 'var(--space-sm)',
              }}>
                {item.needs_retranslate === 1 ? '待重翻' : (STATUS_LABELS[item.status] || item.status)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-sm text-tertiary text-center" style={{ padding: 'var(--space-lg)', flex: 1 }}>
          {total === 0 ? '暂无翻译条目，请返回修改任务配置' : '当前筛选下无条目'}
        </div>
      )}
    </div>
  );
}
