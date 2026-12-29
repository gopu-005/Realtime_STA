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
        <h2 className="text-xl font-bold text-gov-navy">Assessment History</h2>
        <p className="text-xs text-slate-500">Chronological record of completed and pending screening sessions.</p>
      </div>

      <div className="bg-white rounded-xl border border-gov-border p-4 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading history...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b">
              <tr>
                <th className="py-2.5 px-3">Session Code</th>
                <th className="py-2.5 px-3">Created</th>
                <th className="py-2.5 px-3">Language</th>
                <th className="py-2.5 px-3">SVI Score</th>
                <th className="py-2.5 px-3">AI Risk</th>
                <th className="py-2.5 px-3">Final Risk</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 px-3 font-medium text-gov-navy">{c.session_code}</td>
                  <td className="py-2.5 px-3 text-slate-500">{new Date(c.created_at).toLocaleString()}</td>
                  <td className="py-2.5 px-3 uppercase">{c.preferred_language}</td>
                  <td className="py-2.5 px-3">{c.svi_score ?? '—'}</td>
                  <td className="py-2.5 px-3"><RiskBadge category={c.ai_risk_category} /></td>
                  <td className="py-2.5 px-3">{c.final_risk_category ? <RiskBadge category={c.final_risk_category} /> : 'Pending'}</td>
                  <td className="py-2.5 px-3">
                    <Link to={`/dashboard/cases/${c.id}`} className="text-gov-blue hover:underline">View</Link>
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
