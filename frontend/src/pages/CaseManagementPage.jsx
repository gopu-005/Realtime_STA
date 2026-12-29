import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import RiskBadge from '../components/RiskBadge';

export default function CaseManagementPage() {
  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCases = () => {
    setLoading(true);
    api
      .get('/cases', {
        params: {
          search: search || undefined,
          risk_category: riskFilter || undefined,
          status: statusFilter || undefined,
        },
      })
      .then((res) => setCases(res.data.items || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCases();
  }, [riskFilter, statusFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gov-navy">Case Management</h2>
        <p className="text-xs text-slate-500">Filter, inspect, assign, and track all screening cases.</p>
      </div>

      <div className="bg-white rounded-xl border border-gov-border p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchCases()}
            placeholder="Search by session code..."
            className="text-sm w-full focus:outline-none"
          />
        </div>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">All Risk Levels</option>
          <option value="Low">Low</option>
          <option value="Moderate">Moderate</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="awaiting_review">Awaiting Review</option>
          <option value="reviewed">Reviewed</option>
          <option value="insufficient_evidence">Insufficient Evidence</option>
          <option value="closed">Closed</option>
        </select>
        <button onClick={fetchCases} className="px-4 py-2 rounded-lg bg-gov-navy text-white text-xs font-medium">
          Search
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gov-border p-4 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading cases...</div>
        ) : cases.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">No matching cases found.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Session Code</th>
                <th className="py-2.5 px-3">Complainant Ref</th>
                <th className="py-2.5 px-3">SVI</th>
                <th className="py-2.5 px-3">AI Risk</th>
                <th className="py-2.5 px-3">Human Decision</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Assigned</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cases.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-medium text-gov-navy flex items-center gap-1.5">
                    {c.immediate_safety_flag && <ShieldAlert className="w-3.5 h-3.5 text-red-600" />}
                    <span>{c.session_code}</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{c.complainant_reference}</td>
                  <td className="py-2.5 px-3 font-semibold">{c.svi_score !== null ? c.svi_score : '—'}</td>
                  <td className="py-2.5 px-3"><RiskBadge category={c.ai_risk_category} /></td>
                  <td className="py-2.5 px-3 capitalize">{c.human_decision || 'Pending'}</td>
                  <td className="py-2.5 px-3 capitalize">{c.status.replaceAll('_', ' ')}</td>
                  <td className="py-2.5 px-3">{c.assigned_to || '—'}</td>
                  <td className="py-2.5 px-3">
                    <Link to={`/dashboard/cases/${c.id}`} className="text-gov-blue hover:underline font-medium">
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
