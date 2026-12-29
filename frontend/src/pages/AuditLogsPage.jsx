import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/audit-logs', { params: { page_size: 50 } })
      .then((res) => setLogs(res.data.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gov-navy">Immutable System Audit Logs</h2>
        <p className="text-xs text-slate-500">Security, authentication, case access, and review audit trail.</p>
      </div>

      <div className="bg-white rounded-xl border border-gov-border p-4 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading audit logs...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b">
              <tr>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Resource</th>
                <th className="py-2.5 px-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 px-3 text-slate-500">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="py-2 px-3 font-medium">{l.user}</td>
                  <td className="py-2 px-3">{l.action}</td>
                  <td className="py-2 px-3">{l.resource_type} {l.resource_id ? `#${l.resource_id}` : ''}</td>
                  <td className="py-2 px-3 text-slate-500">{l.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
