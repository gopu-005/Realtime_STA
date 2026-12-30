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
        <h2 className="font-heading text-xl font-bold text-secondary-heading">System &amp; SVI Threshold Settings</h2>
        <p className="text-xs text-secondary-muted mt-0.5">
          Configure prototype SVI risk bands and retention policies. Changes are audit-logged.
        </p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-[#E8F3EE] border border-[#C5E0D3] text-[#1D5B43] text-xs">{msg}</div>}

      <div className="surface-card p-5 divide-y divide-primary-border">
        {settings.map((s) => (
          <div key={s.key} className="py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-md">
              <div className="font-mono text-sm font-semibold text-secondary-heading">{s.key}</div>
              <div className="text-xs text-secondary-muted mt-0.5">{s.description}</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={s.value}
                onChange={(e) =>
                  setSettings((prev) => prev.map((x) => (x.key === s.key ? { ...x, value: e.target.value } : x)))
                }
                className="input-field w-28 py-1.5 text-xs font-mono"
              />
              <button onClick={() => handleSave(s.key, s.value)} className="btn-tertiary py-1.5 px-3 text-xs">
                Save
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
