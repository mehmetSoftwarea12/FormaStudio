import React from 'react';
import { ArrowRight, Code2, GitBranch, Layers, Play, Plus, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { StudioProject } from '../types/studio';
import { flattenElements } from '../utils/flowEngine';

interface WelcomeScreenProps {
  templates: StudioProject[];
  onStartTemplate: (templateId: string) => void;
  onStartBlank: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  templates,
  onStartTemplate,
  onStartBlank,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#060608] text-zinc-100 overflow-y-auto flex flex-col justify-between"
    >
      {/* Cinematic Crimson Stage Glow (Zero random stock images) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          style={{
            background:
              'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(229, 9, 20, 0.22) 0%, rgba(229, 9, 20, 0.05) 45%, transparent 75%)',
          }}
          className="absolute inset-0"
        />
        <motion.div
          animate={{ x: ['-20%', '120%'] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(229, 9, 20, 0.28) 50%, transparent 100%)',
          }}
          className="absolute top-0 left-0 h-[1px] w-1/3"
        />
        <div
          style={{
            background:
              'linear-gradient(to bottom, transparent 60%, rgba(6, 6, 8, 0.96) 100%)',
          }}
          className="absolute inset-0"
        />
      </div>

      {/* Top Cinematic Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pt-7 flex items-center justify-between">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-3"
        >
          {/* Netflix-inspired Animated Ribbon Mark */}
          <div className="flex items-end gap-[3px] h-6" aria-hidden="true">
            <motion.span
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="w-1.5 h-6 bg-[#E50914] origin-bottom rounded-[1px]"
            />
            <motion.span
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.4, delay: 0.18 }}
              className="w-1.5 h-4 bg-white origin-bottom rounded-[1px]"
            />
            <motion.span
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.45, delay: 0.26 }}
              className="w-1.5 h-6 bg-[#E50914] origin-bottom rounded-[1px]"
            />
          </div>
          <span className="text-base font-bold tracking-[0.14em] text-white uppercase">
            Forma Studio
          </span>
        </motion.div>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          type="button"
          onClick={() => onStartTemplate(templates[0]?.id ?? 'tpl_pricing')}
          className="px-4 py-1.5 rounded text-xs font-medium text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-600 bg-zinc-900/60 transition-colors"
        >
          Doğrudan Geç
        </motion.button>
      </header>

      {/* Center Hero Stage */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 py-10 sm:py-14 flex flex-col gap-12">
        <div className="max-w-2xl space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-3 text-xs font-medium text-zinc-400"
          >
            <span className="text-[#E50914] font-semibold tracking-wider uppercase">
              Görsel Uygulama Stüdyosu
            </span>
            <span aria-hidden="true">·</span>
            <span>5 Masaüstü Dili</span>
            <span aria-hidden="true">·</span>
            <span>Canlı Akış Motoru</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ textWrap: 'balance' }}
            className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]"
          >
            Fikirlerini saniyeler içinde gerçeğe dönüştür.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl"
          >
            Görsel tuvalde arayüzünü tasarla, düğüm tabanlı akış editöründe canlı mantık kur,
            animasyon menüsüyle hareket kazandır ve tek tıkla masaüstü koduna derle.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-3 pt-2"
          >
            <button
              type="button"
              onClick={() => onStartTemplate(templates[0]?.id ?? 'tpl_pricing')}
              className="flex items-center gap-2 px-6 py-3 rounded-md bg-[#E50914] hover:bg-[#f6121d] text-white text-sm font-semibold transition-all active:scale-[0.98] shadow-[0_8px_30px_rgba(229,9,20,0.35)]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Stüdyoyu Başlat</span>
            </button>

            <button
              type="button"
              onClick={onStartBlank}
              className="flex items-center gap-2 px-5 py-3 rounded-md bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Boş Tuval ile Başla</span>
            </button>
          </motion.div>
        </div>

        {/* Netflix-Style Horizontal Template Showcase */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.46, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-200 tracking-tight">
              Hızlı Başlangıç Koleksiyonu
            </h2>
            <span className="text-xs text-zinc-500">
              Açmak için bir şablon seçin
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {templates.map((tpl, idx) => {
              const elCount = flattenElements(tpl.elements).length;
              return (
                <motion.button
                  key={tpl.id}
                  type="button"
                  whileHover={{ y: -4, scale: 1.015 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => onStartTemplate(tpl.id)}
                  className="group text-left rounded-lg bg-[#111114] border border-zinc-800/90 hover:border-zinc-500/80 overflow-hidden transition-colors focus:outline-none"
                >
                  {/* Pure Vector / Minimalist UI Preview Thumbnail (Zero Stock Photos) */}
                  <div
                    style={{ backgroundColor: tpl.theme.background }}
                    className="h-36 p-4 border-b border-zinc-800/80 relative overflow-hidden flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[11px] font-semibold truncate"
                        style={{ color: tpl.theme.textPrimary }}
                      >
                        {tpl.appTitle}
                      </span>
                      <span
                        className="text-[10px] font-mono tabular-nums opacity-60"
                        style={{ color: tpl.theme.textSecondary }}
                      >
                        0{idx + 1}
                      </span>
                    </div>

                    {/* Minimalist Abstract Wireframe Reflecting Template */}
                    {elCount > 0 ? (
                      <div className="space-y-2 my-auto">
                        <div className="flex gap-2">
                          <div
                            className="h-8 flex-1 rounded"
                            style={{
                              backgroundColor: tpl.theme.surface,
                              border: `1px solid ${tpl.theme.border}`,
                            }}
                          />
                          <div
                            className="h-8 w-16 rounded"
                            style={{
                              backgroundColor: tpl.theme.surfaceSubtle,
                              border: `1px solid ${tpl.theme.border}`,
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 flex-1 rounded-sm opacity-40"
                            style={{ backgroundColor: tpl.theme.textSecondary }}
                          />
                          <div
                            className="h-5 w-16 rounded"
                            style={{ backgroundColor: tpl.theme.accent }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="my-auto h-16 rounded border border-dashed border-zinc-700 flex items-center justify-center text-[11px] text-zinc-500">
                        Sıfırdan Sınırsız Tasarım
                      </div>
                    )}

                    {/* Hover Play Overlay */}
                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#E50914] text-white text-xs font-semibold shadow-lg">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Düzenle</span>
                      </span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-zinc-100 group-hover:text-white truncate">
                        {tpl.name}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                        {elCount} bileşen · {tpl.nodes.length} akış düğümü
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.section>
      </main>

      {/* Clean Minimal Capabilities Strip Footer */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pb-7 pt-4 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
        <div className="flex flex-wrap items-center gap-6">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-zinc-400" />
            21 Etkileşimli Bileşen
          </span>
          <span className="flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-zinc-400" />
            Düğüm Tabanlı Akış Motoru
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
            Motion Animasyon Stüdyosu
          </span>
          <span className="flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-zinc-400" />
            TypeScript · Python · C# · Rust · C++
          </span>
        </div>
        <span>Forma Studio</span>
      </footer>
    </motion.div>
  );
};
