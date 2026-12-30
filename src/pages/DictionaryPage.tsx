import React, { useMemo, useState } from 'react';
import { Search, Camera } from 'lucide-react';
import { HandPoseSvg } from '../components/HandPoseSvg';
import type { PageRoute, SignCategory, SignEntry } from '../types';

interface DictionaryPageProps {
  signs: SignEntry[];
  onNavigate: (route: PageRoute) => void;
}

const CATEGORIES: Array<'All' | SignCategory> = ['All', 'Common Words', 'Alphabet', 'Numbers', 'Custom'];

export const DictionaryPage: React.FC<DictionaryPageProps> = ({ signs, onNavigate }) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | SignCategory>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return signs.filter((sign) => {
      if (category !== 'All' && sign.category !== category) return false;
      if (!q) return true;
      return (
        sign.signName.toLowerCase().includes(q) ||
        sign.meaning.toLowerCase().includes(q) ||
        sign.description.toLowerCase().includes(q) ||
        sign.fingerHint.toLowerCase().includes(q)
      );
    });
  }, [signs, search, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Sign Language Dictionary
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Documented static hand gestures currently supported by the model. Does not claim full
            Indian Sign Language or continuous sentence coverage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('recognition')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>Practice in Camera</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sign, meaning, or finger..."
            className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No signs matched your search filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
            }}
            className="mt-3 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((sign) => (
            <article
              key={sign.id}
              className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
            >
              <div className="h-36 bg-slate-50 dark:bg-[#111827] border-b border-slate-100 dark:border-slate-800 flex items-center justify-center p-3">
                {sign.imageUrl ? (
                  <img
                    src={sign.imageUrl}
                    alt={`${sign.signName} gesture`}
                    referrerPolicy="no-referrer"
                    className="h-full w-auto object-contain rounded"
                  />
                ) : (
                  <HandPoseSvg poseKey={sign.poseKey} className="w-28 h-28" />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span>{sign.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{sign.supportedByModel ? 'Supported' : 'Reference'}</span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-semibold text-slate-900 dark:text-white">
                    {sign.signName}
                  </h2>
                  <p className="mt-0.5 text-sm font-medium text-blue-700 dark:text-blue-400">
                    {sign.meaning}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {sign.description}
                  </p>
                </div>
                <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  {sign.fingerHint}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
