import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { path: '/products', label: '产品管理' },
  { path: '/providers', label: '模型配置' },
  { path: '/tasks', label: '翻译任务' },
];

export default function Layout() {
  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <aside style={{
        width: 'var(--sidebar-width)',
        height: '100%',
        background: 'var(--bg-sidebar)',
        backdropFilter: 'var(--sidebar-blur)',
        WebkitBackdropFilter: 'var(--sidebar-blur)',
        borderRight: '0.5px solid var(--border-light)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
      }}>
        <div style={{
          padding: '20px 16px 24px',
          fontSize: 'var(--font-size-lg)',
          fontWeight: 700,
          color: 'var(--text-primary)',
          letterSpacing: '-0.3px',
        }}>
          i18n Translator
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '0 8px', flex: 1 }}>
          {navItems.map(({ path, label }) => (
            <NavLink
              key={path}
              to={path}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                padding: '8px 12px',
                textDecoration: 'none',
                color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                background: isActive ? 'rgba(0, 122, 255, 0.08)' : 'transparent',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--font-size-base)',
                fontWeight: isActive ? 600 : 400,
                transition: 'all var(--transition-fast)',
              })}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div style={{
          padding: '12px 16px',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--text-tertiary)',
          borderTop: '0.5px solid var(--border-light)',
        }}>
          v0.1.0
        </div>
      </aside>
      <main style={{
        flex: 1,
        overflow: 'auto',
        background: 'var(--bg-page)',
      }}>
        <Outlet />
      </main>
    </div>
  );
}
