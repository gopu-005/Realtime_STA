import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import RiskBadge from '../components/RiskBadge';

export default function AssessmentHistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/cases', { params: { page_size: 50 } })
      .then((res) => setItems(res.data.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Assessment History</h2>
        <p className="text-xs text-secondary-muted mt-0.5">Chronological record of completed and pending screening sessions.</p>
      </div>

      <div className="surface-card p-4 overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-secondary-muted">Loading history...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-primary-subtle text-secondary-heading border-b border-primary-border">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Session Code</th>
                <th className="py-2.5 px-3 font-semibold">Created</th>
                <th className="py-2.5 px-3 font-semibold">Language</th>
                <th className="py-2.5 px-3 font-semibold">SVI Score</th>
                <th className="py-2.5 px-3 font-semibold">AI Risk</th>
                <th className="py-2.5 px-3 font-semibold">Final Risk</th>
                <th className="py-2.5 px-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-border">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-primary-canvas transition-colors">
                  <td className="py-2.5 px-3 font-mono font-medium text-secondary-heading">{c.session_code}</td>
                  <td className="py-2.5 px-3 text-secondary-muted">{new Date(c.created_at).toLocaleString()}</td>
                  <td className="py-2.5 px-3 uppercase">{c.preferred_language}</td>
                  <td className="py-2.5 px-3 font-mono">{c.svi_score ?? '—'}</td>
                  <td className="py-2.5 px-3"><RiskBadge category={c.ai_risk_category} /></td>
                  <td className="py-2.5 px-3">{c.final_risk_category ? <RiskBadge category={c.final_risk_category} /> : 'Pending'}</td>
                  <td className="py-2.5 px-3">
                    <Link to={`/dashboard/cases/${c.id}`} className="text-tertiary-accent font-medium hover:underline">
                      View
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
