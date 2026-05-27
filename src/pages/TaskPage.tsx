import { useState, useEffect, useRef } from 'react';
import { useTaskStore } from '../stores/taskStore';
import StepIndicator from '../components/StepIndicator';
import TaskList from '../components/TaskList';
import TaskSetup from '../components/TaskSetup';
import TaskPreview from '../components/TaskPreview';
import TaskProgress from '../components/TaskProgress';
import TaskReview from '../components/TaskReview';
import TaskExport from '../components/TaskExport';
import ConfirmDialog from '../components/ConfirmDialog';

function deriveStep(status: string): number {
  switch (status) {
    case 'draft': return 2;
    case 'translating': return 3;
    case 'reviewing': return 4;
    case 'completed': return 5;
    default: return 2;
  }
}

type ViewMode = 'list' | 'create' | 'edit';

export default function TaskPage() {
  const { currentTask, translating, fetchItems, fetchAllTasks, deleteTask } = useTaskStore();
  const [mode, setMode] = useState<ViewMode>('list');
  const [currentStep, setCurrentStep] = useState(1);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const lastSelectedId = useRef<string | null>(null);

  useEffect(() => {
    fetchAllTasks();
  }, []);

  // When selecting a task from the list, sync step from status
  useEffect(() => {
    if (currentTask && currentTask.id !== lastSelectedId.current) {
      lastSelectedId.current = currentTask.id;
      const step = deriveStep(currentTask.status);
      setCurrentStep(step);
      setMode('list');
      fetchItems(currentTask.id);
    }
  }, [currentTask?.id]);

  // Sync step when task status changes
  useEffect(() => {
    if (currentTask && currentTask.id === lastSelectedId.current) {
      const step = deriveStep(currentTask.status);
      setCurrentStep(step);
    }
  }, [currentTask?.status]);

  const handleTaskCreated = () => {
    const task = useTaskStore.getState().currentTask;
    if (task) {
      lastSelectedId.current = task.id;
    }
    setMode('list');
    setCurrentStep(2);
  };

  const handleTaskUpdated = () => {
    setMode('list');
    setCurrentStep(2);
  };

  const handleCreateNew = () => {
    lastSelectedId.current = null;
    useTaskStore.getState().setCurrentTask(null);
    setMode('create');
    setCurrentStep(1);
  };

  const handleEdit = () => {
    setMode('edit');
  };

  const handleCancelEdit = () => {
    setMode('list');
    if (currentTask) {
      const step = deriveStep(currentTask.status);
      setCurrentStep(step);
    }
  };

  const handleDelete = async () => {
    if (!currentTask) return;
    await deleteTask(currentTask.id);
    setShowDeleteConfirm(false);
    lastSelectedId.current = null;
    setMode('list');
  };

  const canDelete = () => {
    if (!currentTask) return false;
    if (currentTask.status === 'translating' && translating) return false;
    return true;
  };

  const canEdit = () => {
    if (!currentTask) return false;
    const step = deriveStep(currentTask.status);
    // Steps 2-3 support edit, but not while translating
    if (currentTask.status === 'translating' && translating) return false;
    return step === 2 || step === 3;
  };

  const renderContent = () => {
    // Edit mode
    if (mode === 'edit' && currentTask) {
      return (
        <div style={{ padding: 'var(--space-lg)', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <StepIndicator current={1} />
          <div style={{ flex: 1, overflow: 'auto' }}>
            <TaskSetup
              editMode
              onCreated={() => {}}
              onUpdated={handleTaskUpdated}
              onCancelEdit={handleCancelEdit}
            />
          </div>
        </div>
      );
    }

    // Create mode
    if (mode === 'create') {
      return (
        <div style={{ padding: 'var(--space-lg)', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <StepIndicator current={1} />
          <div style={{ flex: 1, overflow: 'auto' }}>
            <TaskSetup onCreated={handleTaskCreated} />
          </div>
        </div>
      );
    }

    // No task selected
    if (!currentTask) {
      return (
        <div className="empty-state">
          请从左侧选择一个翻译任务，或点击"+"创建新任务
        </div>
      );
    }

    // Task selected — show workflow
    const showDeleteBtn = ['translating', 'reviewing', 'completed'].includes(currentTask.status)
      || (currentTask.status === 'draft' && currentStep >= 2);

    return (
      <div style={{ padding: 'var(--space-lg)', height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-sm)' }}>
          <StepIndicator current={currentStep} />
          <div className="flex gap-sm">
            {canEdit() && (
              <button className="btn btn-secondary btn-sm" onClick={handleEdit}>
                修改任务
              </button>
            )}
            {showDeleteBtn && canDelete() && (
              <button
                className="btn btn-danger btn-sm"
                onClick={() => setShowDeleteConfirm(true)}
              >
                删除任务
              </button>
            )}
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}>
          {currentStep === 1 && <TaskSetup onCreated={handleTaskCreated} />}
          {currentStep === 2 && (
            <TaskPreview
              onNext={() => setCurrentStep(3)}
              onBack={handleEdit}
            />
          )}
          {currentStep === 3 && (
            <TaskProgress
              onNext={() => setCurrentStep(4)}
              onEdit={handleEdit}
            />
          )}
          {currentStep === 4 && <TaskReview onNext={() => setCurrentStep(5)} />}
          {currentStep === 5 && <TaskExport />}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      {/* Left Sidebar — Task List */}
      <div style={{
        width: 260,
        padding: 'var(--space-lg)',
        borderRight: '1px solid var(--border)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <TaskList />
        <button
          className="btn btn-primary"
          onClick={handleCreateNew}
          style={{ width: '100%', marginTop: 'var(--space-md)' }}
        >
          + 新建任务
        </button>
      </div>

      {/* Right Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {renderContent()}
      </div>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="删除任务"
        message={`确定删除任务「${currentTask?.name || '未命名'}」吗？删除后无法恢复，其关联的翻译条目也将被删除。`}
        confirmLabel="删除"
      />
    </div>
  );
}
