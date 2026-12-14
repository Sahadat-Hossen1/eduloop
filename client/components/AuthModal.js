import { useState } from 'react';
import { X } from 'lucide-react';
import api from '../utils/api';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, user, onLogout }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? { name, email, password } : { email, password };
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem('skillflex_token', data.token);
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-skillflex-border bg-skillflex-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            {user ? 'Account' : isRegister ? 'Create SkillFlex Account' : 'Sign In to SkillFlex'}
          </h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {user ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-skillflex-border bg-skillflex-card p-4 text-sm">
              <p className="font-semibold text-white">{user.name}</p>
              <p className="text-gray-400">{user.email}</p>
              <span className="mt-2 inline-block rounded bg-skillflex-accent/20 px-2 py-0.5 text-xs font-medium text-blue-400">
                Role: {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full rounded-lg bg-red-600 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {error && (
              <div className="rounded-lg bg-red-500/10 p-2.5 text-xs text-red-400">{error}</div>
            )}
            {isRegister && (
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-skillflex-border bg-skillflex-card px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
              />
            )}
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-skillflex-border bg-skillflex-card px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-skillflex-border bg-skillflex-card px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-skillflex-accent py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Please wait...' : isRegister ? 'Register' : 'Sign In'}
            </button>
            <p className="text-center text-xs text-gray-400">
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                className="text-blue-400 hover:underline"
              >
                {isRegister ? 'Sign In' : 'Register'}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
