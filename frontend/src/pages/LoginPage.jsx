import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      if (user.role === 'counsellor') {
        navigate('/dashboard/counsellor');
      } else {
        navigate('/dashboard/officer');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (u, p) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="max-w-md mx-auto mt-6 bg-white rounded-xl border border-gov-border p-6 lg:p-8 shadow-sm space-y-5">
      <div className="text-center space-y-1">
        <div className="w-12 h-12 rounded-full bg-gov-navy/10 text-gov-navy flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-gov-navy">Authorized Staff Login</h2>
        <p className="text-xs text-slate-500">NHAA 14566 Screening & Case Management Console</p>
      </div>

      {error && <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Username</label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gov-teal"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gov-teal"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-gov-navy hover:bg-gov-blue text-white font-medium text-sm py-2.5 rounded-lg transition disabled:opacity-50"
        >
          <Lock className="w-4 h-4" />
          <span>{loading ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </form>

      <div className="border-t border-slate-200 pt-4">
        <div className="text-[11px] text-slate-500 mb-2 font-medium">Prototype Demo Accounts (Synthetic):</div>
        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => fillDemo('admin', 'Admin@14566!')}
            className="px-2 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
          >
            Admin
          </button>
          <button
            type="button"
            onClick={() => fillDemo('officer1', 'Officer@14566!')}
            className="px-2 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
          >
            Officer
          </button>
          <button
            type="button"
            onClick={() => fillDemo('counsellor1', 'Counsellor@14566!')}
            className="px-2 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
          >
            Counsellor
          </button>
        </div>
      </div>
    </div>
  );
}
