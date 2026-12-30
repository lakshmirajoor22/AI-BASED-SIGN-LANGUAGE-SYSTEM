import React, { useEffect, useMemo, useState } from 'react';
import { Search, Trash2, Volume2, Star, Plus, Loader2 } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { speakText } from '../services/speech';
import type { PageRoute, RecognitionHistoryEntry, SavedSentence, User } from '../types';

interface HistoryPageProps {
  user: User | null;
  token: string | null;
  onNavigate: (route: PageRoute) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  user,
  token,
  onNavigate,
  onNotify,
}) => {
  const [tab, setTab] = useState<'history' | 'sentences'>('history');
  const [history, setHistory] = useState<RecognitionHistoryEntry[]>([]);
  const [sentences, setSentences] = useState<SavedSentence[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [newSentence, setNewSentence] = useState('');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([api.getHistory(token), api.getSentences(token)])
      .then(([h, s]) => {
        setHistory(h.history);
        setSentences(s.sentences);
      })
      .catch(() => onNotify('Failed to load history records.', 'error'))
      .finally(() => setLoading(false));
  }, [token, onNotify]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) =>
        h.recognizedText.toLowerCase().includes(q) ||
        h.recognitionType.toLowerCase().includes(q)
    );
  }, [history, search]);

  const filteredSentences = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sentences;
    return sentences.filter((s) => s.sentence.toLowerCase().includes(q));
  }, [sentences, search]);

  const handleDeleteHistory = async (id: number) => {
    if (!token) return;
    try {
      await api.deleteHistory(token, id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      onNotify('History entry deleted.', 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to delete entry.', 'error');
    }
  };

  const handleToggleFavorite = async (id: number) => {
    if (!token) return;
    try {
      const res = await api.toggleFavoriteSentence(token, id);
      setSentences((prev) => prev.map((s) => (s.id === id ? res.sentence : s)));
    } catch {
      onNotify('Failed to update favorite status.', 'error');
    }
  };

  const handleDeleteSentence = async (id: number) => {
    if (!token) return;
    try {
      await api.deleteSentence(token, id);
      setSentences((prev) => prev.filter((s) => s.id !== id));
      onNotify('Sentence removed.', 'success');
    } catch {
      onNotify('Failed to remove sentence.', 'error');
    }
  };

  const handleCreateSentence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newSentence.trim()) return;
    try {
      const res = await api.saveSentence(token, newSentence.trim());
      setSentences((prev) => [res.sentence, ...prev]);
      setNewSentence('');
      onNotify('Favorite sentence saved.', 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Failed to save sentence.', 'error');
    }
  };

  if (!user || !token) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Sign in to view your history
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Your recognized signs and favorite sentences are stored privately under your account.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Recognition History &amp; Saved Sentences
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search, listen to, favorite, or remove your saved sign records.
        </p>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 w-fit">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'history'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Recognition History ({history.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sentences')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'sentences'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Saved Sentences ({sentences.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'history' ? 'Search recognized text...' : 'Search sentences...'}
            className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading records...</span>
        </div>
      ) : tab === 'history' ? (
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
          {filteredHistory.length === 0 ? (
            <div className="py-14 text-center px-6">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No recognition entries found. Save a detected sign from the Live Recognition page.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('recognition')}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Open Camera
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] text-left text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5 font-medium">ID</th>
                    <th className="py-3 px-5 font-medium">Recognized Text</th>
                    <th className="py-3 px-5 font-medium">Type</th>
                    <th className="py-3 px-5 font-medium text-right">Confidence</th>
                    <th className="py-3 px-5 font-medium">Date &amp; Time</th>
                    <th className="py-3 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-5 font-mono tabular-nums text-xs text-slate-500">
                        #{item.id}
                      </td>
                      <td className="py-3 px-5 font-medium text-slate-900 dark:text-white">
                        {item.recognizedText}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-600 dark:text-slate-400">
                        {item.recognitionType.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {item.confidence !== null ? `${item.confidence}%` : '—'}
                      </td>
                      <td className="py-3 px-5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {new Date(item.recognitionDate).toLocaleString()}
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => speakText(item.recognizedText)}
                            aria-label={`Speak ${item.recognizedText}`}
                            className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteHistory(item.id)}
                            aria-label={`Delete ${item.recognizedText}`}
                            className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <form onSubmit={handleCreateSentence} className="flex gap-2.5">
            <input
              type="text"
              value={newSentence}
              onChange={(e) => setNewSentence(e.target.value)}
              placeholder="Save a favorite phrase or sentence..."
              className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save</span>
            </button>
          </form>

          {filteredSentences.length === 0 ? (
            <div className="py-14 text-center rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No saved sentences yet. Build one inside Live Recognition or add one above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
              {filteredSentences.map((item) => (
                <div
                  key={item.id}
                  className="p-5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-slate-900 dark:text-white">
                      {item.sentence}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                      {item.isFavorite ? ' · Favorite' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(item.id)}
                      aria-label="Toggle favorite"
                      className={`p-2 rounded-md cursor-pointer ${
                        item.isFavorite
                          ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                          : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${item.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => speakText(item.sentence)}
                      aria-label="Speak sentence"
                      className="p-2 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSentence(item.id)}
                      aria-label="Delete sentence"
                      className="p-2 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
