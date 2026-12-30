import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../services/api';
import type {
  AdminStats,
  PageRoute,
  RecognitionHistoryEntry,
  SignCategory,
  SignEntry,
  User,
} from '../types';

interface AdminPageProps {
  user: User | null;
  token: string | null;
  signs: SignEntry[];
  onSignsChanged: () => void;
  onAuthSuccess: (token: string, user: User) => void;
  onNavigate: (route: PageRoute) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  token,
  signs,
  onSignsChanged,
  onAuthSuccess,
  onNavigate,
  onNotify,
}) => {
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [tab, setTab] = useState<'stats' | 'users' | 'activity' | 'dictionary'>('stats');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [activity, setActivity] = useState<RecognitionHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);

  // First-run admin bootstrap form
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupError, setSetupError] = useState('');
  const [settingUp, setSettingUp] = useState(false);

  // Add dictionary sign form
  const [signName, setSignName] = useState('');
  const [meaning, setMeaning] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SignCategory>('Common Words');
  const [fingerHint, setFingerHint] = useState('');
  const [supportedByModel, setSupportedByModel] = useState(false);
  const [addingSign, setAddingSign] = useState(false);

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => setAdminConfigured(res.adminConfigured))
      .catch(() => setAdminConfigured(true));
  }, []);

  useEffect(() => {
    if (!token || user?.role !== 'ADMIN') return;
    setLoading(true);
    Promise.all([
      api.getAdminStats(token),
      api.getAdminUsers(token),
      api.getAdminActivity(token),
    ])
      .then(([st, us, ac]) => {
        setStats(st.stats);
        setUsers(us.users);
        setActivity(ac.activity);
      })
      .catch(() => onNotify('Unable to load admin data.', 'error'))
      .finally(() => setLoading(false));
  }, [token, user?.role, onNotify]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    setSettingUp(true);
    try {
      const res = await api.bootstrapAdmin({
        name: setupName,
        email: setupEmail,
        password: setupPassword,
      });
      setAdminConfigured(true);
      onNotify('Administrator account configured.', 'success');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setSetupError(err instanceof ApiError ? err.message : 'Unable to claim administrator access.');
    } finally {
      setSettingUp(false);
    }
  };

  const handleAddSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setAddingSign(true);
    try {
      await api.addSign(token, {
        signName,
        meaning,
        description,
        category,
        fingerHint,
        supportedByModel,
      });
      setSignName('');
      setMeaning('');
      setDescription('');
      setFingerHint('');
      setSupportedByModel(false);
      onSignsChanged();
      const updatedStats = await api.getAdminStats(token);
      setStats(updatedStats.stats);
      onNotify('Sign entry added to dictionary.', 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Failed to add sign.', 'error');
    } finally {
      setAddingSign(false);
    }
  };

  const handleDeleteSign = async (id: number, name: string) => {
    if (!token) return;
    try {
      await api.deleteSign(token, id);
      onSignsChanged();
      const updatedStats = await api.getAdminStats(token);
      setStats(updatedStats.stats);
      onNotify(`Removed "${name}" from dictionary.`, 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Failed to remove sign.', 'error');
    }
  };

  // Inline first-run Admin Setup / Claim form when no admin exists yet
  if (adminConfigured === false) {
    return (
      <div className="max-w-lg mx-auto rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8">
        <div className="flex items-center gap-2 text-violet-700 dark:text-violet-400 text-xs font-medium mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>First-Run Administrator Setup</span>
        </div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Claim the Admin Account
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          No administrator account has been created yet. Set up your admin credentials below to
          unlock dictionary management, user overview, and application statistics. This setup form
          locks permanently once completed.
        </p>

        {setupError && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-300">
            {setupError}
          </div>
        )}

        <form onSubmit={handleBootstrap} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Administrator Name
            </label>
            <input
              type="text"
              required
              value={setupName}
              onChange={(e) => setSetupName(e.target.value)}
              placeholder="Project Admin"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Administrator Email
            </label>
            <input
              type="email"
              required
              value={setupEmail}
              onChange={(e) => setSetupEmail(e.target.value)}
              placeholder="admin@signspeak.local"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Strong Password
            </label>
            <input
              type="password"
              required
              value={setupPassword}
              onChange={(e) => setSetupPassword(e.target.value)}
              placeholder="Min 8 chars, letters + numbers"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={settingUp}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {settingUp && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Create Admin Account</span>
          </button>
        </form>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="max-w-lg mx-auto py-16 text-center rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8">
        <ShieldCheck className="w-8 h-8 text-violet-600 dark:text-violet-400 mx-auto mb-3" />
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Sign in with an administrator account to view registered users, recognition activity, and
          manage dictionary entries.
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Monitor registered users, recognition activity, and manage supported dictionary signs.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 w-fit">
        {(
          [
            ['stats', 'Statistics'],
            ['users', `Users (${users.length})`],
            ['activity', `Activity (${activity.length})`],
            ['dictionary', `Dictionary (${signs.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === key
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading admin overview...</span>
        </div>
      ) : tab === 'stats' && stats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              ['Registered Users', stats.totalUsers],
              ['Total Recognitions', stats.totalRecognitions],
              ['Saved Sentences', stats.totalSentences],
              ['Dictionary Signs', stats.totalSigns],
              ['KNN Samples', stats.totalTrainingSamples],
            ].map(([label, val]) => (
              <div
                key={label as string}
                className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                  {val}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
              Most Frequently Saved Signs
            </h2>
            {stats.topSigns.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No recognition activity logged yet.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.topSigns.map((s) => {
                  const max = Math.max(...stats.topSigns.map((t) => t.count), 1);
                  return (
                    <div key={s.word} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-slate-900 dark:text-white">{s.word}</span>
                        <span className="tabular-nums text-slate-500">{s.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-violet-500"
                          style={{ width: `${Math.round((s.count / max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'users' ? (
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] text-left text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">ID</th>
                  <th className="py-3 px-5 font-medium">Name</th>
                  <th className="py-3 px-5 font-medium">Email</th>
                  <th className="py-3 px-5 font-medium">Role</th>
                  <th className="py-3 px-5 font-medium text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-5 font-mono tabular-nums text-xs text-slate-500">
                      #{u.id}
                    </td>
                    <td className="py-3 px-5 font-medium text-slate-900 dark:text-white">
                      {u.name}
                    </td>
                    <td className="py-3 px-5 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="py-3 px-5 text-xs text-violet-700 dark:text-violet-400">
                      {u.role}
                    </td>
                    <td className="py-3 px-5 text-right text-xs tabular-nums text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'activity' ? (
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
          {activity.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] text-left text-xs text-slate-500">
                    <th className="py-3 px-5 font-medium">User</th>
                    <th className="py-3 px-5 font-medium">Recognized Text</th>
                    <th className="py-3 px-5 font-medium">Type</th>
                    <th className="py-3 px-5 font-medium text-right">Confidence</th>
                    <th className="py-3 px-5 font-medium text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activity.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-5 text-slate-700 dark:text-slate-300">
                        {item.userName || `User #${item.userId}`}
                      </td>
                      <td className="py-3 px-5 font-medium text-slate-900 dark:text-white">
                        {item.recognizedText}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-500">
                        {item.recognitionType.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {item.confidence !== null ? `${item.confidence}%` : '—'}
                      </td>
                      <td className="py-3 px-5 text-right text-xs tabular-nums text-slate-500">
                        {new Date(item.recognitionDate).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddSign}
            className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Add Dictionary Sign
            </h2>
            <input
              type="text"
              required
              value={signName}
              onChange={(e) => setSignName(e.target.value)}
              placeholder="Sign name (e.g. Please)"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
            <input
              type="text"
              required
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="Short meaning"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed hand gesture instructions..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SignCategory)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            >
              <option value="Common Words">Common Words</option>
              <option value="Alphabet">Alphabet</option>
              <option value="Numbers">Numbers</option>
              <option value="Custom">Custom</option>
            </select>
            <input
              type="text"
              value={fingerHint}
              onChange={(e) => setFingerHint(e.target.value)}
              placeholder="Quick finger hint (optional)"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
            />
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={supportedByModel}
                onChange={(e) => setSupportedByModel(e.target.checked)}
                className="accent-blue-600"
              />
              <span>Supported by active classifier</span>
            </label>
            <button
              type="submit"
              disabled={addingSign}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Sign</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {signs.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {s.signName}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      {s.category} · {s.supportedByModel ? 'Supported' : 'Reference'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{s.meaning}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSign(s.id, s.signName)}
                  aria-label={`Remove ${s.signName}`}
                  className="p-2 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
