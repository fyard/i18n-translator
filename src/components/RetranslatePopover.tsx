import { useState } from 'react';
import { useTaskStore } from '../stores/taskStore';
import { llmApi } from '../lib/invoke';

interface RetranslatePopoverProps {
  itemId: string;
  sourceText: string;
  currentTranslation: string;
  targetLang: string;
  onClose: () => void;
  onDone: () => void;
}

export default function RetranslatePopover({
  itemId,
  sourceText,
  currentTranslation,
  targetLang,
  onClose,
  onDone,
}: RetranslatePopoverProps) {
  const { currentTask } = useTaskStore();
  const [mode, setMode] = useState<'full' | 'fragment'>('full');
  const [requirements, setRequirements] = useState('');
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRetranslate = async () => {
    if (!currentTask) return;
    setTranslating(true);
    setError(null);
    try {
      await llmApi.retranslateItem(
        itemId,
        currentTask.provider_id,
        currentTask.product_id,
        currentTask.source_lang,
        targetLang,
        requirements,
        mode === 'fragment',
      );
      onDone();
      onClose();
    } catch (err) {
      setError(String(err));
    }
    setTranslating(false);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: 480 }}>
        <div className="modal-header">重新翻译</div>

        <div className="mb-md">
          <div className="text-xs text-secondary mb-xs">源文本</div>
          <div className="text-sm text-primary" style={{ background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', padding: 'var(--space-md)', lineHeight: 1.5 }}>
            {sourceText}
          </div>
        </div>

        <div className="mb-md">
          <div className="text-xs text-secondary mb-xs">当前翻译</div>
          <div className="text-sm text-primary" style={{ background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', padding: 'var(--space-md)', lineHeight: 1.5 }}>
            {currentTranslation || '(未翻译)'}
          </div>
        </div>

        <div className="mb-md">
          <div className="text-xs text-secondary mb-xs">模式</div>
          <div className="flex gap-sm">
            <button
              className={`pill ${mode === 'full' ? 'pill-active' : ''}`}
              onClick={() => setMode('full')}
            >
              全文重翻
            </button>
            <button
              className={`pill ${mode === 'fragment' ? 'pill-active' : ''}`}
              onClick={() => setMode('fragment')}
            >
              仅重翻片段
            </button>
          </div>
        </div>

        <div className="mb-lg">
          <div className="text-xs text-secondary mb-xs">翻译要求（可选）</div>
          <textarea
            className="textarea"
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="例如: 使用更正式的语气、缩短到10字以内..."
            rows={3}
          />
        </div>

        {error && (
          <div className="insight" style={{ background: 'var(--bg-danger)', borderLeftColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 'var(--space-md)' }}>
            {error}
          </div>
        )}

        <div className="modal-footer" style={{ marginTop: 0 }}>
          <button className="btn btn-secondary" onClick={onClose}>取消</button>
          <button className="btn btn-warning" onClick={handleRetranslate} disabled={translating}>
            {translating ? '翻译中...' : '确认重翻'}
          </button>
        </div>
      </div>
    </div>
  );
}
