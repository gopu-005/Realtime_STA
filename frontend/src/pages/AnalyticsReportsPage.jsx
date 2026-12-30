import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Download } from 'lucide-react';
import api from '../services/api';

const COLORS = ['#1F5C4E', '#C78D2B', '#B44C27', '#8E2F20'];

export default function AnalyticsReportsPage() {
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

  const handleDownload = async (format) => {
    const res = await api.get('/reports', {
      params: { format },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nhaa_14566_report.${format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) return <div className="p-8 text-center text-sm text-secondary-muted">Loading analytics...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-secondary-heading">Analytics &amp; De-Identified Reports</h2>
          <p className="text-xs text-secondary-muted mt-0.5">All statistics are queried directly from the relational database.</p>
        </div>
        <div className="flex gap-2.5">
          <button onClick={() => handleDownload('csv')} className="btn-secondary-outline text-xs">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={() => handleDownload('pdf')} className="btn-tertiary text-xs">
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Total Sessions</div>
          <div className="font-mono text-2xl font-bold text-secondary-heading mt-1.5">{stats?.total_sessions ?? 0}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Pending Reviews</div>
          <div className="font-mono text-2xl font-bold text-[#855814] mt-1.5">{stats?.pending_reviews ?? 0}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Completed Reviews</div>
          <div className="font-mono text-2xl font-bold text-[#1D5B43] mt-1.5">{stats?.completed_reviews ?? 0}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-secondary-muted">Avg Processing Time</div>
          <div className="font-mono text-2xl font-bold text-tertiary-accent mt-1.5">{stats?.avg_processing_time_ms ?? 0} ms</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="surface-card p-5">
          <h3 className="text-sm font-semibold text-secondary-heading mb-4">Risk Category Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts?.risk_distribution || []} dataKey="count" nameKey="name" outerRadius={85} label>
                  {(charts?.risk_distribution || []).map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <h3 className="text-sm font-semibold text-secondary-heading mb-4">Language-Wise Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.language_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D6" />
                <XAxis dataKey="language" tick={{ fontSize: 11, fill: '#414E4A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#414E4A' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1F5C4E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
