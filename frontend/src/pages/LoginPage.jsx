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
    <div className="max-w-md mx-auto mt-6 surface-card p-6 lg:p-8 space-y-5">
      <div className="text-center space-y-1.5">
        <div className="w-12 h-12 rounded-full bg-primary-shell/10 text-primary-shell flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Authorized Staff Login</h2>
        <p className="text-xs text-secondary-muted">NHAA 14566 Screening &amp; Case Management Console</p>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1.5">Username</label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1.5">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-tertiary w-full">
          <Lock className="w-4 h-4" />
          <span>{loading ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </form>

      <div className="border-t border-primary-border pt-4">
        <div className="text-[11px] text-secondary-muted mb-2 font-medium">Prototype Demo Accounts (Synthetic):</div>
        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => fillDemo('admin', 'Admin@14566!')}
            className="btn-secondary-outline py-1.5 text-xs"
          >
            Admin
          </button>
          <button
            type="button"
            onClick={() => fillDemo('officer1', 'Officer@14566!')}
            className="btn-secondary-outline py-1.5 text-xs"
          >
            Officer
          </button>
          <button
            type="button"
            onClick={() => fillDemo('counsellor1', 'Counsellor@14566!')}
            className="btn-secondary-outline py-1.5 text-xs"
          >
            Counsellor
          </button>
        </div>
      </div>
    </div>
  );
}
