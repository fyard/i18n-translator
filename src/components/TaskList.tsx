import { useEffect, useState } from 'react';
import { useProductStore } from '../stores/productStore';
import { useTaskStore } from '../stores/taskStore';
import ConfirmDialog from './ConfirmDialog';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  draft: { label: '草稿', color: 'var(--text-secondary)', bg: 'var(--bg-hover)' },
  translating: { label: '翻译中', color: 'var(--warning)', bg: 'var(--bg-warning)' },
  reviewing: { label: '审校中', color: 'var(--accent)', bg: 'var(--bg-accent)' },
  completed: { label: '已完成', color: 'var(--success)', bg: 'var(--bg-success)' },
};

export default function TaskList() {
  const { tasks, currentTask, translating, fetchAllTasks, setCurrentTask, deleteTask } = useTaskStore();
  const { products, fetchProducts } = useProductStore();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    fetchAllTasks();
    fetchProducts();
  }, []);

  const handleSelectTask = (task: typeof tasks[0]) => {
    setCurrentTask(task);
  };

  const canDelete = (task: typeof tasks[0]) => {
    if (task.status === 'translating' && translating) return false;
    return true;
  };

  const getTaskProductName = (task: typeof tasks[0]) => {
    const product = products.find((p) => p.id === task.product_id);
    return product?.name || '未知产品';
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-lg">
        <h3 className="section-title" style={{ marginBottom: 0 }}>任务列表</h3>
        <span className="text-xs text-tertiary">{tasks.length} 个任务</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {tasks.map((task) => {
          const cfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.draft;
          const isActive = currentTask?.id === task.id;
          const taskDisplayName = task.name || '(未命名)';
          const showDelete = canDelete(task);

          return (
            <div
              key={task.id}
              className={`card card-hover ${isActive ? 'card-selected' : ''}`}
              style={{
                padding: '10px 14px',
                marginBottom: 'var(--space-xs)',
                cursor: 'pointer',
              }}
              onClick={() => handleSelectTask(task)}
              onMouseEnter={() => setHoveredId(task.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              {/* Top row: name + status */}
              <div className="flex items-center justify-between mb-xs">
                <span className="text-sm font-medium text-primary" style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1,
                  marginRight: 'var(--space-sm)',
                }}>
                  {taskDisplayName}
                </span>
                <span
                  className="badge"
                  style={{ background: cfg.bg, color: cfg.color, fontSize: 'var(--font-size-xs)', flexShrink: 0 }}
                >
                  {cfg.label}
                </span>
              </div>

              {/* Bottom row: meta + delete */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-tertiary" style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {task.source_lang} · {task.file_format} · {getTaskProductName(task)}
                </span>
                {showDelete && hoveredId === task.id && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={(e) => { e.stopPropagation(); setDeleteId(task.id); }}
                    style={{
                      color: 'var(--danger)',
                      fontSize: 'var(--font-size-xs)',
                      padding: '2px 6px',
                      flexShrink: 0,
                      marginLeft: 'var(--space-sm)',
                    }}
                  >
                    删除
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {tasks.length === 0 && (
          <div className="text-sm text-tertiary text-center" style={{ padding: 'var(--space-lg)' }}>
            暂无任务
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await deleteTask(deleteId);
            setDeleteId(null);
          }
        }}
        title="删除任务"
        message="确定删除此翻译任务吗？删除后无法恢复，其关联的翻译条目也将被删除。"
        confirmLabel="删除"
      />
    </div>
  );
}
