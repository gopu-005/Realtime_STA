import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { PhoneCall, ShieldCheck } from 'lucide-react';

export default function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-primary-canvas text-secondary-body">
      <div className="bg-[#8E2F20] text-primary-surface text-xs py-2 px-4 text-center flex items-center justify-center gap-2 tracking-wide">
        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
        <span>
          In immediate physical danger? Call <strong className="font-semibold">112</strong> (Emergency) &middot; Women Helpline:{' '}
          <strong className="font-semibold">181</strong> &middot; Tele-MANAS: <strong className="font-semibold">14416</strong>
        </span>
      </div>

      <header className="bg-primary-shell text-secondary-onShell border-b border-primary-shellHover">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-tertiary-accent/30 border border-secondary-onShell/15 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-secondary-onShell" />
            </div>
            <div>
              <h1 className="font-heading font-semibold text-base sm:text-lg text-primary-surface leading-tight">
                NHAA 14566 — Support Screening Portal
              </h1>
              <p className="text-xs text-secondary-onShellMuted">
                Stress & Trauma Triage Assistance
              </p>
            </div>
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/consent" className="text-secondary-onShellMuted hover:text-primary-surface transition-colors">
              Privacy & Consent
            </Link>
            <Link to="/resources" className="text-secondary-onShellMuted hover:text-primary-surface transition-colors">
              Support Resources
            </Link>
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-tertiary-base hover:bg-tertiary-hover text-primary-surface font-medium text-xs sm:text-sm transition-colors shadow-sm"
            >
              Staff Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <Outlet />
      </main>

      <footer className="bg-primary-surface border-t border-primary-border py-4 px-4 text-center text-xs text-secondary-muted">
        Prototype Screening &amp; Triage Support System (NHAA 14566). Not a medical diagnosis tool or an officially integrated service without formal authorization.
      </footer>
    </div>
  );
}
