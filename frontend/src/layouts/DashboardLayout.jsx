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
    <div className="min-h-screen flex bg-gov-light">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-gov-navy text-white transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col`}
      >
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-teal-400" />
            <div>
              <div className="font-bold text-sm tracking-wide">NHAA 14566</div>
              <div className="text-[11px] text-slate-300">Trauma Screening Console</div>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-300">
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
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                    isActive
                      ? 'bg-gov-teal text-white font-medium'
                      : 'text-slate-200 hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-700 text-xs">
          <div className="font-medium text-white">{user?.full_name}</div>
          <div className="text-teal-300 uppercase tracking-wider text-[10px] mt-0.5">{role}</div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-gov-border px-4 lg:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-slate-200 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>Screening & Triage Aid Only — Mandatory Human Verification Required</span>
            </div>
          </div>
          <Link to="/resources" className="text-xs font-medium text-gov-blue hover:underline">
            Support Resources
          </Link>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
