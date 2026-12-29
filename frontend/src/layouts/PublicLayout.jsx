import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { PhoneCall, ShieldCheck } from 'lucide-react';

export default function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-gov-light">
      <div className="bg-red-700 text-white text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2">
        <PhoneCall className="w-3.5 h-3.5" />
        <span>
          In immediate physical danger? Call <strong>112</strong> (Emergency) | Women Helpline: <strong>181</strong> | Tele-MANAS: <strong>14416</strong>
        </span>
      </div>

      <header className="bg-gov-navy text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-teal-400" />
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight">NHAA 14566 — Support Screening Portal</h1>
              <p className="text-xs text-slate-300">AI-Assisted Stress & Trauma Triage Prototype</p>
            </div>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/consent" className="hover:text-teal-300 transition">Privacy & Consent</Link>
            <Link to="/resources" className="hover:text-teal-300 transition">Support Resources</Link>
            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-lg bg-gov-teal hover:bg-teal-700 text-white font-medium transition"
            >
              Staff Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-gov-border py-4 px-4 text-center text-xs text-slate-500">
        Prototype Screening & Triage Support System (NHAA 14566). Not a medical diagnosis tool. Not an officially integrated service without formal authorization.
      </footer>
    </div>
  );
}
