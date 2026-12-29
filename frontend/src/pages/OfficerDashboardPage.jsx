import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { AlertCircle, PlusCircle, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import RiskBadge from '../components/RiskBadge';

export default function OfficerDashboardPage() {
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/dashboard/statistics'), api.get('/dashboard/risk-distribution')])
      .then(([sRes, cRes]) => {
        setStats(sRes.data);
        setCharts(cRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading dashboard metrics from database...</div>;

  const cards = [
    { label: 'Total Screenings', value: stats?.total_sessions ?? 0, color: 'text-gov-navy' },
    { label: 'Pending Reviews', value: stats?.pending_reviews ?? 0, color: 'text-amber-700' },
    { label: 'Low Risk', value: stats?.low_risk ?? 0, color: 'text-emerald-700' },
    { label: 'Moderate Risk', value: stats?.moderate_risk ?? 0, color: 'text-amber-600' },
    { label: 'High Risk', value: stats?.high_risk ?? 0, color: 'text-orange-600' },
    { label: 'Critical Risk', value: stats?.critical_risk ?? 0, color: 'text-red-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gov-navy">Helpline Officer Dashboard</h2>
          <p className="text-xs text-slate-500">Live database metrics for screening sessions and triage queue</p>
        </div>
        <Link
          to="/dashboard/screening/new"
          className="inline-flex items-center gap-2 bg-gov-navy hover:bg-gov-blue text-white text-xs font-medium px-4 py-2.5 rounded-lg"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Screening Session</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-gov-border p-4 shadow-sm">
            <div className="text-xs text-slate-500">{c.label}</div>
            <div className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gov-navy mb-4">Risk Category Distribution</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.risk_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1B4965" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gov-navy mb-4">Screening Activity Over Time</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts?.screening_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#2A7B88" fill="#99D5DC" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gov-navy">Recent Screening Sessions</h3>
          <Link to="/dashboard/cases" className="text-xs text-gov-blue hover:underline">View All Cases</Link>
        </div>
        {stats?.recent_cases?.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center flex flex-col items-center gap-2">
            <AlertCircle className="w-5 h-5 text-slate-400" />
            <span>No screening sessions recorded yet. Start a new screening session to see live data.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Session Code</th>
                  <th className="py-2.5 px-3">Language</th>
                  <th className="py-2.5 px-3">SVI</th>
                  <th className="py-2.5 px-3">AI Risk</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recent_cases.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-gov-navy flex items-center gap-1.5">
                      {c.immediate_safety_flag && <ShieldAlert className="w-3.5 h-3.5 text-red-600" />}
                      <span>{c.session_code}</span>
                    </td>
                    <td className="py-2.5 px-3 uppercase">{c.preferred_language}</td>
                    <td className="py-2.5 px-3 font-semibold">{c.svi_score !== null ? c.svi_score : '—'}</td>
                    <td className="py-2.5 px-3"><RiskBadge category={c.risk_category} /></td>
                    <td className="py-2.5 px-3 capitalize">{c.status.replaceAll('_', ' ')}</td>
                    <td className="py-2.5 px-3">
                      <Link to={`/dashboard/cases/${c.id}`} className="text-gov-blue hover:underline font-medium">
                        Open Case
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
