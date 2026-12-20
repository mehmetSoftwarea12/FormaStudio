import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  FileCode2,
  FolderOpen,
  Loader2,
  RotateCw,
  Terminal,
  X,
} from 'lucide-react';
import { TargetLanguageId } from '../types/compiler';
import { StudioProject } from '../types/studio';
import { compileProjectToLanguage, LANGUAGE_TARGETS } from '../utils/codeGenerators';
import { flattenElements } from '../utils/flowEngine';
import { createZipBlob } from '../utils/zipExport';
import { CodeHighlighter } from './CodeHighlighter';

interface ExportModalProps {
  project: StudioProject;
  initialLanguage: TargetLanguageId;
  onLanguageChange: (lang: TargetLanguageId) => void;
  onClose: () => void;
}

const PIPELINE_STEPS = [
  'Görsel Tuval ve Bileşen Ağacı (AST) Ayrıştırılıyor...',
  'Düğüm Tabanlı Akış Mantığı (Flow Graph) Çevriliyor...',
  'Tema Belirteçleri ve Renk Paleti Derleniyor...',
  'Hedef Dil Sözdizimi ve Tip Güvenliği Doğrulanıyor...',
  'Proje Yapılandırma ve Bağımlılık Dosyaları Paketleniyor...',
];

const BUILD_DURATION_MS = 1850;

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  initialLanguage,
  onLanguageChange,
  onClose,
}) => {
  const [selectedLang, setSelectedLang] = useState<TargetLanguageId>(initialLanguage);
  const [buildRunKey, setBuildRunKey] = useState(0);
  const [phase, setPhase] = useState<'compiling' | 'ready'>('compiling');
  const [progress, setProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeFilePath, setActiveFilePath] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const consoleRef = useRef<HTMLDivElement>(null);

  const bundle = useMemo(
    () => compileProjectToLanguage(project, selectedLang),
    [project, selectedLang]
  );

  const astCount = useMemo(() => flattenElements(project.elements).length, [project.elements]);

  // Run multi-stage compilation simulation tied to real generated logs & bundle
  useEffect(() => {
    setPhase('compiling');
    setProgress(0);
    setElapsedMs(0);
    setCopied(false);

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / BUILD_DURATION_MS) * 100);
      setElapsedMs(Math.min(elapsed, BUILD_DURATION_MS));
      setProgress(pct);

      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPhase('ready');
        setActiveFilePath(bundle.files[bundle.files.length - 1]?.path ?? bundle.files[0]?.path ?? '');
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [selectedLang, buildRunKey, bundle.files]);

  // Keep active file synced if bundle changes
  useEffect(() => {
    if (bundle.files.length > 0 && !bundle.files.some((f) => f.path === activeFilePath)) {
      setActiveFilePath(bundle.files[bundle.files.length - 1].path);
    }
  }, [bundle.files, activeFilePath]);

  // Auto-scroll compiler log console
  const visibleLogCount = Math.min(
    bundle.logs.length,
    Math.max(1, Math.floor((progress / 100) * bundle.logs.length))
  );

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [visibleLogCount]);

  const handleSelectLanguage = (lang: TargetLanguageId) => {
    setSelectedLang(lang);
    onLanguageChange(lang);
    setBuildRunKey((k) => k + 1);
  };

  const handleRecompile = () => {
    setBuildRunKey((k) => k + 1);
  };

  const activeFile =
    bundle.files.find((f) => f.path === activeFilePath) ?? bundle.files[0];

  const handleCopyCode = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadAll = () => {
    const zipBlob = createZipBlob(bundle.files);
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    const cleanName = project.appTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'forma-proje';
    a.href = url;
    a.download = `${cleanName}-${selectedLang}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const completedStepsCount = Math.floor((progress / 100) * PIPELINE_STEPS.length);
  const formattedTime = `00:${(elapsedMs / 1000).toFixed(2).padStart(5, '0')}s`;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[86vh] rounded-xl bg-[#101013] border border-zinc-800 shadow-2xl overflow-hidden flex flex-col text-zinc-100"
      >
        {/* Modal Top Header */}
        <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[#18181D] border border-zinc-700/80 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-[#E50914]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                Çoklu Yazılım Dili Derleyicisi
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                {project.appTitle} · {astCount} bileşen · {project.nodes.length} akış düğümü
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRecompile}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-700 bg-[#18181D] text-zinc-200 hover:bg-[#1D1D22] transition-colors whitespace-nowrap"
            >
              <RotateCw className={`w-3.5 h-3.5 ${phase === 'compiling' ? 'animate-spin' : ''}`} />
              <span>Yeniden Derle</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-[#1D1D22] rounded-md transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5 Target Language Tabs */}
        <div className="px-5 py-2.5 border-b border-zinc-800 bg-[#09090B] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {LANGUAGE_TARGETS.map((lang) => {
            const active = selectedLang === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => handleSelectLanguage(lang.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#E50914] text-white border-[#E50914]'
                    : 'bg-[#101013] text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>

        {/* Main Modal Content: Compiling Pipeline OR Multi-File Code Inspector */}
        {phase === 'compiling' ? (
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#09090B]">
            <div className="max-w-3xl w-full mx-auto space-y-6">
              {/* Progress Header & Telemetry */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Derleniyor ve Kod Üretiliyor...
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Hedef Ortam: {bundle.target.stack}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-zinc-300">
                    <span>{bundle.target.archLabel}</span>
                    <span className="text-zinc-700">·</span>
                    <span>{formattedTime}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-[#E50914] font-semibold">%{Math.round(progress)}</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full rounded-full bg-[#18181D] border border-zinc-800 overflow-hidden">
                  <div
                    style={{ width: `${progress}%` }}
                    className="h-full bg-[#E50914] transition-[width] duration-75 ease-out"
                  />
                </div>
              </div>

              {/* 5 Granular Build Pipeline Steps */}
              <div className="rounded-lg border border-zinc-800 bg-[#101013] divide-y divide-zinc-800/80">
                {PIPELINE_STEPS.map((stepText, idx) => {
                  const isDone = idx < completedStepsCount;
                  const isCurrent = idx === completedStepsCount && progress < 100;

                  return (
                    <div
                      key={idx}
                      className="px-4 py-3 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : isCurrent ? (
                          <Loader2 className="w-4 h-4 text-[#E50914] animate-spin shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-zinc-700 shrink-0" />
                        )}
                        <span
                          className={`truncate ${
                            isDone
                              ? 'text-zinc-200'
                              : isCurrent
                              ? 'text-white font-medium'
                              : 'text-zinc-500'
                          }`}
                        >
                          {stepText}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
                        {isDone ? 'Tamamlandı' : isCurrent ? 'İşleniyor' : 'Bekliyor'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Live Scrolling Compiler Console */}
              <div className="rounded-lg border border-zinc-800 bg-[#070709] overflow-hidden">
                <div className="px-3.5 py-2 border-b border-zinc-800/90 flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Terminal className="w-3.5 h-3.5 text-zinc-400" />
                    Derleyici Çıktı Konsolu
                  </span>
                  <span className="font-mono tabular-nums">
                    {astCount} AST · {project.nodes.length} Akış
                  </span>
                </div>
                <div
                  ref={consoleRef}
                  className="p-3.5 h-40 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1 text-zinc-300"
                >
                  {bundle.logs.slice(0, visibleLogCount).map((line, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-zinc-600 select-none tabular-nums">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={
                          line.startsWith('[DONE]')
                            ? 'text-emerald-400'
                            : line.startsWith('[AST]') || line.startsWith('[FLOW]')
                            ? 'text-red-400'
                            : 'text-zinc-300'
                        }
                      >
                        {line}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Post-Compilation Multi-File Code Inspector */
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#09090B]">
            {/* Compilation Success Sub-Banner */}
            <div className="px-5 py-2.5 border-b border-zinc-800 bg-[#101013] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="font-medium text-emerald-400">
                  Derleme Başarıyla Tamamlandı
                </span>
                <span className="text-zinc-700">·</span>
                <span className="text-zinc-400 font-mono tabular-nums">
                  {formattedTime}
                </span>
                <span className="text-zinc-700">·</span>
                <span className="text-zinc-400">{bundle.files.length} dosya üretildi</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-700 bg-[#18181D] text-zinc-200 hover:bg-[#1D1D22] transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Kopyalandı!' : 'Kodu Kopyala'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-white text-zinc-950 hover:bg-zinc-200 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tüm Proje Dosyalarını İndir</span>
                </button>
              </div>
            </div>

            {/* Explorer Sidebar + Syntax-Highlighted Code Pane */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              {/* Left File Tree Sidebar */}
              <aside className="w-56 shrink-0 border-r border-zinc-800 bg-[#101013] p-3 flex flex-col gap-1.5 overflow-y-auto">
                <div className="px-2 py-1 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Proje Dosyaları</span>
                </div>
                {bundle.files.map((file) => {
                  const isActive = activeFile?.path === file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => {
                        setActiveFilePath(file.path);
                        setCopied(false);
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-mono text-left transition-colors ${
                        isActive
                          ? 'bg-[#1D1D22] text-white border border-zinc-700'
                          : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#18181D] border border-transparent'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                      <span className="truncate">{file.path}</span>
                    </button>
                  );
                })}

                <div className="mt-auto pt-3 border-t border-zinc-800/80 px-2 space-y-1 text-[11px] text-zinc-500">
                  <div>Hedef: {bundle.target.shortLabel}</div>
                  <div className="font-mono tabular-nums">{bundle.target.archLabel}</div>
                </div>
              </aside>

              {/* Right Code Viewer */}
              <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#070709]">
                {activeFile && (
                  <>
                    <div className="px-4 py-2 border-b border-zinc-800/80 bg-[#09090B] flex items-center justify-between text-xs shrink-0">
                      <span className="font-mono text-zinc-300">{activeFile.path}</span>
                      <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {activeFile.content.split('\n').length} satır
                      </span>
                    </div>
                    <div className="flex-1 overflow-auto py-3">
                      <CodeHighlighter code={activeFile.content} language={activeFile.language} />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
