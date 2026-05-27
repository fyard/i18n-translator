const steps = [
  { num: 1, label: '创建' },
  { num: 2, label: '预览' },
  { num: 3, label: '翻译' },
  { num: 4, label: '审校' },
  { num: 5, label: '导出' },
];

interface StepIndicatorProps {
  current: number; // 1-based
}

export default function StepIndicator({ current }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-sm" style={{ padding: 'var(--space-lg) 0' }}>
      {steps.map((step, i) => {
        const isDone = current > step.num;
        const isActive = current === step.num;

        return (
          <div key={step.num} className="flex items-center gap-sm">
            {i > 0 && (
              <div style={{
                width: 32,
                height: 1,
                background: isDone ? 'var(--accent)' : 'var(--border)',
                transition: 'background var(--transition-normal)',
              }} />
            )}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: isActive ? 'var(--accent)' : isDone ? 'var(--success)' : 'var(--text-tertiary)',
              fontWeight: isActive ? 600 : 400,
              fontSize: 'var(--font-size-sm)',
              transition: 'color var(--transition-normal)',
            }}>
              <span style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: isActive ? 'var(--accent)' : isDone ? 'var(--success)' : 'var(--bg-hover)',
                color: isActive || isDone ? 'var(--text-inverse)' : 'var(--text-secondary)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 700,
                flexShrink: 0,
                transition: 'background var(--transition-normal)',
              }}>
                {isDone ? '✓' : step.num}
              </span>
              {step.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
