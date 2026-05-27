import { useState, useMemo } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { useTaskStore } from '../stores/taskStore';

export default function TaskExport() {
  const { currentTask, items, exportTask, loading, error } = useTaskStore();
  const [outputDir, setOutputDir] = useState('');
  const [exportMode, setExportMode] = useState<'single' | 'split'>('single');
  const [exportSuccess, setExportSuccess] = useState(false);

  if (!currentTask) {
    return <div className="empty-state">请先创建一个任务</div>;
  }

  const targetLangs = useMemo(() => {
    const langs = new Set(items.map((i) => i.target_lang));
    return Array.from(langs).filter((l) => l !== currentTask.source_lang);
  }, [items, currentTask.source_lang]);

  const handlePickDir = async () => {
    const selected = await open({ directory: true, multiple: false });
    if (selected) setOutputDir(selected);
  };

  const handleExport = async () => {
    if (!outputDir) return;
    setExportSuccess(false);
    console.log('[export] calling exportTask:', { taskId: currentTask.id, outputDir, exportMode });
    await exportTask(currentTask.id, outputDir, exportMode);
    const err = useTaskStore.getState().error;
    console.log('[export] exportTask done, error:', err);
    if (!err) {
      setExportSuccess(true);
    }
  };

  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h3 className="section-title mb-lg">导出翻译结果</h3>

      {/* Task info */}
      <div className="text-xs text-secondary mb-lg" style={{ lineHeight: 1.6 }}>
        格式: {currentTask.file_format} | 源语言: {currentTask.source_lang} | 输入方式: {currentTask.input_mode === 'manual' ? '手动录入' : '文件上传'}
      </div>

      {/* Export Mode */}
      <div className="mb-md">
        <div className="section-title mb-sm" style={{ display: 'block' }}>导出模式</div>
        <div className="flex gap-sm">
          <button
            className={`pill ${exportMode === 'single' ? 'pill-active' : ''}`}
            onClick={() => setExportMode('single')}
          >
            合并文件
          </button>
          <button
            className={`pill ${exportMode === 'split' ? 'pill-active' : ''}`}
            onClick={() => setExportMode('split')}
          >
            按语言分文件
          </button>
        </div>
      </div>

      {/* Output Dir */}
      <div className="mb-lg">
        <div className="section-title mb-sm" style={{ display: 'block' }}>输出目录</div>
        <div className="flex gap-sm">
          <input
            className="input"
            value={outputDir}
            onChange={(e) => setOutputDir(e.target.value)}
            placeholder="选择或输入输出目录"
          />
          <button className="btn btn-secondary" onClick={handlePickDir}>选择目录</button>
        </div>
      </div>

      {/* Preview */}
      {outputDir && (
        <div className="mb-lg">
          <div className="section-title mb-sm" style={{ display: 'block' }}>预计输出</div>
          <div style={{
            background: 'var(--bg-hover)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-md)',
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-secondary)',
            lineHeight: 1.8,
          }}>
            {exportMode === 'split' ? (
              targetLangs.map((lang) => (
                <div key={lang}>
                  {outputDir}/<span style={{ color: 'var(--accent)' }}>{lang}</span>.{currentTask.file_format}
                </div>
              ))
            ) : (
              <div>
                {outputDir}/<span style={{ color: 'var(--accent)' }}>translations</span>.{currentTask.file_format}
              </div>
            )}
          </div>
        </div>
      )}

      <button
        className="btn btn-primary"
        onClick={handleExport}
        disabled={!outputDir || loading}
      >
        {loading ? '导出中...' : '导出'}
      </button>

      {exportSuccess && (
        <div className="mt-md" style={{
          background: 'var(--bg-success)',
          color: 'var(--success)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-md) 14px',
          fontSize: 'var(--font-size-sm)',
          borderLeft: '3px solid var(--success)',
        }}>
          导出成功! 文件已保存到: {outputDir}
        </div>
      )}

      {error && (
        <div className="insight mt-md" style={{ background: 'var(--bg-danger)', borderLeftColor: 'var(--danger)', color: 'var(--danger)' }}>
          导出失败: {error}
        </div>
      )}
    </div>
  );
}
