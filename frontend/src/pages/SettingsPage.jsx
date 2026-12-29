import React, { useEffect, useState } from 'react';
import api from '../services/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/settings').then((res) => setSettings(res.data || []));
  }, []);

  const handleSave = async (key, value) => {
    setMsg('');
    await api.put(`/settings/${key}`, { value });
    setMsg(`Updated '${key}' successfully.`);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gov-navy">System & SVI Threshold Settings</h2>
        <p className="text-xs text-slate-500">
          Configure prototype SVI risk bands and retention policies. Changes are audit-logged.
        </p>
      </div>

      {msg && <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">{msg}</div>}

      <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm divide-y divide-slate-100">
        {settings.map((s) => (
          <div key={s.key} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-md">
              <div className="text-sm font-semibold text-gov-navy">{s.key}</div>
              <div className="text-xs text-slate-500">{s.description}</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={s.value}
                onChange={(e) =>
                  setSettings((prev) => prev.map((x) => (x.key === s.key ? { ...x, value: e.target.value } : x)))
                }
                className="w-28 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <button
                onClick={() => handleSave(s.key, s.value)}
                className="px-3 py-1.5 rounded bg-gov-navy text-white text-xs font-medium"
              >
                Save
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
