import { useEffect, useState } from 'react';
import { useProductStore } from '../stores/productStore';
import ConfirmDialog from './ConfirmDialog';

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

function langLabel(code: string) {
  return AVAILABLE_LANGUAGES.find((l) => l.code === code)?.label || code;
}

export default function ProductDetail() {
  const {
    selectedProduct,
    glossaryEntries,
    updateProduct,
    deleteProduct,
    addGlossaryEntry,
    deleteGlossaryEntry,
  } = useProductStore();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sourceLang, setSourceLang] = useState('zh-Hans');
  const [languages, setLanguages] = useState<string[]>([]);
  const [styleGuide, setStyleGuide] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saved, setSaved] = useState(false);

  // Glossary form
  const [glossSourceText, setGlossSourceText] = useState('');
  const [glossTargetLang, setGlossTargetLang] = useState('');
  const [glossTargetText, setGlossTargetText] = useState('');
  const [glossaryDeleteId, setGlossaryDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setShowDeleteConfirm(false);
    setIsEditing(false);
    if (selectedProduct) {
      setName(selectedProduct.name);
      setDescription(selectedProduct.description);
      setSourceLang(selectedProduct.source_lang || 'zh-Hans');
      setLanguages(selectedProduct.languages);
      setStyleGuide(selectedProduct.style_guide);
    } else {
      setName('');
      setDescription('');
      setSourceLang('zh-Hans');
      setLanguages([]);
      setStyleGuide('');
    }
  }, [selectedProduct]);

  const toggleLang = (code: string) => {
    if (code === sourceLang) return;
    setLanguages((prev) =>
      prev.includes(code) ? prev.filter((l) => l !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    if (!selectedProduct) return;
    await updateProduct(
      selectedProduct.id,
      name,
      description,
      JSON.stringify(languages),
      styleGuide,
      sourceLang,
    );
    setSaved(true);
    setIsEditing(false);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCancel = () => {
    if (selectedProduct) {
      setName(selectedProduct.name);
      setDescription(selectedProduct.description);
      setSourceLang(selectedProduct.source_lang || 'zh-Hans');
      setLanguages(selectedProduct.languages);
      setStyleGuide(selectedProduct.style_guide);
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;
    await deleteProduct(selectedProduct.id);
    setShowDeleteConfirm(false);
  };

  const handleAddGlossary = async () => {
    if (!selectedProduct) return;
    if (!glossSourceText || !glossTargetLang || !glossTargetText) return;
    await addGlossaryEntry(
      selectedProduct.id,
      selectedProduct.source_lang || 'zh-Hans',
      glossSourceText,
      glossTargetLang,
      glossTargetText
    );
    setGlossSourceText('');
    setGlossTargetLang('');
    setGlossTargetText('');
  };

  if (!selectedProduct) {
    return (
      <div className="empty-state">
        请从左侧选择一个产品
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-lg h-full overflow-y-auto" style={{ paddingRight: 4 }}>
      {/* Product Detail Card */}
      <div className="card">
        <div className="flex items-center justify-between mb-lg">
          <div className="flex items-center gap-sm">
            <h3 className="section-title" style={{ marginBottom: 0 }}>产品详情</h3>
            {saved && <span className="badge badge-success">已保存</span>}
          </div>
          {!isEditing && (
            <button className="btn btn-secondary btn-sm" onClick={() => setIsEditing(true)}>
              编辑
            </button>
          )}
        </div>

        {isEditing ? (
          <>
            <div className="grid grid-cols-2 gap-md mb-md">
              <div>
                <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>名称</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>源语言</label>
                <select className="select" value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}>
                  {AVAILABLE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-md">
              <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>描述</label>
              <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>

            <div className="mb-md">
              <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>目标语言</label>
              <div className="flex gap-xs flex-wrap">
                {AVAILABLE_LANGUAGES.map((lang) => {
                  const isSelected = languages.includes(lang.code);
                  const isSource = lang.code === sourceLang;
                  return (
                    <button
                      key={lang.code}
                      onClick={() => toggleLang(lang.code)}
                      disabled={isSource}
                      className={`pill ${isSelected ? 'pill-active' : ''}`}
                      style={isSource ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-lg">
              <label className="section-title" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>风格指南</label>
              <textarea className="textarea" value={styleGuide} onChange={(e) => setStyleGuide(e.target.value)} rows={3} />
            </div>

            <div className="flex gap-sm">
              <button className="btn btn-primary" onClick={handleSave}>保存</button>
              <button className="btn btn-secondary" onClick={handleCancel}>取消</button>
              <button className="btn btn-danger" onClick={() => setShowDeleteConfirm(true)} style={{ marginLeft: 'auto' }}>删除</button>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-md mb-md">
              <div>
                <div className="text-xs text-secondary mb-xs">名称</div>
                <div className="text-base text-primary font-medium">{selectedProduct.name}</div>
              </div>
              <div>
                <div className="text-xs text-secondary mb-xs">源语言</div>
                <div className="text-base text-primary">{langLabel(selectedProduct.source_lang || 'zh-Hans')}</div>
              </div>
            </div>

            {selectedProduct.description && (
              <div className="mb-md">
                <div className="text-xs text-secondary mb-xs">描述</div>
                <div className="text-sm text-primary">{selectedProduct.description}</div>
              </div>
            )}

            <div className="mb-md">
              <div className="text-xs text-secondary mb-xs">目标语言 ({selectedProduct.languages.length})</div>
              <div className="flex gap-xs flex-wrap">
                {selectedProduct.languages.length > 0 ? (
                  selectedProduct.languages.map((code) => (
                    <span key={code} className="pill pill-active" style={{ cursor: 'default' }}>
                      {langLabel(code)}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-tertiary">未设置</span>
                )}
              </div>
            </div>

            {selectedProduct.style_guide && (
              <div className="mb-md">
                <div className="text-xs text-secondary mb-xs">风格指南</div>
                <div className="text-sm text-primary" style={{
                  background: 'var(--bg-hover)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-md)',
                  whiteSpace: 'pre-wrap',
                }}>
                  {selectedProduct.style_guide}
                </div>
              </div>
            )}

            <button className="btn btn-danger btn-sm" onClick={() => setShowDeleteConfirm(true)}>删除产品</button>
          </>
        )}
      </div>

      {/* Glossary Card */}
      <div className="card">
        <h3 className="section-title mb-md">术语表</h3>

        {/* Add Row */}
        <div className="flex gap-sm mb-md flex-wrap items-center" style={{ padding: 'var(--space-sm)', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)' }}>
          <input
            className="input"
            value={glossSourceText}
            onChange={(e) => setGlossSourceText(e.target.value)}
            placeholder={`${langLabel(selectedProduct.source_lang || 'zh-Hans')}术语`}
            style={{ flex: 1, minWidth: 100 }}
          />
          <select className="select" value={glossTargetLang} onChange={(e) => setGlossTargetLang(e.target.value)} style={{ width: 130, padding: 'var(--space-xs) var(--space-sm)' }}>
            <option value="">目标语言</option>
            {selectedProduct.languages.map((code) => (
              <option key={code} value={code}>{langLabel(code)}</option>
            ))}
          </select>
          <input
            className="input"
            value={glossTargetText}
            onChange={(e) => setGlossTargetText(e.target.value)}
            placeholder="翻译"
            style={{ flex: 1, minWidth: 100 }}
          />
          <button
            className="btn btn-primary btn-sm"
            onClick={handleAddGlossary}
            disabled={!glossSourceText || !glossTargetLang || !glossTargetText}
          >
            添加
          </button>
        </div>

        {/* Glossary Table */}
        {glossaryEntries.length > 0 ? (
          <table>
            <thead>
              <tr style={{ borderBottom: '0.5px solid var(--border)' }}>
                <th className="text-xs text-secondary font-medium" style={{ padding: '6px 4px', textAlign: 'left' }}>源语言</th>
                <th className="text-xs text-secondary font-medium" style={{ padding: '6px 4px', textAlign: 'left' }}>源文本</th>
                <th className="text-xs text-secondary font-medium" style={{ padding: '6px 4px', textAlign: 'left' }}>目标语言</th>
                <th className="text-xs text-secondary font-medium" style={{ padding: '6px 4px', textAlign: 'left' }}>目标文本</th>
                <th className="text-xs text-secondary font-medium" style={{ padding: '6px 4px', textAlign: 'center', width: 60 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {glossaryEntries.map((entry) => (
                <tr key={entry.id} style={{ borderBottom: '0.5px solid var(--border-light)' }}>
                  <td className="text-sm text-primary" style={{ padding: '6px 4px' }}>{entry.source_lang}</td>
                  <td className="text-sm text-primary" style={{ padding: '6px 4px' }}>{entry.source_text}</td>
                  <td className="text-sm text-primary" style={{ padding: '6px 4px' }}>{entry.target_lang}</td>
                  <td className="text-sm text-primary" style={{ padding: '6px 4px' }}>{entry.target_text}</td>
                  <td style={{ padding: '6px 4px', textAlign: 'center' }}>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => setGlossaryDeleteId(entry.id)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-sm text-tertiary text-center" style={{ padding: 'var(--space-lg)' }}>
            暂无术语表条目
          </div>
        )}
      </div>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="删除产品"
        message={`确定删除产品「${selectedProduct.name}」吗？删除后无法恢复，其关联的翻译任务和术语表也将被删除。`}
        confirmLabel="删除"
      />

      {/* Glossary Delete Confirm */}
      <ConfirmDialog
        open={glossaryDeleteId !== null}
        onClose={() => setGlossaryDeleteId(null)}
        onConfirm={() => {
          if (glossaryDeleteId) {
            deleteGlossaryEntry(glossaryDeleteId);
            setGlossaryDeleteId(null);
          }
        }}
        title="删除术语"
        message="确定删除这条术语表条目吗？"
        confirmLabel="删除"
      />
    </div>
  );
}
