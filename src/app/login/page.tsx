'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AuthPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Team Member');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
      const payload = isSignUp
        ? { name, email, role, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong.');
        setLoading(false);
        return;
      }

      // Save logged-in user session info (without password) for UI display
      localStorage.setItem('kyvo_current_user', JSON.stringify(data.user));
      document.cookie = `kyvo_auth=true; path=/; max-age=${60 * 60 * 24 * 7}`;
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please check your connection.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        {/* Brand Header */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <img
            src="/digital-bros-logo.png"
            alt="Digital Bros"
            className="w-10 h-10 rounded-xl object-cover shrink-0 bg-black"
          />
          <span className="font-extrabold text-gray-900 text-2xl tracking-tight">
            Digital Bros
          </span>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setError('');
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              !isSignUp
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setError('');
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              isSignUp
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            New Member Setup
          </button>
        </div>

        <h1 className="text-xl font-bold text-gray-900 mb-1">
          {isSignUp ? 'Set up your workspace account' : 'Welcome back'}
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          {isSignUp
            ? 'Create your member profile to access the Digital Bros dashboard.'
            : 'Enter your credentials to open your Digital Bros workspace.'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Role / Department
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <option value="Super Admin">Super Admin</option>
                  <option value="HR Manager">HR Manager</option>
                  <option value="Sales Executive">Sales Executive</option>
                  <option value="Project Manager">Project Manager</option>
                  <option value="Accounts Lead">Accounts Lead</option>
                  <option value="Team Member">Team Member</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Work Email
            </label>
            <input
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-black font-bold text-sm rounded-lg transition-colors cursor-pointer mt-2"
          >
            {loading
              ? 'Please wait...'
              : isSignUp
              ? 'Create Account & Open Dashboard'
              : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}