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
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Case Management</h2>
        <p className="text-xs text-secondary-muted mt-0.5">Filter, inspect, assign, and track all screening cases.</p>
      </div>

      <div className="surface-card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 border border-primary-border bg-primary-canvas rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-secondary-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchCases()}
            placeholder="Search by session code..."
            className="text-sm w-full bg-transparent text-secondary-heading placeholder:text-secondary-muted focus:outline-none"
          />
        </div>
        <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="input-field w-auto text-xs">
          <option value="">All Risk Levels</option>
          <option value="Low">Low</option>
          <option value="Moderate">Moderate</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto text-xs">
          <option value="">All Statuses</option>
          <option value="awaiting_review">Awaiting Review</option>
          <option value="reviewed">Reviewed</option>
          <option value="insufficient_evidence">Insufficient Evidence</option>
          <option value="closed">Closed</option>
        </select>
        <button onClick={fetchCases} className="btn-tertiary text-xs py-2">
          Search
        </button>
      </div>

      <div className="surface-card p-4 overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-secondary-muted">Loading cases...</div>
        ) : cases.length === 0 ? (
          <div className="py-8 text-center text-xs text-secondary-muted">No matching cases found.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-primary-subtle text-secondary-heading border-b border-primary-border">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Session Code</th>
                <th className="py-2.5 px-3 font-semibold">Complainant Ref</th>
                <th className="py-2.5 px-3 font-semibold">SVI</th>
                <th className="py-2.5 px-3 font-semibold">AI Risk</th>
                <th className="py-2.5 px-3 font-semibold">Human Decision</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Assigned</th>
                <th className="py-2.5 px-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-border">
              {cases.map((c) => (
                <tr key={c.id} className="hover:bg-primary-canvas transition-colors">
                  <td className="py-2.5 px-3 font-mono font-medium text-secondary-heading flex items-center gap-1.5">
                    {c.immediate_safety_flag && <ShieldAlert className="w-3.5 h-3.5 text-[#8E241C]" />}
                    <span>{c.session_code}</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-secondary-body">{c.complainant_reference}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold">{c.svi_score !== null ? c.svi_score : '—'}</td>
                  <td className="py-2.5 px-3"><RiskBadge category={c.ai_risk_category} /></td>
                  <td className="py-2.5 px-3 capitalize">{c.human_decision || 'Pending'}</td>
                  <td className="py-2.5 px-3 capitalize">{c.status.replaceAll('_', ' ')}</td>
                  <td className="py-2.5 px-3">{c.assigned_to || '—'}</td>
                  <td className="py-2.5 px-3">
                    <Link to={`/dashboard/cases/${c.id}`} className="text-tertiary-accent hover:underline font-medium">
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
