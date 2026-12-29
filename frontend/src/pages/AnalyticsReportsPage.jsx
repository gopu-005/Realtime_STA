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

const COLORS = ['#10B981', '#F59E0B', '#F97316', '#DC2626'];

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

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading analytics...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gov-navy">Analytics & De-Identified Reports</h2>
          <p className="text-xs text-slate-500">All statistics are queried directly from the relational database.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleDownload('csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => handleDownload('pdf')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gov-navy hover:bg-gov-blue text-white text-xs font-medium"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Total Sessions</div>
          <div className="text-2xl font-bold text-gov-navy mt-1">{stats?.total_sessions ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Pending Reviews</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{stats?.pending_reviews ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Completed Reviews</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{stats?.completed_reviews ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gov-border p-4">
          <div className="text-xs text-slate-500">Avg Processing Time</div>
          <div className="text-2xl font-bold text-gov-blue mt-1">{stats?.avg_processing_time_ms ?? 0} ms</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gov-navy mb-4">Risk Category Breakdown</h3>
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

        <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gov-navy mb-4">Language-Wise Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.language_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="language" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2A7B88" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
