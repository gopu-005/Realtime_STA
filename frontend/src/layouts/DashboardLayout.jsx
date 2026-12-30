import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ClipboardCheck,
  FileText,
  FolderKanban,
  History,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role || '';

  const navItems = [
    { to: '/dashboard/officer', label: 'Officer Dashboard', icon: Activity, roles: ['admin', 'officer'] },
    { to: '/dashboard/counsellor', label: 'Counsellor Dashboard', icon: ClipboardCheck, roles: ['admin', 'counsellor'] },
    { to: '/dashboard/screening/new', label: 'New Screening', icon: PlusCircle, roles: ['admin', 'officer'] },
    { to: '/dashboard/cases', label: 'Case Management', icon: FolderKanban, roles: ['admin', 'officer', 'counsellor'] },
    { to: '/dashboard/history', label: 'Assessment History', icon: History, roles: ['admin', 'officer', 'counsellor'] },
    { to: '/dashboard/analytics', label: 'Analytics & Reports', icon: BarChart3, roles: ['admin', 'officer', 'counsellor'] },
    { to: '/dashboard/users', label: 'User Management', icon: Users, roles: ['admin'] },
    { to: '/dashboard/audit-logs', label: 'Audit Logs', icon: FileText, roles: ['admin'] },
    { to: '/dashboard/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
  ].filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-primary-canvas text-secondary-body">
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-primary-shell text-secondary-onShell transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col border-r border-primary-shellHover`}
      >
        <div className="p-5 border-b border-secondary-onShell/10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-tertiary-accent/40 border border-secondary-onShell/15 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-primary-surface" />
            </div>
            <div>
              <div className="font-heading font-semibold text-sm text-primary-surface tracking-wide">NHAA 14566</div>
              <div className="text-[11px] text-secondary-onShellMuted">Trauma Screening Console</div>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-secondary-onShellMuted hover:text-primary-surface">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-tertiary-accent text-primary-surface font-medium shadow-sm'
                      : 'text-secondary-onShellMuted hover:bg-primary-shellHover hover:text-primary-surface'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-secondary-onShell/10 text-xs">
          <div className="font-medium text-primary-surface">{user?.full_name}</div>
          <div className="text-secondary-onShellMuted uppercase tracking-wider text-[10px] mt-0.5">{role}</div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-primary-shellHover hover:bg-tertiary-base text-secondary-onShell hover:text-primary-surface transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-primary-surface border-b border-primary-border px-4 lg:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-primary-border text-secondary-heading hover:bg-primary-subtle"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#7C4A15] bg-[#FBF4E6] border border-[#EBD8B7] px-3 py-1.5 rounded-full">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>Screening &amp; Triage Aid Only — Mandatory Human Verification Required</span>
            </div>
          </div>
          <Link to="/resources" className="text-xs font-medium text-tertiary-accent hover:underline shrink-0">
            Support Resources
          </Link>
        </header>

        <main className="flex-1 p-4 lg:p-7 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
