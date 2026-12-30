import React, { useEffect, useState } from 'react';
import { ArrowRight, Camera, BookOpen, History, Code2 } from 'lucide-react';
import { api } from '../services/api';
import type { PageRoute, RecognitionHistoryEntry, SignEntry, User } from '../types';

interface DashboardPageProps {
  user: User | null;
  token: string | null;
  signs: SignEntry[];
  onNavigate: (route: PageRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  token,
  signs,
  onNavigate,
}) => {
  const [recentHistory, setRecentHistory] = useState<RecognitionHistoryEntry[]>([]);
  const [sentenceCount, setSentenceCount] = useState(0);
  const [sampleCount, setSampleCount] = useState(0);

  useEffect(() => {
    if (!token) {
      setRecentHistory([]);
      setSentenceCount(0);
      setSampleCount(0);
      return;
    }
    let active = true;
    Promise.all([
      api.getHistory(token).catch(() => ({ history: [] })),
      api.getSentences(token).catch(() => ({ sentences: [] })),
      api.getSamples(token).catch(() => ({ samples: [] })),
    ]).then(([h, s, smp]) => {
      if (!active) return;
      setRecentHistory(h.history.slice(0, 6));
      setSentenceCount(s.sentences.length);
      setSampleCount(smp.samples.length);
    });
    return () => {
      active = false;
    };
  }, [token]);

  const supportedCount = signs.filter((s) => s.supportedByModel).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {user ? `Welcome back, ${user.name}` : 'SignSpeak AI Workspace'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Launch real-time hand tracking, review supported gestures, or inspect the Java Spring
            Boot backend.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('recognition')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>Open Live Camera</span>
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Supported Signs</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {supportedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            of {signs.length} dictionary entries
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved Recognitions
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {token ? recentHistory.length : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {token ? 'Recent records logged' : 'Sign in to save history'}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Sentences</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-violet-700 dark:text-violet-400">
            {token ? sentenceCount : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {token ? 'From Sentence Builder' : 'Requires account'}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Custom KNN Samples
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {token ? sampleCount : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {token ? 'Recorded 63D vectors' : 'Train in camera view'}
          </p>
        </div>
      </div>

      {/* Quick Navigation Modules */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            route: 'recognition' as PageRoute,
            title: 'AI Recognition',
            desc: 'Webcam tracking, static image test, TTS, and sentence builder.',
            icon: <Camera className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
          },
          {
            route: 'dictionary' as PageRoute,
            title: 'Sign Dictionary',
            desc: 'Explore all 16 supported static gestures with landmark guides.',
            icon: <BookOpen className="w-5 h-5 text-violet-700 dark:text-violet-400" />,
          },
          {
            route: 'history' as PageRoute,
            title: 'History & Favorites',
            desc: 'Search past predictions and play saved sentences aloud.',
            icon: <History className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
          },
          {
            route: 'architecture' as PageRoute,
            title: 'Java & MySQL Source',
            desc: 'Inspect Spring Boot controllers, entities, SQL schema, and tests.',
            icon: <Code2 className="w-5 h-5 text-violet-700 dark:text-violet-400" />,
          },
        ].map((card) => (
          <button
            key={card.route}
            type="button"
            onClick={() => onNavigate(card.route)}
            className="text-left p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-400 transition-colors flex flex-col justify-between group cursor-pointer"
          >
            <div>
              {card.icon}
              <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                {card.title}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {card.desc}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>Open</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}
      </div>

      {/* Recent Activity & Honest Coverage Notice */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Recent Recognition Activity
            </h2>
            {token && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>

          {!token ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Sign in or create an account to save recognition events and sentences across
                sessions.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : recentHistory.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No gestures saved yet. Start the webcam to record your first recognized sign.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('recognition')}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                Start Recognition
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-500 dark:text-slate-400">
                    <th className="pb-2.5 font-medium">Recognized Text</th>
                    <th className="pb-2.5 font-medium">Source</th>
                    <th className="pb-2.5 font-medium text-right">Confidence</th>
                    <th className="pb-2.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {recentHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                        {item.recognizedText}
                      </td>
                      <td className="py-2.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.recognitionType.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {item.confidence !== null ? `${item.confidence}%` : '—'}
                      </td>
                      <td className="py-2.5 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {new Date(item.recognitionDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Current Model Scope
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              SignSpeak AI uses MediaPipe HandLandmarker to extract real 3D coordinates from your
              hand and classifies <strong>16 documented static one-hand gestures</strong> using a
              deterministic geometry engine.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              It does <strong>not</strong> fabricate predictions or claim complete Indian Sign
              Language (ISL) coverage. You can also record your own real landmark samples to train
              the built-in Weighted KNN classifier live.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Supported: Hello · Yes · No · Good · Bad · I Love You · Peace · OK · B · I · L · U · Y ·
            One · Three · Four
          </div>
        </div>
      </div>
    </div>
  );
};
