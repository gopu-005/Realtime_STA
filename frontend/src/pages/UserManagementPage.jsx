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
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Staff Account &amp; Role Management</h2>
        <p className="text-xs text-secondary-muted mt-0.5">Create and manage authorized officers, counsellors, and administrators.</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-[#E8F3EE] border border-[#C5E0D3] text-[#1D5B43] text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{err}</div>}

      <form onSubmit={handleCreate} className="surface-card p-5 grid sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1">Username</label>
          <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="input-field py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1">Full Name</label>
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1">Email</label>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field py-1.5 text-xs" />
        </div>
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1">Password (min 8)</label>
          <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field py-1.5 text-xs" />
        </div>
        <div className="flex gap-2">
          <select value={form.role_name} onChange={(e) => setForm({ ...form, role_name: e.target.value })} className="input-field py-1.5 text-xs">
            <option value="officer">Officer</option>
            <option value="counsellor">Counsellor</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="btn-tertiary py-1.5 px-3 text-xs shrink-0">
            <UserPlus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </form>

      <div className="surface-card p-4 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-primary-subtle text-secondary-heading border-b border-primary-border">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Username</th>
              <th className="py-2.5 px-3 font-semibold">Full Name</th>
              <th className="py-2.5 px-3 font-semibold">Email</th>
              <th className="py-2.5 px-3 font-semibold">Role</th>
              <th className="py-2.5 px-3 font-semibold">Status</th>
              <th className="py-2.5 px-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-border">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-primary-canvas transition-colors">
                <td className="py-2.5 px-3 font-mono font-medium text-secondary-heading">{u.username}</td>
                <td className="py-2.5 px-3">{u.full_name}</td>
                <td className="py-2.5 px-3">{u.email}</td>
                <td className="py-2.5 px-3 uppercase">{u.role}</td>
                <td className="py-2.5 px-3">{u.is_active ? 'Active' : 'Inactive'}</td>
                <td className="py-2.5 px-3">
                  <button onClick={() => toggleActive(u)} className="text-tertiary-accent font-medium hover:underline">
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
