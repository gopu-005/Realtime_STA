import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import RiskBadge from '../components/RiskBadge';

export default function CounsellorDashboardPage() {
  const [pending, setPending] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/reviews/pending'), api.get('/dashboard/statistics')])
      .then(([pRes, sRes]) => {
        setPending(pRes.data.items || []);
        setStats(sRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-sm text-secondary-muted">Loading counsellor review queue...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Counsellor Human-Review Queue</h2>
        <p className="text-xs text-secondary-muted mt-0.5">
          Verify AI-generated indicators, override if needed with clinical rationale, and record support actions.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Awaiting Human Review</div>
          <div className="font-mono text-2xl font-bold text-[#855814] mt-1.5">{pending.length}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Completed Reviews</div>
          <div className="font-mono text-2xl font-bold text-[#1D5B43] mt-1.5">{stats?.completed_reviews ?? 0}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Critical Cases</div>
          <div className="font-mono text-2xl font-bold text-[#8E241C] mt-1.5">{stats?.critical_risk ?? 0}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">High Risk Cases</div>
          <div className="font-mono text-2xl font-bold text-tertiary-base mt-1.5">{stats?.high_risk ?? 0}</div>
        </div>
      </div>

      <div className="surface-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <ClipboardCheck className="w-5 h-5 text-tertiary-accent" />
          <h3 className="text-sm font-semibold text-secondary-heading">Cases Awaiting Action</h3>
        </div>
        {pending.length === 0 ? (
          <div className="text-xs text-secondary-muted py-8 text-center">No cases currently awaiting human review.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-primary-subtle text-secondary-heading border-b border-primary-border">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Session Code</th>
                  <th className="py-2.5 px-3 font-semibold">Priority</th>
                  <th className="py-2.5 px-3 font-semibold">SVI Score</th>
                  <th className="py-2.5 px-3 font-semibold">AI Risk</th>
                  <th className="py-2.5 px-3 font-semibold">Assigned To</th>
                  <th className="py-2.5 px-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-border">
                {pending.map((c) => (
                  <tr key={c.id} className="hover:bg-primary-canvas transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-secondary-heading flex items-center gap-1.5">
                      {c.immediate_safety_flag && <ShieldAlert className="w-4 h-4 text-[#8E241C]" />}
                      <span>{c.session_code}</span>
                    </td>
                    <td className="py-2.5 px-3 uppercase font-semibold">{c.priority_level}</td>
                    <td className="py-2.5 px-3 font-mono">{c.svi_score !== null ? c.svi_score : '—'}</td>
                    <td className="py-2.5 px-3"><RiskBadge category={c.ai_risk_category} /></td>
                    <td className="py-2.5 px-3">{c.assigned_to || 'Unassigned'}</td>
                    <td className="py-2.5 px-3">
                      <Link
                        to={`/dashboard/cases/${c.id}`}
                        className="px-3 py-1.5 rounded-lg bg-tertiary-base hover:bg-tertiary-hover text-primary-surface font-medium inline-block transition-colors"
                      >
                        Review Case
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
