import React from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import type { PageRoute } from '../types';

interface LandingPageProps {
  onNavigate: (route: PageRoute) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  signCount: number;
}

const HERO_IMG = '/src/assets/images/hero_sign_recognition_1798604497149.jpg';
const TRACKING_IMG = '/src/assets/images/feature_hand_tracking_1798604499372.jpg';
const CLASSROOM_IMG = '/src/assets/images/feature_accessibility_classroom_1798604499329.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
  signCount,
}) => {
  return (
    <div className="bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-violet-700 dark:text-violet-400 mb-4">
              Java Full-Stack Academic Project · Real-Time Hand Tracking
            </p>
            <h1
              className="text-balance font-semibold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.6rem)' }}
            >
              AI-Based Sign Language Recognition System
            </h1>
            <p className="mt-5 text-lg font-medium text-blue-700 dark:text-blue-400">
              Breaking Communication Barriers with Artificial Intelligence
            </p>
            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
              SignSpeak AI tracks 21 live 3D hand landmarks directly from your webcam using MediaPipe,
              classifies supported static gestures deterministically into English text, reads phrases
              aloud with the Web Speech API, and persists history via a layered Java Spring Boot and
              MySQL backend architecture.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('recognition')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Start Recognition</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dictionary')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Learn Sign Language
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-100 via-slate-100 to-violet-100 dark:from-slate-800 dark:to-slate-900">
              <img
                src={HERO_IMG}
                alt="University student demonstrating a raised hand sign language gesture in front of a laptop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/70 via-slate-950/25 to-transparent flex items-end p-5">
                <p className="text-xs sm:text-sm text-white/95">
                  MediaPipe 21-point hand landmark inference · Live webcam &amp; Web Speech output
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width quantitative summary row */}
        <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">21</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              3D hand landmarks tracked per frame
            </p>
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
              {signCount}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Documented static gestures supported
            </p>
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums text-violet-700 dark:text-violet-400">
              4
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Normalized MySQL tables in schema
            </p>
          </div>
          <div>
            <p className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
              KNN
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Real custom gesture recording supported
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric Capabilities Bento Section */}
      <section className="bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Built for honest, working sign recognition
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              Every module executes real logic with transparent model boundaries—zero random
              predictions and no fake metrics.
            </p>
          </div>

          <div className="mt-12 grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-[#111827] flex flex-col">
              <div className="h-64 overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={TRACKING_IMG}
                  alt="Open human hand showing fine blue and indigo landmark nodes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                    01. Real-Time Landmark Classification &amp; Custom KNN Training
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Extracts wrist-relative normalized coordinates from MediaPipe Tasks Vision and
                    scores them against deterministic finger-geometry rules or your own recorded
                    landmark samples using Weighted K-Nearest Neighbors.
                  </p>
                </div>
                <div className="mt-5 text-xs text-slate-500 dark:text-slate-400">
                  Live camera · Static image upload · Modular SignRecognitionEngine interface
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-8">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-7 bg-slate-50 dark:bg-[#111827]">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  02. Sentence Builder &amp; Web Speech Synthesis
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Append recognized words into full phrases, edit individual terms, choose an
                  available system voice, tune playback speed, and persist favorite sentences to
                  the database.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-[#111827] flex-1 flex flex-col">
                <div className="h-44 overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={CLASSROOM_IMG}
                    alt="Two students communicating with hand gestures at a university study table"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    03. Dictionary, History &amp; Admin Governance
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Searchable static sign catalog with schematic landmark guides, user history
                    logging, and role-protected dictionary management.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            How it works
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            Four direct stages from webcam frame to spoken English output and database storage.
          </p>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              num: '01',
              title: 'Capture Video',
              body: 'Browser requests webcam permission and streams live frames locally without uploading raw video.',
            },
            {
              num: '02',
              title: 'Extract Landmarks',
              body: 'MediaPipe HandLandmarker detects 21 3D hand joints and renders the skeletal overlay on canvas.',
            },
            {
              num: '03',
              title: 'Classify Gesture',
              body: 'Coordinates pass to the modular recognition engine to score supported static poses or custom KNN samples.',
            },
            {
              num: '04',
              title: 'Speak & Persist',
              body: 'Web Speech API reads words and sentences aloud while REST APIs save records to history.',
            },
          ].map((step) => (
            <div key={step.num} className="pt-5 border-t border-slate-300 dark:border-slate-700">
              <p className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400">
                {step.num}
              </p>
              <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Technology Stack */}
      <section className="bg-white dark:bg-[#0F172A] border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Technology stack
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                Includes the complete live web application plus the full Java 17 Spring Boot 3,
                Spring Security, Spring Data JPA, and MySQL project files ready for IntelliJ IDEA
                or VS Code.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('architecture')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Browse Java &amp; MySQL Source</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Frontend &amp; Vision
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                HTML5, CSS3, Tailwind CSS, JavaScript/TypeScript, React, MediaPipe Tasks Vision
                HandLandmarker, and browser Web Speech API.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Java Backend Architecture
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Java 17, Spring Boot 3.2, Spring Web REST APIs, Spring Data JPA, Hibernate ORM,
                Spring Security (BCrypt + JWT), and JUnit 5 tests.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827]">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Database &amp; Security
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                MySQL 8 schema (signspeak_db) with users, recognition_history, sign_dictionary, and
                saved_sentences tables, parameterized queries, and server-side role checks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p
              className="text-base font-semibold text-slate-900 dark:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SignSpeak AI
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              AI-Based Sign Language Recognition System · Academic Java Full-Stack Mini Project
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onNavigate('recognition')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Recognition
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dictionary')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Dictionary
            </button>
            <button
              type="button"
              onClick={() => onNavigate('architecture')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Java Backend
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
