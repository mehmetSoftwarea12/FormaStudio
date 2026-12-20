import React from 'react';
import {
  ChevronDown,
  Download,
  Moon,
  Redo2,
  Sun,
  Undo2,
} from 'lucide-react';
import { TargetLanguageId } from '../types/compiler';
import { StudioProject, StudioViewMode } from '../types/studio';
import { LANGUAGE_TARGETS } from '../utils/codeGenerators';

interface TopBarProps {
  project: StudioProject;
  templates: StudioProject[];
  viewMode: StudioViewMode;
  studioDark: boolean;
  canUndo: boolean;
  canRedo: boolean;
  targetLanguage: TargetLanguageId;
  onTargetLanguageChange: (lang: TargetLanguageId) => void;
  onSelectTemplate: (templateId: string) => void;
  onViewModeChange: (mode: StudioViewMode) => void;
  onToggleStudioDark: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenExport: () => void;
  onOpenWelcome: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  project,
  templates,
  viewMode,
  studioDark,
  canUndo,
  canRedo,
  targetLanguage,
  onTargetLanguageChange,
  onSelectTemplate,
  onViewModeChange,
  onToggleStudioDark,
  onUndo,
  onRedo,
  onOpenExport,
  onOpenWelcome,
}) => {
  const viewOptions: { id: StudioViewMode; label: string }[] = [
    { id: 'split', label: 'Bölünmüş' },
    { id: 'canvas', label: 'Tuval' },
    { id: 'flow', label: 'Akış' },
    { id: 'backend', label: 'Backend & DB' },
    { id: 'preview', label: 'Önizleme' },
  ];

  return (
    <header className="h-12 shrink-0 px-4 border-b border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] flex items-center justify-between gap-6">
      {/* Zone 1: Brand (returns to Welcome) + Project Switcher */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenWelcome}
          title="Karşılama Ekranına Dön"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus:outline-none"
        >
          <span className="flex items-end gap-[2px] h-4" aria-hidden="true">
            <span className="w-1 h-4 bg-[#E50914] rounded-[1px]" />
            <span className="w-1 h-2.5 bg-zinc-900 dark:bg-white rounded-[1px]" />
            <span className="w-1 h-4 bg-[#E50914] rounded-[1px]" />
          </span>
          <span className="text-xs font-bold tracking-[0.08em] uppercase text-zinc-900 dark:text-zinc-100 group-hover:text-black dark:group-hover:text-white">
            Forma Studio
          </span>
        </button>

        <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0" aria-hidden="true" />

        <div className="relative flex items-center">
          <select
            aria-label="Şablon veya Proje Seç"
            value={project.id}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className="appearance-none bg-transparent pr-6 pl-1.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer focus:outline-none truncate max-w-[190px]"
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id} className="bg-white dark:bg-[#16161A]">
                {tpl.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 pointer-events-none -ml-5" />
        </div>
      </div>

      {/* Zone 2: View Mode Segmented Control */}
      <nav
        aria-label="Çalışma Alanı Görünümü"
        className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-100 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800/90 shrink-0"
      >
        {viewOptions.map((opt) => {
          const active = viewMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onViewModeChange(opt.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: History, Theme Toggle, Target Language, Export CTA */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden sm:flex items-center gap-0.5 mr-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Geri Al"
            className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 disabled:opacity-30 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Yinele"
            className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 disabled:opacity-30 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleStudioDark}
          title={studioDark ? 'Açık Stüdyo Teması' : 'Koyu Stüdyo Teması'}
          className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
        >
          {studioDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="hidden md:flex items-center relative">
          <select
            aria-label="Hedef Programlama Dili"
            value={targetLanguage}
            onChange={(e) => onTargetLanguageChange(e.target.value as TargetLanguageId)}
            className="appearance-none bg-zinc-100 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 rounded-md pl-2.5 pr-7 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 focus:outline-none cursor-pointer max-w-[185px] truncate"
          >
            {LANGUAGE_TARGETS.map((lang) => (
              <option key={lang.id} value={lang.id} className="bg-white dark:bg-[#16161A]">
                {lang.shortLabel}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 pointer-events-none -ml-5 mr-1.5" />
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Dışa Aktar</span>
        </button>
      </div>
    </header>
  );
};
