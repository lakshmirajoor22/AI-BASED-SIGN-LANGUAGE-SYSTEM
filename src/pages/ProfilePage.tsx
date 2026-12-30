import React, { useEffect, useState } from 'react';
import { Loader2, Moon, Sun, LogOut } from 'lucide-react';
import { api, ApiError } from '../services/api';
import type { PageRoute, User } from '../types';

interface ProfilePageProps {
  user: User | null;
  token: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
  onNavigate: (route: PageRoute) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  token,
  theme,
  onToggleTheme,
  onUserUpdated,
  onLogout,
  onNavigate,
  onNotify,
}) => {
  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({
    recognitionCount: 0,
    savedSentenceCount: 0,
    trainingSampleCount: 0,
  });

  useEffect(() => {
    setName(user?.name ?? '');
    if (!token) return;
    api
      .getProfile(token)
      .then((res) => {
        setStats(res.stats);
        onUserUpdated(res.user);
      })
      .catch(() => {});
  }, [token]);

  if (!user || !token) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Sign in to manage your profile
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          View your account details, recognition statistics, and theme preferences.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      onNotify('Name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.updateProfile(token, name.trim());
      onUserUpdated(res.user);
      onNotify('Profile updated.', 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          User Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your SignSpeak AI account information and appearance settings.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">Recognitions Saved</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {stats.recognitionCount}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">Saved Sentences</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {stats.savedSentenceCount}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">KNN Samples</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-violet-700 dark:text-violet-400">
            {stats.trainingSampleCount}
          </p>
        </div>
      </div>

      {/* Account Form */}
      <form
        onSubmit={handleSave}
        className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              readOnly
              value={user.email}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400"
            />
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Role: {user.role} · Member since {new Date(user.createdAt).toLocaleDateString()}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Changes</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
