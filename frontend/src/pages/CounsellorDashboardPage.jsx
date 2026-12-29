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

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading counsellor review queue...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gov-navy">Counsellor Human-Review Queue</h2>
        <p className="text-xs text-slate-500">
          Verify AI-generated indicators, override if needed with clinical rationale, and record support actions.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Awaiting Human Review</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{pending.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Completed Reviews</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{stats?.completed_reviews ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Critical Cases</div>
          <div className="text-2xl font-bold text-red-700 mt-1">{stats?.critical_risk ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">High Risk Cases</div>
          <div className="text-2xl font-bold text-orange-600 mt-1">{stats?.high_risk ?? 0}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <ClipboardCheck className="w-5 h-5 text-gov-teal" />
          <h3 className="text-sm font-semibold text-gov-navy">Cases Awaiting Action</h3>
        </div>
        {pending.length === 0 ? (
          <div className="text-xs text-slate-500 py-8 text-center">No cases currently awaiting human review.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Session Code</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">SVI Score</th>
                  <th className="py-2.5 px-3">AI Risk</th>
                  <th className="py-2.5 px-3">Assigned To</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pending.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-gov-navy flex items-center gap-1.5">
                      {c.immediate_safety_flag && <ShieldAlert className="w-4 h-4 text-red-600" />}
                      <span>{c.session_code}</span>
                    </td>
                    <td className="py-2.5 px-3 uppercase font-semibold">{c.priority_level}</td>
                    <td className="py-2.5 px-3">{c.svi_score !== null ? c.svi_score : '—'}</td>
                    <td className="py-2.5 px-3"><RiskBadge category={c.ai_risk_category} /></td>
                    <td className="py-2.5 px-3">{c.assigned_to || 'Unassigned'}</td>
                    <td className="py-2.5 px-3">
                      <Link
                        to={`/dashboard/cases/${c.id}`}
                        className="px-3 py-1 rounded bg-gov-navy text-white hover:bg-gov-blue inline-block"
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
