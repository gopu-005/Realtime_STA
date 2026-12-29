import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import api from '../services/api';

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ username: '', email: '', full_name: '', password: '', role_name: 'officer' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadUsers = () => {
    api.get('/users').then((res) => setUsers(res.data || []));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/auth/register', form);
      setMsg('Staff account created.');
      setForm({ username: '', email: '', full_name: '', password: '', role_name: 'officer' });
      loadUsers();
    } catch (e2) {
      setErr(e2.response?.data?.detail || 'Could not create user.');
    }
  };

  const toggleActive = async (u) => {
    await api.put(`/users/${u.id}`, { is_active: !u.is_active });
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gov-navy">Staff Account & Role Management</h2>
        <p className="text-xs text-slate-500">Create and manage authorized officers, counsellors, and administrators.</p>
      </div>

      {msg && <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{err}</div>}

      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-gov-border p-5 shadow-sm grid sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Username</label>
          <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Password (min 8)</label>
          <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs" />
        </div>
        <div className="flex gap-2">
          <select value={form.role_name} onChange={(e) => setForm({ ...form, role_name: e.target.value })} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
            <option value="officer">Officer</option>
            <option value="counsellor">Counsellor</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-gov-navy text-white text-xs font-medium">
            <UserPlus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-gov-border p-4 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-600 border-b">
            <tr>
              <th className="py-2.5 px-3">Username</th>
              <th className="py-2.5 px-3">Full Name</th>
              <th className="py-2.5 px-3">Email</th>
              <th className="py-2.5 px-3">Role</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-2.5 px-3 font-medium">{u.username}</td>
                <td className="py-2.5 px-3">{u.full_name}</td>
                <td className="py-2.5 px-3">{u.email}</td>
                <td className="py-2.5 px-3 uppercase">{u.role}</td>
                <td className="py-2.5 px-3">{u.is_active ? 'Active' : 'Inactive'}</td>
                <td className="py-2.5 px-3">
                  <button onClick={() => toggleActive(u)} className="text-gov-blue hover:underline">
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
