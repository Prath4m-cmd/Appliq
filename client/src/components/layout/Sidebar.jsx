import { Columns3, FileText, LayoutDashboard, LogOut, Settings, Table2, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Brand from './Brand.jsx';

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/applications', label: 'Applications', icon: Table2 },
  { to: '/pipeline', label: 'Pipeline', icon: Columns3 },
  { to: '/resumes', label: 'Resume Vault', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const initials = (user?.name || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-surface transition-transform duration-200 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Main navigation"
      >
        <div className="flex h-14 items-center justify-between px-4">
          <Brand />
          <button onClick={onClose} aria-label="Close menu" className="rounded-md p-1 text-faint hover:text-ink lg:hidden"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-0.5 px-3 py-3">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-accent/15 text-ink' : 'text-muted hover:bg-raised hover:text-ink'}`
              }
            >
              {({ isActive }) => (<><Icon size={17} className={isActive ? 'text-accent' : ''} />{label}</>)}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-semibold text-muted ring-1 ring-line-strong">{initials}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
              <p className="truncate text-xs text-faint">{user?.email}</p>
            </div>
            <button onClick={logout} aria-label="Log out" title="Log out" className="rounded-md p-1.5 text-faint hover:bg-raised hover:text-ink"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
