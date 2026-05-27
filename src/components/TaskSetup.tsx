import { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { useProductStore } from '../stores/productStore';
import { useProviderStore } from '../stores/providerStore';
import { useTaskStore } from '../stores/taskStore';

interface ManualEntry {
  id: string;
  source_text: string;
}

interface TaskSetupProps {
  onCreated: () => void;
  editMode?: boolean;
  onUpdated?: () => void;
  onCancelEdit?: () => void;
}

export default function TaskSetup({ onCreated, editMode, onUpdated, onCancelEdit }: TaskSetupProps) {
  const { products, fetchProducts } = useProductStore();
  const { providers, fetchProviders } = useProviderStore();
  const { createTask, updateTask, currentTask, loading } = useTaskStore();

  const [taskName, setTaskName] = useState('');
  const [productId, setProductId] = useState('');
  const [providerId, setProviderId] = useState('');
  const [sourceLang, setSourceLang] = useState('zh-Hans');
  const [inputMode, setInputMode] = useState<'file' | 'manual'>('file');
  const [filePath, setFilePath] = useState('');
  const [fileFormat, setFileFormat] = useState('json');
  const [preserveMarkdown, setPreserveMarkdown] = useState(false);
  const [manualEntries, setManualEntries] = useState<ManualEntry[]>([
    { id: '1', source_text: '' },
  ]);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchProviders();
  }, [fetchProducts, fetchProviders]);

  // Pre-fill from current task in edit mode
  useEffect(() => {
    if (editMode && currentTask) {
      setTaskName(currentTask.name || '');
      setProductId(currentTask.product_id);
      setProviderId(currentTask.provider_id);
      setSourceLang(currentTask.source_lang);
      setInputMode(currentTask.input_mode as 'file' | 'manual');
      setFilePath(currentTask.source_file_path);
      setFileFormat(currentTask.file_format as 'json' | 'markdown' | 'plaintext');
      setPreserveMarkdown(currentTask.preserve_markdown === 1);

      if (currentTask.input_mode === 'manual' && currentTask.source_data) {
        try {
          const parsed = JSON.parse(currentTask.source_data);
          const entries = parsed.map((e: { source_text: string }, i: number) => ({
            id: String(Date.now() + i),
            source_text: e.source_text,
          }));
          setManualEntries(entries.length > 0 ? entries : [{ id: '1', source_text: '' }]);
        } catch {
          setManualEntries([{ id: '1', source_text: '' }]);
        }
      }
    }
  }, [editMode, currentTask]);

  const updateFilePath = (path: string) => {
    setFilePath(path);
    if (path.endsWith('.json')) setFileFormat('json');
    else if (path.endsWith('.md') || path.endsWith('.markdown')) setFileFormat('markdown');
    else if (path.endsWith('.txt')) setFileFormat('plaintext');
  };

  const handlePickFile = async () => {
    const selected = await open({
      multiple: false,
      filters: [{ name: 'Translation Files', extensions: ['json', 'md', 'markdown', 'txt'] }],
    });
    if (selected) updateFilePath(selected);
  };

  const addEntry = () => {
    setManualEntries((prev) => [...prev, { id: String(Date.now()), source_text: '' }]);
  };

  const removeEntry = (id: string) => {
    setManualEntries((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((e) => e.id !== id);
    });
  };

  const updateEntry = (id: string, text: string) => {
    setManualEntries((prev) => prev.map((e) => (e.id === id ? { ...e, source_text: text } : e)));
  };

  const handleCreate = async () => {
    if (!taskName.trim() || !productId || !providerId || !sourceLang) return;
    if (inputMode === 'file' && !filePath) return;
    if (inputMode === 'manual') {
      const valid = manualEntries.filter((e) => e.source_text.trim());
      if (valid.length === 0) return;
    }

    const sourceData = inputMode === 'manual'
      ? JSON.stringify(manualEntries.filter((e) => e.source_text.trim()).map((e) => ({ source_text: e.source_text })))
      : '';

    await createTask(
      taskName.trim(),
      productId,
      providerId,
      sourceLang,
      filePath,
      fileFormat,
      inputMode,
      'single',
      sourceData,
      preserveMarkdown ? 1 : 0,
    );
    onCreated();
  };

  const handleUpdate = async () => {
    if (!currentTask || !taskName.trim() || !productId || !providerId) return;
    if (inputMode === 'file' && !filePath) return;
    if (inputMode === 'manual') {
      const valid = manualEntries.filter((e) => e.source_text.trim());
      if (valid.length === 0) return;
    }

    const sourceData = inputMode === 'manual'
      ? JSON.stringify(manualEntries.filter((e) => e.source_text.trim()).map((e) => ({ source_text: e.source_text })))
      : '';

    await updateTask(
      currentTask.id,
      taskName.trim(),
      productId,
      providerId,
      sourceLang,
      filePath,
      fileFormat,
      inputMode,
      'single',
      sourceData,
      preserveMarkdown ? 1 : 0,
    );
    onUpdated?.();
  };

  const LANGUAGES = [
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

  const canSubmit = taskName.trim() && productId && providerId && (inputMode === 'file' ? filePath : manualEntries.some((e) => e.source_text.trim()));

  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h3 className="section-title mb-lg">{editMode ? '修改任务' : '创建翻译任务'}</h3>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {/* Task Name */}
        <div className="mb-md">
          <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>任务名称</label>
          <input
            className="input"
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
            placeholder="输入任务名称"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-md mb-md">
          <div>
            <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>产品</label>
            <select className="select" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">选择产品</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>LLM 模型</label>
            <select className="select" value={providerId} onChange={(e) => setProviderId(e.target.value)}>
              <option value="">选择模型</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.format}/{p.model_name})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-md">
          <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>源语言</label>
          <select className="select" value={sourceLang} onChange={(e) => setSourceLang(e.target.value)} style={{ maxWidth: 280 }}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>

        {/* Input Mode Tabs */}
        <div className="section-title mb-sm">输入方式</div>
        <div className="flex gap-sm mb-lg">
          <button
            className={`pill ${inputMode === 'file' ? 'pill-active' : ''}`}
            onClick={() => setInputMode('file')}
          >
            上传文件
          </button>
          <button
            className={`pill ${inputMode === 'manual' ? 'pill-active' : ''}`}
            onClick={() => setInputMode('manual')}
          >
            手动录入
          </button>
        </div>

        {/* File Upload Mode */}
        {inputMode === 'file' && (
          <div className="mb-lg">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) updateFilePath(file.name);
              }}
              onClick={handlePickFile}
              style={{
                border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-xl) var(--space-lg)',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragOver ? 'var(--bg-accent)' : 'var(--bg-hover)',
                transition: 'all var(--transition-fast)',
              }}
            >
              <div className="text-secondary text-sm">
                {filePath ? (
                  <>已选择: <span className="text-primary font-medium">{filePath}</span></>
                ) : (
                  '拖拽文件到此处，或点击选择文件'
                )}
              </div>
              <div className="text-tertiary" style={{ fontSize: 'var(--font-size-xs)', marginTop: 4 }}>
                支持 .json / .md / .txt
              </div>
            </div>
            {filePath && (
              <div className="text-xs text-tertiary mt-sm">
                检测到格式: {fileFormat}
              </div>
            )}
          </div>
        )}

        {/* Manual Entry Mode */}
        {inputMode === 'manual' && (
          <div className="mb-lg">
            <div className="flex flex-col gap-sm">
              {manualEntries.map((entry, idx) => (
                <div key={entry.id} className="flex gap-sm items-start">
                  <span className="text-xs text-tertiary" style={{ paddingTop: 8, minWidth: 24 }}>
                    {idx + 1}.
                  </span>
                  <textarea
                    className="textarea"
                    value={entry.source_text}
                    onChange={(e) => updateEntry(entry.id, e.target.value)}
                    placeholder="输入需要翻译的文案内容..."
                    rows={3}
                    style={{ flex: 1 }}
                  />
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeEntry(entry.id)}
                    disabled={manualEntries.length <= 1}
                    style={{ marginTop: 4, color: 'var(--danger)' }}
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>
            <button className="btn btn-secondary btn-sm mt-sm" onClick={addEntry}>
              + 添加条目
            </button>
          </div>
        )}

        {/* Markdown Toggle */}
        <label className="flex items-center gap-sm mb-lg" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={preserveMarkdown}
            onChange={(e) => setPreserveMarkdown(e.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <span className="text-sm text-primary">保留 Markdown 格式</span>
        </label>
      </div>

      <div className="flex gap-sm" style={{ paddingTop: 'var(--space-md)', borderTop: '1px solid var(--border)' }}>
        {editMode ? (
          <>
            <button className="btn btn-primary" onClick={handleUpdate} disabled={!canSubmit || loading}>
              {loading ? '保存中...' : '保存修改'}
            </button>
            <button className="btn btn-secondary" onClick={onCancelEdit}>取消</button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={handleCreate} disabled={!canSubmit || loading}>
            {loading ? '创建中...' : '创建任务'}
          </button>
        )}
      </div>
    </div>
  );
}
