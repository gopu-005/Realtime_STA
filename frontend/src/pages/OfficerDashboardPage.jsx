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

  if (loading) return <div className="p-8 text-center text-sm text-secondary-muted">Loading dashboard metrics from database...</div>;

  const cards = [
    { label: 'Total Screenings', value: stats?.total_sessions ?? 0, color: 'text-secondary-heading' },
    { label: 'Pending Reviews', value: stats?.pending_reviews ?? 0, color: 'text-[#855814]' },
    { label: 'Low Risk', value: stats?.low_risk ?? 0, color: 'text-[#1D5B43]' },
    { label: 'Moderate Risk', value: stats?.moderate_risk ?? 0, color: 'text-[#9C6514]' },
    { label: 'High Risk', value: stats?.high_risk ?? 0, color: 'text-tertiary-base' },
    { label: 'Critical Risk', value: stats?.critical_risk ?? 0, color: 'text-[#8E241C]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-secondary-heading">Helpline Officer Dashboard</h2>
          <p className="text-xs text-secondary-muted mt-0.5">Live database metrics for screening sessions and triage queue</p>
        </div>
        <Link to="/dashboard/screening/new" className="btn-tertiary text-xs">
          <PlusCircle className="w-4 h-4" />
          <span>New Screening Session</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {cards.map((c) => (
          <div key={c.label} className="surface-card p-4">
            <div className="text-xs text-secondary-muted">{c.label}</div>
            <div className={`font-mono text-2xl font-bold mt-1.5 tabular-nums ${c.color}`}>{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="surface-card p-5">
          <h3 className="text-sm font-semibold text-secondary-heading mb-4">Risk Category Distribution</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.risk_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D6" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#414E4A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#414E4A' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1F5C4E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <h3 className="text-sm font-semibold text-secondary-heading mb-4">Screening Activity Over Time</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts?.screening_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D6" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#414E4A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#414E4A' }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#B44C27" fill="#F0C8B6" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="surface-card p-5">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-sm font-semibold text-secondary-heading">Recent Screening Sessions</h3>
          <Link to="/dashboard/cases" className="text-xs font-medium text-tertiary-accent hover:underline">
            View All Cases
          </Link>
        </div>
        {stats?.recent_cases?.length === 0 ? (
          <div className="text-xs text-secondary-muted py-6 text-center flex flex-col items-center gap-2">
            <AlertCircle className="w-5 h-5 text-secondary-muted" />
            <span>No screening sessions recorded yet. Start a new screening session to see live data.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-primary-subtle text-secondary-heading border-b border-primary-border">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Session Code</th>
                  <th className="py-2.5 px-3 font-semibold">Language</th>
                  <th className="py-2.5 px-3 font-semibold">SVI</th>
                  <th className="py-2.5 px-3 font-semibold">AI Risk</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-border">
                {stats.recent_cases.map((c) => (
                  <tr key={c.id} className="hover:bg-primary-canvas transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-secondary-heading flex items-center gap-1.5">
                      {c.immediate_safety_flag && <ShieldAlert className="w-3.5 h-3.5 text-[#8E241C]" />}
                      <span>{c.session_code}</span>
                    </td>
                    <td className="py-2.5 px-3 uppercase">{c.preferred_language}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold">{c.svi_score !== null ? c.svi_score : '—'}</td>
                    <td className="py-2.5 px-3"><RiskBadge category={c.risk_category} /></td>
                    <td className="py-2.5 px-3 capitalize">{c.status.replaceAll('_', ' ')}</td>
                    <td className="py-2.5 px-3">
                      <Link to={`/dashboard/cases/${c.id}`} className="text-tertiary-accent hover:underline font-medium">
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
