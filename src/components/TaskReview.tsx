import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useTaskStore } from '../stores/taskStore';
import type { Item } from '../types';
import RetranslatePopover from './RetranslatePopover';

interface TaskReviewProps {
  onNext: () => void;
}

type FilterTab = 'all' | 'translated' | 'reviewed' | 'rejected' | 'empty_source';

function highlightMatch(text: string, query: string, caseSensitive: boolean): React.ReactNode {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const flags = caseSensitive ? 'g' : 'gi';
  const parts = text.split(new RegExp(`(${escaped})`, flags));
  const match = (p: string) => caseSensitive ? p === query : p.toLowerCase() === query.toLowerCase();
  return parts.map((p, i) =>
    match(p)
      ? <mark key={i} style={{ background: 'var(--warning)', color: 'inherit', borderRadius: 2, padding: '0 1px' }}>{p}</mark>
      : p,
  );
}

export default function TaskReview({ onNext }: TaskReviewProps) {
  const { currentTask, items, markReviewed, updateItemText, updateTaskStatus, fetchItems } = useTaskStore();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [retranslateItem, setRetranslateItem] = useState<Item | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchConfirming, setBatchConfirming] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIdx, setSearchIdx] = useState(0);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [replaceText, setReplaceText] = useState('');
  const [replacing, setReplacing] = useState(false);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Group by target language
  const targetLangs = useMemo(() => {
    const langs = new Set(items.map((i) => i.target_lang));
    return Array.from(langs);
  }, [items]);

  const [activeLang, setActiveLang] = useState('');

  const langFiltered = useMemo(() => {
    const currentLang = activeLang || targetLangs[0] || '';
    return items.filter((i) => i.target_lang === currentLang);
  }, [items, activeLang, targetLangs]);

  const filteredItems = langFiltered.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'empty_source') return !item.source_text.trim();
    return item.status === filter;
  });

  // Search: filter and get matched item IDs for navigation
  const searchedItems = useMemo(() => {
    if (!searchQuery.trim()) return filteredItems;
    const q = caseSensitive ? searchQuery : searchQuery.toLowerCase();
    const match = (text: string) =>
      caseSensitive ? text.includes(q) : text.toLowerCase().includes(q);
    return filteredItems.filter((i) => match(i.source_text) || match(i.translated_text));
  }, [filteredItems, searchQuery, caseSensitive]);

  const searchMatchCount = searchedItems.length;

  // Scroll to current search match
  useEffect(() => {
    if (searchedItems.length > 0 && searchIdx < searchedItems.length) {
      const el = itemRefs.current.get(searchedItems[searchIdx].id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [searchIdx, searchedItems]);

  // Reset search index when query changes
  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setSearchIdx(0);
  };

  const searchPrev = () => {
    setSearchIdx((i) => (i > 0 ? i - 1 : searchMatchCount - 1));
  };
  const searchNext = () => {
    setSearchIdx((i) => (i + 1) % searchMatchCount);
  };

  const handleReplaceAll = async () => {
    if (!searchQuery.trim() || !replaceText) return;
    setReplacing(true);
    for (const item of searchedItems) {
      if (item.status === 'reviewed') continue;
      const newText = item.translated_text.replace(
        new RegExp(searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), caseSensitive ? 'g' : 'gi'),
        replaceText,
      );
      if (newText !== item.translated_text) {
        await updateItemText(item.id, newText, item.status);
      }
    }
    setReplacing(false);
    setSearchQuery('');
    setReplaceText('');
  };

  const reviewedCount = items.filter((i) => i.status === 'reviewed').length;
  const totalCount = items.length;

  // Selectable = translated or rejected (not yet reviewed)
  const selectableItems = useMemo(
    () => searchedItems.filter((i) => i.status === 'translated' || i.status === 'rejected'),
    [searchedItems],
  );
  const allSelected = selectableItems.length > 0 && selectableItems.every((i) => selectedIds.has(i.id));

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableItems.map((i) => i.id)));
    }
  }, [allSelected, selectableItems]);

  const handleBatchConfirm = async () => {
    setBatchConfirming(true);
    for (const id of selectedIds) {
      const item = items.find((i) => i.id === id);
      if (item && item.status !== 'reviewed') {
        await markReviewed(id);
      }
    }
    setSelectedIds(new Set());
    setBatchConfirming(false);
  };

  // Clear selection when filter or language changes
  const changeFilter = (tab: FilterTab) => {
    setFilter(tab);
    setSelectedIds(new Set());
  };
  const changeLang = (lang: string) => {
    setActiveLang(lang);
    setSelectedIds(new Set());
  };

  if (!currentTask) {
    return <div className="empty-state">请先创建一个任务</div>;
  }

  const handleApprove = async (item: Item) => {
    await markReviewed(item.id);
  };

  const handleRetranslate = (item: Item) => {
    setRetranslateItem(item);
  };

  const editRef = useRef<HTMLTextAreaElement>(null);

  const handleStartEdit = (item: Item) => {
    setEditingId(item.id);
    setEditText(item.translated_text);
    // Keep the card visible after layout shift
    requestAnimationFrame(() => {
      const el = itemRefs.current.get(item.id);
      if (el) {
        el.scrollIntoView({ behavior: 'instant', block: 'nearest' });
      }
      if (editRef.current) {
        editRef.current.style.height = 'auto';
        editRef.current.style.height = editRef.current.scrollHeight + 'px';
      }
    });
  };

  // Auto-resize textarea when edit text changes
  useEffect(() => {
    if (editingId && editRef.current) {
      editRef.current.style.height = 'auto';
      editRef.current.style.height = editRef.current.scrollHeight + 'px';
    }
  }, [editText, editingId]);

  const handleSaveEdit = async (item: Item) => {
    await updateItemText(item.id, editText, item.status);
    setEditingId(null);
  };

  const handleFinishReview = async () => {
    await updateTaskStatus(currentTask.id, 'completed');
    onNext();
  };

  const handleRetranslateDone = async () => {
    if (currentTask) {
      await fetchItems(currentTask.id);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-lg">
        <div className="flex items-center gap-md">
          <h3 className="section-title" style={{ marginBottom: 0 }}>审校翻译</h3>
          <span className="text-xs text-secondary">已确认 {reviewedCount}/{totalCount}</span>
        </div>
        <div className="flex gap-sm" style={{ minHeight: 28 }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleFinishReview}
            disabled={reviewedCount === 0}
            style={{ visibility: reviewedCount > 0 ? 'visible' : 'hidden' }}
          >
            完成审校 ({reviewedCount})
          </button>
        </div>
      </div>

      {/* Language Switcher + Filter */}
      <div className="flex items-center gap-md mb-lg">
        <div className="flex gap-sm items-center">
          <span className="text-xs text-secondary">语言:</span>
          {targetLangs.map((lang) => (
            <button
              key={lang}
              className={`pill ${(activeLang || targetLangs[0]) === lang ? 'pill-active' : ''}`}
              onClick={() => changeLang(lang)}
            >
              {lang}
            </button>
          ))}
        </div>
        <div className="divider" style={{ width: 1, height: 20, alignSelf: 'center' }} />
        <div className="flex gap-sm items-center">
          <span className="text-xs text-secondary">筛选:</span>
          {(['all', 'translated', 'reviewed', 'rejected', 'empty_source'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              className={`pill ${filter === tab ? 'pill-active' : ''}`}
              onClick={() => changeFilter(tab)}
            >
              {{ all: '全部', translated: '已翻译', reviewed: '已审校', rejected: '已拒绝', empty_source: '原文为空' }[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Replace Bar */}
      <div className="flex items-center gap-sm mb-md" style={{ flexWrap: 'wrap' }}>
        <div style={{ flex: 1, maxWidth: 280, position: 'relative' }}>
          <input
            className="input"
            type="text"
            placeholder={caseSensitive ? '区分大小写搜索...' : '搜索原文/译文...'}
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            style={{ paddingLeft: 'var(--space-lg)', width: '100%' }}
          />
          {searchQuery && (
            <span className="text-xs text-secondary" style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              {searchMatchCount > 0 ? `${searchIdx + 1}/${searchMatchCount}` : '0'}
            </span>
          )}
        </div>
        <button
          className={`pill ${caseSensitive ? 'pill-active' : ''}`}
          onClick={() => setCaseSensitive(!caseSensitive)}
          style={{ fontSize: 'var(--font-size-xs)' }}
        >
          Aa
        </button>
        {searchQuery && searchMatchCount > 0 && (
          <div className="flex gap-xs">
            <button className="btn btn-secondary btn-sm" onClick={searchPrev}>&uarr;</button>
            <button className="btn btn-secondary btn-sm" onClick={searchNext}>&darr;</button>
          </div>
        )}
        {searchQuery && searchMatchCount > 0 && (
          <>
            <input
              className="input"
              type="text"
              placeholder="替换为..."
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              style={{ width: 160 }}
            />
            <button
              className="btn btn-warning btn-sm"
              onClick={handleReplaceAll}
              disabled={!replaceText || replacing}
            >
              {replacing ? '替换中...' : `替换全部 (${searchMatchCount})`}
            </button>
          </>
        )}
        {searchQuery && searchMatchCount === 0 && (
          <span className="text-xs text-tertiary">无匹配</span>
        )}
      </div>

      {/* Batch action bar */}
      {selectableItems.length > 0 && (
        <div className="flex items-center gap-md" style={{
          padding: 'var(--space-sm) var(--space-xs)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: 'var(--bg)',
          borderBottom: selectedIds.size > 0 ? '1px solid var(--border)' : 'none',
        }}>
          <label className="flex items-center gap-xs text-sm text-secondary" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
            全选 ({selectableItems.length})
          </label>
          {selectedIds.size > 0 && (
            <button
              className="btn btn-primary btn-sm"
              onClick={handleBatchConfirm}
              disabled={batchConfirming}
            >
              {batchConfirming ? '确认中...' : `批量确认 (${selectedIds.size})`}
            </button>
          )}
        </div>
      )}

      {/* Review Table */}
      <div style={{ flex: 1, overflowY: 'scroll', minHeight: 0 }}>
        {searchedItems.length > 0 ? (
          searchedItems.map((item) => {
            const isSelectable = item.status === 'translated' || item.status === 'rejected';
            const isSelected = selectedIds.has(item.id);
            const isSearchMatch = searchQuery && searchMatchCount > 0 && searchedItems[searchIdx]?.id === item.id;
            return (
            <div
              key={item.id}
              ref={(el) => { if (el) itemRefs.current.set(item.id, el); }}
              className="card mb-sm"
              onClick={() => { if (isSelectable) toggleSelect(item.id); }}
              style={{
                padding: 'var(--space-md) var(--space-lg)',
                cursor: isSelectable ? 'pointer' : 'default',
                border: isSearchMatch ? '1px solid var(--warning)' : isSelected ? '1px solid var(--accent)' : '1px solid transparent',
                background: isSearchMatch ? 'var(--bg-warning)' : isSelected ? 'var(--bg-accent)' : undefined,
                scrollMarginTop: 80,
              }}
            >
              <div className="flex items-start gap-md">
                {/* Checkbox */}
                {isSelectable && (
                  <input
                    type="checkbox"
                    checked={isSelected}
                    readOnly
                    style={{ marginTop: 4, flexShrink: 0, pointerEvents: 'none' }}
                  />
                )}
                {!isSelectable && <span style={{ width: 16, flexShrink: 0 }} />}

                {/* Source + Translation — fixed 50/50 split */}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', gap: 'var(--space-md)' }}>
                  <div style={{ width: '50%', flexShrink: 0, overflow: 'hidden' }}>
                    <div className="text-xs text-tertiary mb-xs">源文</div>
                    <div className="text-sm text-primary" style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                      {highlightMatch(item.source_text, searchQuery, caseSensitive) || <span className="text-tertiary">(空)</span>}
                    </div>
                  </div>

                  <div style={{ width: '50%', flexShrink: 0, overflow: 'hidden' }}>
                    <div className="text-xs text-tertiary mb-xs">
                      译文
                      <span className={`badge ${item.status === 'reviewed' ? 'badge-success' : item.status === 'translated' ? 'badge-accent' : 'badge-muted'}`} style={{ marginLeft: 6 }}>
                        {item.status === 'reviewed' ? '已确认' : item.status === 'translated' ? '待确认' : item.status === 'rejected' ? '已拒绝' : '待翻译'}
                      </span>
                    </div>

                    {editingId === item.id ? (
                      <div style={{ width: '100%' }}>
                        <textarea
                          ref={editRef}
                          className="textarea text-sm"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          style={{ width: '100%', resize: 'none', overflow: 'hidden', lineHeight: 1.5, minHeight: '2.5em' }}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="flex gap-xs mt-xs">
                          <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); handleSaveEdit(item); }}>
                            保存
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); setEditingId(null); }}>
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-primary" style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                        {item.translated_text
                          ? highlightMatch(item.translated_text, searchQuery, caseSensitive)
                          : <span className="text-tertiary">(未翻译)</span>}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions — stop propagation to prevent card toggle */}
                <div className="flex flex-col gap-xs" style={{ minWidth: 60 }} onClick={(e) => e.stopPropagation()}>
                  {editingId !== item.id && (
                    <>
                      {item.status === 'translated' && (
                        <button className="btn btn-primary btn-sm" onClick={() => handleApprove(item)}>
                          确认
                        </button>
                      )}
                      <button className="btn btn-secondary btn-sm" onClick={() => handleStartEdit(item)}>
                        编辑
                      </button>
                      {item.status !== 'reviewed' && (
                        <button className="btn btn-warning btn-sm" onClick={() => handleRetranslate(item)}>
                          重翻
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
            );
          })
        ) : (
          <div className="empty-state text-sm">
            {searchQuery ? '无匹配结果' : '当前筛选下无条目'}
          </div>
        )}
      </div>

      {/* Retranslate Popover */}
      {retranslateItem && (
        <RetranslatePopover
          itemId={retranslateItem.id}
          sourceText={retranslateItem.source_text}
          currentTranslation={retranslateItem.translated_text}
          targetLang={retranslateItem.target_lang}
          onClose={() => setRetranslateItem(null)}
          onDone={handleRetranslateDone}
        />
      )}
    </div>
  );
}
