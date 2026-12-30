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
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Immutable System Audit Logs</h2>
        <p className="text-xs text-secondary-muted mt-0.5">Security, authentication, case access, and review audit trail.</p>
      </div>

      <div className="surface-card p-4 overflow-x-auto">
        {loading ? (
          <div className="py-8 text-center text-xs text-secondary-muted">Loading audit logs...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-primary-subtle text-secondary-heading border-b border-primary-border">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Timestamp</th>
                <th className="py-2.5 px-3 font-semibold">Actor</th>
                <th className="py-2.5 px-3 font-semibold">Action</th>
                <th className="py-2.5 px-3 font-semibold">Resource</th>
                <th className="py-2.5 px-3 font-semibold">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-border">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-primary-canvas transition-colors">
                  <td className="py-2 px-3 font-mono text-secondary-muted">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="py-2 px-3 font-medium text-secondary-heading">{l.user}</td>
                  <td className="py-2 px-3">{l.action}</td>
                  <td className="py-2 px-3 font-mono">{l.resource_type} {l.resource_id ? `#${l.resource_id}` : ''}</td>
                  <td className="py-2 px-3 font-mono text-secondary-muted">{l.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
