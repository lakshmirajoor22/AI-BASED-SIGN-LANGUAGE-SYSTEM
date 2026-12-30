import React, { useEffect, useState } from 'react';
import { Copy, Check, FileCode2, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import type { ProjectFileMeta } from '../types';

const ARCH_IMG = '/src/assets/images/arch_fullstack_diagram_1798604499401.jpg';

export const ArchitecturePage: React.FC<{ onNotify: (msg: string, type?: 'success' | 'error') => void }> = ({
  onNotify,
}) => {
  const [files, setFiles] = useState<ProjectFileMeta[]>([]);
  const [activeKey, setActiveKey] = useState('database_sql');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .listProjectFiles()
      .then((res) => {
        setFiles(res.files);
        if (res.files.length > 0 && !res.files.some((f) => f.key === activeKey)) {
          setActiveKey(res.files[0].key);
        }
      })
      .catch(() => onNotify('Could not load Java project index.', 'error'));
  }, []);

  useEffect(() => {
    if (!activeKey) return;
    setLoading(true);
    api
      .getProjectFile(activeKey)
      .then((res) => setContent(res.content))
      .catch(() => setContent('// Unable to load file content.'))
      .finally(() => setLoading(false));
  }, [activeKey]);

  const activeMeta = files.find((f) => f.key === activeKey);

  const grouped = files.reduce<Record<string, ProjectFileMeta[]>>((acc, file) => {
    acc[file.category] = acc[file.category] ?? [];
    acc[file.category].push(file);
    return acc;
  }, {});

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onNotify(`Copied ${activeMeta?.label ?? 'file'} to clipboard.`, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access denied by browser.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Java Spring Boot &amp; MySQL Source
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Browse and copy the complete academic Java 17 Spring Boot 3 backend located in{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              java-backend/
            </code>
            , including the <code className="font-mono text-xs">signspeak_db</code> MySQL schema,
            REST controllers, JPA entities, Spring Security configuration, modular{' '}
            <code className="font-mono text-xs">SignRecognitionEngine</code>, API documentation,
            setup guide, and JUnit 5 test cases.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
            <img
              src={ARCH_IMG}
              alt="Three-layer frosted glass architecture diagram connecting vision sensor, processing layer, and structured database"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* File Explorer + Code Viewer */}
      <div className="grid lg:grid-cols-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 max-h-[600px] overflow-y-auto clean-scroll p-3 space-y-4 bg-slate-50 dark:bg-[#0B1120]">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <p className="px-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                {category}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = item.key === activeKey;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveKey(item.key)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        <div className="lg:col-span-9 flex flex-col min-w-0">
          <div className="h-12 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-white dark:bg-[#0F172A]">
            <p className="font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
              java-backend/{activeMeta?.relativePath ?? ''}
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="relative flex-1 bg-slate-950 text-slate-100 overflow-auto clean-scroll max-h-[552px]">
            {loading ? (
              <div className="p-8 flex items-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading source file...</span>
              </div>
            ) : (
              <pre className="p-5 text-xs leading-relaxed font-mono whitespace-pre">
                <code>{content}</code>
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
