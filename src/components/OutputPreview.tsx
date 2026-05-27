import { useState } from 'react';
import { useTaskStore } from '../stores/taskStore';
import { useProductStore } from '../stores/productStore';

export default function OutputPreview() {
  const { currentTask } = useTaskStore();
  const { selectedProduct } = useProductStore();
  const [activeLang, setActiveLang] = useState('');

  if (!currentTask || !selectedProduct) {
    return <div className="text-sm text-tertiary">请先选择产品</div>;
  }

  const targetLangs = selectedProduct.languages.filter((l) => l !== currentTask.source_lang);
  const currentLang = activeLang || targetLangs[0] || '';

  const isManual = currentTask.input_mode === 'manual';
  let sourceEntries: string[] = [];

  if (isManual && currentTask.source_data) {
    try {
      sourceEntries = JSON.parse(currentTask.source_data).map(
        (e: { source_text: string }) => e.source_text
      );
    } catch {}
  }

  return (
    <div>
      {/* Language Tabs */}
      <div className="flex gap-xs mb-md flex-wrap">
        {targetLangs.map((lang) => (
          <button
            key={lang}
            className={`pill ${currentLang === lang ? 'pill-active' : ''}`}
            onClick={() => setActiveLang(lang)}
          >
            {lang}
          </button>
        ))}
        {targetLangs.length === 0 && (
          <span className="text-sm text-tertiary">未配置目标语言</span>
        )}
      </div>

      {/* Preview Content */}
      {currentLang && (
        <div className="text-sm">
          <div className="text-xs text-secondary mb-sm" style={{ lineHeight: 1.6 }}>
            {isManual ? (
              <>
                输出文件: <span className="font-mono text-primary">{currentLang}.json</span><br />
                格式: JSON 键值对
              </>
            ) : (
              <>
                输出文件: <span className="font-mono text-primary">{currentLang}.{currentTask.file_format}</span><br />
                格式: {currentTask.file_format === 'json' ? '保持原有 JSON 结构，仅替换已勾选字段' : '完整内容翻译'}
              </>
            )}
          </div>

          {/* Structure preview */}
          <div style={{
            background: 'var(--bg-hover)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-md)',
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--font-size-xs)',
            lineHeight: 1.7,
            color: 'var(--text-secondary)',
          }}>
            {isManual ? (
              <div>
                {'{'}
                {sourceEntries.map((text, idx) => (
                  <div key={idx} style={{ paddingLeft: 12 }}>
                    <span style={{ color: 'var(--accent)' }}>"{text.slice(0, 20)}{text.length > 20 ? '...' : ''}"</span>
                    : <span style={{ color: 'var(--text-tertiary)' }}>[{currentLang} 翻译]</span>,
                  </div>
                ))}
                {'}'}
              </div>
            ) : (
              <div>
                <div style={{ color: 'var(--text-tertiary)' }}>
                  {currentTask.file_format === 'json'
                    ? '// 保持原 JSON 结构，字符串字段替换为对应语言的翻译结果'
                    : currentTask.file_format === 'markdown'
                      ? '// 完整 Markdown 内容，文本替换为对应语言的翻译结果'
                      : '// 完整纯文本内容替换为对应语言的翻译结果'}
                </div>
                <div style={{ marginTop: 8 }}>
                  {currentTask.file_format === 'json' && (
                    <>
                      {'{'}
                      <div style={{ paddingLeft: 12 }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>// 原 JSON 结构，值替换为 {currentLang} 翻译</span>
                      </div>
                      {'}'}
                    </>
                  )}
                  {currentTask.file_format === 'markdown' && (
                    <div style={{ color: 'var(--text-tertiary)' }}>
                      # 标题 (翻译后的{currentLang}文本)<br />
                      <br />
                      正文内容将被翻译为{currentLang}...
                    </div>
                  )}
                  {currentTask.file_format === 'plaintext' && (
                    <div style={{ color: 'var(--text-tertiary)' }}>
                      全文内容将被翻译为{currentLang}...
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
