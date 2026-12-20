import React, { useMemo, useState } from 'react';
import {
  GitBranch,
  Lock,
  Palette,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { APP_THEMES, DEFAULT_ADVANCED_STYLE, DEFAULT_ANIMATION } from '../data/templates';
import {
  AdvancedStyleConfig,
  AnimationConfig,
  AnimationEasing,
  AnimationEntrance,
  AppTheme,
  FlowNode,
  FlowNodeKind,
  UIElement,
} from '../types/studio';
import { flattenElements } from '../utils/flowEngine';

interface RightInspectorProps {
  appTitle: string;
  elements: UIElement[];
  selectedElement: UIElement | null;
  selectedNode: FlowNode | null;
  theme: AppTheme;
  onUpdateAppTitle: (title: string) => void;
  onUpdateElement: (id: string, updater: (el: UIElement) => UIElement) => void;
  onDeleteElement: (id: string) => void;
  onUpdateNode: (id: string, updater: (node: FlowNode) => FlowNode) => void;
  onDeleteNode: (id: string) => void;
  onQuickCreateEventNode: (elementId: string, kind: FlowNodeKind) => void;
  onPlaySingleAnimation: (id: string) => void;
  onPlayAllAnimations: () => void;
  onUpdateTheme: (theme: AppTheme) => void;
}

const ENTRANCE_OPTIONS: { id: AnimationEntrance; label: string }[] = [
  { id: 'none', label: 'Yok' },
  { id: 'fade', label: 'Soluklaş' },
  { id: 'slideUp', label: 'Yukarı Kay' },
  { id: 'slideDown', label: 'Aşağı Kay' },
  { id: 'slideLeft', label: 'Soldan Kay' },
  { id: 'scale', label: 'Ölçeklen' },
  { id: 'spring', label: 'Yaylan' },
  { id: 'blur', label: 'Netleş' },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  appTitle,
  elements,
  selectedElement,
  selectedNode,
  theme,
  onUpdateAppTitle,
  onUpdateElement,
  onDeleteElement,
  onUpdateNode,
  onDeleteNode,
  onQuickCreateEventNode,
  onPlaySingleAnimation,
  onPlayAllAnimations,
  onUpdateTheme,
}) => {
  const [tab, setTab] = useState<'selection' | 'animation' | 'theme'>('selection');
  const flatElements = useMemo(() => flattenElements(elements), [elements]);

  const inputCls =
    'w-full px-2.5 py-1.5 text-xs rounded-md bg-zinc-100 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E50914]';
  const labelCls = 'block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1';

  const curAnim: AnimationConfig = selectedElement?.animation ?? DEFAULT_ANIMATION;
  const curAdv: AdvancedStyleConfig = selectedElement?.style ?? DEFAULT_ADVANCED_STYLE;

  const updateAnim = (patch: Partial<AnimationConfig>) => {
    if (!selectedElement) return;
    onUpdateElement(selectedElement.id, (el) => ({
      ...el,
      animation: { ...(el.animation ?? DEFAULT_ANIMATION), ...patch },
    }));
  };

  const updateAdvStyle = (patch: Partial<AdvancedStyleConfig>) => {
    if (!selectedElement) return;
    onUpdateElement(selectedElement.id, (el) => ({
      ...el,
      style: { ...(el.style ?? DEFAULT_ADVANCED_STYLE), ...patch },
    }));
  };

  return (
    <aside className="w-76 shrink-0 border-l border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] flex flex-col h-full overflow-hidden">
      {/* Inspector Header Tabs */}
      <div className="p-2.5 border-b border-zinc-200 dark:border-zinc-800/90">
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-zinc-100 dark:bg-[#09090B]">
          <button
            type="button"
            onClick={() => setTab('selection')}
            className={`flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              tab === 'selection'
                ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span>Denetçi</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('animation')}
            className={`flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              tab === 'animation'
                ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Animasyon</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('theme')}
            className={`flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              tab === 'theme'
                ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Palette className="w-3 h-3" />
            <span>Tema</span>
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === 'theme' ? (
          <>
            <div>
              <label className={labelCls}>Uygulama Başlığı</label>
              <input
                type="text"
                value={appTitle}
                onChange={(e) => onUpdateAppTitle(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <span className={labelCls}>Hazır Temalar</span>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                {APP_THEMES.map((preset) => {
                  const active = theme.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateTheme(preset)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-left text-xs transition-colors ${
                        active
                          ? 'border-[#E50914] bg-red-50/60 dark:bg-[#220B0D] text-zinc-900 dark:text-white font-medium'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-black/15 dark:border-white/15 shrink-0"
                        style={{ backgroundColor: preset.background }}
                      />
                      <span className="truncate">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
              <span className={labelCls}>Renk Belirteçleri</span>
              {(
                [
                  { key: 'background', label: 'Arka Plan' },
                  { key: 'surface', label: 'Yüzey' },
                  { key: 'border', label: 'Kenarlık' },
                  { key: 'textPrimary', label: 'Ana Metin' },
                  { key: 'accent', label: 'Vurgu Rengi' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-600 dark:text-zinc-300">{label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-zinc-400 uppercase">
                      {theme[key]}
                    </span>
                    <input
                      type="color"
                      value={theme[key]}
                      onChange={(e) =>
                        onUpdateTheme({ ...theme, id: 'custom', [key]: e.target.value })
                      }
                      className="w-6 h-6 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer bg-transparent p-0"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-zinc-600 dark:text-zinc-300">Köşe Yuvarlaklığı</span>
                <span className="font-mono tabular-nums text-zinc-500">{theme.radius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={2}
                value={theme.radius}
                onChange={(e) => onUpdateTheme({ ...theme, radius: Number(e.target.value) })}
                className="w-full accent-[#E50914]"
              />
            </div>
          </>
        ) : tab === 'animation' ? (
          /* ANIMATION MENU */
          selectedElement ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Animasyon Menüsü
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate max-w-[160px]">
                    {selectedElement.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPlaySingleAnimation(selectedElement.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#E50914] text-white text-[11px] font-medium hover:bg-[#f6121d] transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Oynat</span>
                </button>
              </div>

              {/* Quick Studio Animation Presets */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
                <span className={labelCls}>Hazır Animasyon Paketleri</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      updateAnim({
                        entrance: 'slideUp',
                        duration: 0.45,
                        delay: 0,
                        easing: 'cubic',
                        hoverScale: 1.02,
                        tapScale: 0.98,
                        loopMode: 'none',
                      });
                      setTimeout(() => onPlaySingleAnimation(selectedElement.id), 30);
                    }}
                    className="px-2 py-1.5 text-[11px] rounded border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] text-left text-zinc-700 dark:text-zinc-200"
                  >
                    Sinematik Giriş
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateAnim({
                        entrance: 'spring',
                        duration: 0.4,
                        delay: 0,
                        easing: 'spring',
                        hoverScale: 1.04,
                        tapScale: 0.94,
                        loopMode: 'none',
                      });
                      setTimeout(() => onPlaySingleAnimation(selectedElement.id), 30);
                    }}
                    className="px-2 py-1.5 text-[11px] rounded border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] text-left text-zinc-700 dark:text-zinc-200"
                  >
                    Yaylı Etkileşim
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateAnim({
                        entrance: 'fade',
                        duration: 0.6,
                        loopMode: 'float',
                      });
                    }}
                    className="px-2 py-1.5 text-[11px] rounded border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] text-left text-zinc-700 dark:text-zinc-200"
                  >
                    Yüzen Döngü
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateAnim({ ...DEFAULT_ANIMATION });
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 text-[11px] rounded border border-zinc-200 dark:border-zinc-800 hover:border-red-500/60 text-left text-zinc-500 dark:text-zinc-400"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Sıfırla</span>
                  </button>
                </div>
              </div>

              {/* Entrance Effect Grid */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                <span className={labelCls}>Giriş Efekti</span>
                <div className="grid grid-cols-2 gap-1.5 mt-1">
                  {ENTRANCE_OPTIONS.map((opt) => {
                    const active = curAnim.entrance === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          updateAnim({ entrance: opt.id });
                          setTimeout(() => onPlaySingleAnimation(selectedElement.id), 30);
                        }}
                        className={`px-2.5 py-1.5 text-xs rounded-md border text-left transition-colors ${
                          active
                            ? 'bg-[#E50914] text-white border-[#E50914] font-medium'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#18181D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Timing & Easing */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">Süre</span>
                    <span className="font-mono tabular-nums text-zinc-400">
                      {curAnim.duration.toFixed(2)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.0}
                    step={0.05}
                    value={curAnim.duration}
                    onChange={(e) => updateAnim({ duration: Number(e.target.value) })}
                    className="w-full accent-[#E50914]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">Gecikme</span>
                    <span className="font-mono tabular-nums text-zinc-400">
                      {curAnim.delay.toFixed(2)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={curAnim.delay}
                    onChange={(e) => updateAnim({ delay: Number(e.target.value) })}
                    className="w-full accent-[#E50914]"
                  />
                </div>

                <div>
                  <label className={labelCls}>Hareket Eğrisi (Easing)</label>
                  <select
                    value={curAnim.easing}
                    onChange={(e) => updateAnim({ easing: e.target.value as AnimationEasing })}
                    className={inputCls}
                  >
                    <option value="cubic">Cubic Bezier (Akıcı)</option>
                    <option value="spring">Spring (Fiziksel Yay)</option>
                    <option value="easeOut">Ease Out (Yumuşak)</option>
                    <option value="linear">Doğrusal (Sabit)</option>
                  </select>
                </div>
              </div>

              {/* Interactive Micro-Interactions & Loop */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
                <span className={labelCls}>Etkileşim & Döngü</span>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">Üzerine Gelince (Hover)</span>
                    <span className="font-mono tabular-nums text-zinc-400">
                      {curAnim.hoverScale.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={1.15}
                    step={0.01}
                    value={curAnim.hoverScale}
                    onChange={(e) => updateAnim({ hoverScale: Number(e.target.value) })}
                    className="w-full accent-[#E50914]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">Tıklama Tepkisi (Tap)</span>
                    <span className="font-mono tabular-nums text-zinc-400">
                      {curAnim.tapScale.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.88}
                    max={1}
                    step={0.01}
                    value={curAnim.tapScale}
                    onChange={(e) => updateAnim({ tapScale: Number(e.target.value) })}
                    className="w-full accent-[#E50914]"
                  />
                </div>

                <div>
                  <label className={labelCls}>Sürekli Döngü Modu</label>
                  <select
                    value={curAnim.loopMode}
                    onChange={(e) =>
                      updateAnim({ loopMode: e.target.value as AnimationConfig['loopMode'] })
                    }
                    className={inputCls}
                  >
                    <option value="none">Kapalı</option>
                    <option value="float">Hafif Süzülme (Float)</option>
                    <option value="pulse">Nefes Alma (Pulse)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={onPlayAllAnimations}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
              >
                <Play className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Tüm Sahneyi Oynat</span>
              </button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
              <Sparkles className="w-5 h-5 text-zinc-500" />
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Animasyon düzenlemek için bir bileşen seçin
              </p>
              <button
                type="button"
                onClick={onPlayAllAnimations}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-medium transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Tüm Sahneyi Oynat</span>
              </button>
            </div>
          )
        ) : selectedNode ? (
          /* FLOW NODE INSPECTOR */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                Düğüm Ayarları
              </span>
              <button
                type="button"
                onClick={() => onDeleteNode(selectedNode.id)}
                className="p-1 text-zinc-400 hover:text-red-500 rounded"
                title="Düğümü Sil"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <label className={labelCls}>Düğüm Başlığı</label>
              <input
                type="text"
                value={selectedNode.title}
                onChange={(e) =>
                  onUpdateNode(selectedNode.id, (n) => ({ ...n, title: e.target.value }))
                }
                className={inputCls}
              />
            </div>

            {(selectedNode.kind === 'onClick' ||
              selectedNode.kind === 'onChange' ||
              selectedNode.kind === 'setText' ||
              selectedNode.kind === 'setVisible' ||
              selectedNode.kind === 'playAnimation' ||
              selectedNode.kind === 'counter' ||
              selectedNode.kind === 'getValue') && (
              <div>
                <label className={labelCls}>Hedef Bileşen</label>
                <select
                  value={selectedNode.config.elementId ?? ''}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, (n) => ({
                      ...n,
                      config: { ...n.config, elementId: e.target.value },
                    }))
                  }
                  className={inputCls}
                >
                  <option value="">Seçiniz...</option>
                  {flatElements.map((el) => (
                    <option key={el.id} value={el.id}>
                      {el.name} ({el.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedNode.kind === 'counter' && (
              <div>
                <label className={labelCls}>Artış / Azalış Adımı</label>
                <input
                  type="number"
                  value={selectedNode.config.counterStep ?? 1}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, (n) => ({
                      ...n,
                      config: { ...n.config, counterStep: Number(e.target.value) },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            )}

            {selectedNode.kind === 'delay' && (
              <div>
                <label className={labelCls}>Bekleme Süresi (ms)</label>
                <input
                  type="number"
                  step={100}
                  min={0}
                  value={selectedNode.config.delayMs ?? 300}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, (n) => ({
                      ...n,
                      config: { ...n.config, delayMs: Number(e.target.value) },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            )}

            {selectedNode.kind === 'setText' && (
              <div>
                <label className={labelCls}>Metin Şablonu (Veri için {'{value}'})</label>
                <input
                  type="text"
                  value={selectedNode.config.template ?? '{value}'}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, (n) => ({
                      ...n,
                      config: { ...n.config, template: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            )}

            {selectedNode.kind === 'setVisible' && (
              <div>
                <label className={labelCls}>Görünürlük Modu</label>
                <select
                  value={selectedNode.config.visibilityMode ?? 'toggle'}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, (n) => ({
                      ...n,
                      config: {
                        ...n.config,
                        visibilityMode: e.target.value as 'show' | 'hide' | 'toggle',
                      },
                    }))
                  }
                  className={inputCls}
                >
                  <option value="toggle">Değiştir (Toggle)</option>
                  <option value="show">Göster</option>
                  <option value="hide">Gizle</option>
                </select>
              </div>
            )}

            {selectedNode.kind === 'notify' && (
              <div>
                <label className={labelCls}>Bildirim Mesajı</label>
                <textarea
                  rows={2}
                  value={selectedNode.config.message ?? ''}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, (n) => ({
                      ...n,
                      config: { ...n.config, message: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            )}

            {selectedNode.kind === 'concat' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Ön Ek</label>
                  <input
                    type="text"
                    value={selectedNode.config.prefix ?? ''}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        config: { ...n.config, prefix: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Son Ek</label>
                  <input
                    type="text"
                    value={selectedNode.config.suffix ?? ''}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        config: { ...n.config, suffix: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {selectedNode.kind === 'math' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>İşlem</label>
                  <select
                    value={selectedNode.config.mathOp ?? 'mul'}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        config: {
                          ...n.config,
                          mathOp: e.target.value as 'add' | 'sub' | 'mul' | 'div',
                        },
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="add">Topla (+)</option>
                    <option value="sub">Çıkar (-)</option>
                    <option value="mul">Çarp (×)</option>
                    <option value="div">Böl (÷)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Değer</label>
                  <input
                    type="number"
                    value={selectedNode.config.operand ?? 1}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        config: { ...n.config, operand: Number(e.target.value) },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {selectedNode.kind === 'branch' && (
              <div className="space-y-2.5">
                <div>
                  <label className={labelCls}>Operatör</label>
                  <select
                    value={selectedNode.config.operator ?? 'equals'}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        config: {
                          ...n.config,
                          operator: e.target.value as 'equals' | 'contains' | 'gt' | 'lt',
                        },
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="equals">Eşittir (=)</option>
                    <option value="contains">İçerir</option>
                    <option value="gt">Büyüktür (&gt;)</option>
                    <option value="lt">Küçüktür (&lt;)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Karşılaştırma Değeri</label>
                  <input
                    type="text"
                    value={selectedNode.config.compareValue ?? ''}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, (n) => ({
                        ...n,
                        config: { ...n.config, compareValue: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>
        ) : selectedElement ? (
          /* UI ELEMENT INSPECTOR + SINIRSIZ ÖZELLEŞTİRME */
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                  {selectedElement.name}
                </div>
                <div className="text-[11px] font-mono text-zinc-400">{selectedElement.id}</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateAdvStyle({ locked: !curAdv.locked })}
                  className="p-1.5 text-zinc-400 hover:text-amber-500 rounded"
                  title={curAdv.locked ? 'Kilidi Aç' : 'Kilitle'}
                >
                  {curAdv.locked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteElement(selectedElement.id)}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded"
                  title="Bileşeni Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Content & Properties */}
            <div className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <div>
                <label className={labelCls}>Bileşen Adı</label>
                <input
                  type="text"
                  value={selectedElement.name}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, (el) => ({ ...el, name: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>

              {(selectedElement.type === 'heading' ||
                selectedElement.type === 'text' ||
                selectedElement.type === 'code') && (
                <div>
                  <label className={labelCls}>İçerik Metni</label>
                  <textarea
                    rows={selectedElement.type === 'heading' ? 2 : 3}
                    value={selectedElement.text ?? ''}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({ ...el, text: e.target.value }))
                    }
                    className={`${inputCls} ${selectedElement.type === 'code' ? 'font-mono' : ''}`}
                  />
                </div>
              )}

              {selectedElement.type === 'heading' && (
                <div>
                  <label className={labelCls}>Başlık Boyutu</label>
                  <div className="grid grid-cols-3 gap-1">
                    {([1, 2, 3] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          onUpdateElement(selectedElement.id, (el) => ({
                            ...el,
                            headingLevel: lvl,
                          }))
                        }
                        className={`py-1 text-xs rounded border ${
                          selectedElement.headingLevel === lvl
                            ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        H{lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(selectedElement.type === 'accordion' ||
                selectedElement.type === 'button' ||
                selectedElement.type === 'input' ||
                selectedElement.type === 'textarea' ||
                selectedElement.type === 'dropdown' ||
                selectedElement.type === 'checkbox' ||
                selectedElement.type === 'toggle' ||
                selectedElement.type === 'buttonGroup' ||
                selectedElement.type === 'slider' ||
                selectedElement.type === 'progress' ||
                selectedElement.type === 'code' ||
                selectedElement.type === 'date' ||
                selectedElement.type === 'metric') && (
                <div>
                  <label className={labelCls}>Etiket</label>
                  <input
                    type="text"
                    value={selectedElement.label ?? ''}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        label: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              )}

              {(selectedElement.type === 'progress' || selectedElement.type === 'spacer') && (
                <div>
                  <label className={labelCls}>
                    {selectedElement.type === 'spacer' ? 'Boşluk Yüksekliği (px)' : 'Değer (%)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedElement.type === 'spacer' ? 240 : 100}
                    value={selectedElement.numericValue ?? 50}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        numericValue: Number(e.target.value),
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              )}

              {selectedElement.type === 'metric' && (
                <>
                  <div>
                    <label className={labelCls}>Gösterge Değeri</label>
                    <input
                      type="text"
                      value={selectedElement.value ?? ''}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          value: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Alt Bilgi</label>
                    <input
                      type="text"
                      value={selectedElement.metricSubtitle ?? ''}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          metricSubtitle: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {(selectedElement.type === 'input' || selectedElement.type === 'textarea') && (
                <div>
                  <label className={labelCls}>Yer Tutucu (Placeholder)</label>
                  <input
                    type="text"
                    value={selectedElement.placeholder ?? ''}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        placeholder: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              )}

              {selectedElement.type === 'button' && (
                <div>
                  <label className={labelCls}>Buton Stili</label>
                  <select
                    value={selectedElement.variant ?? 'primary'}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        variant: e.target.value as 'primary' | 'secondary' | 'outline' | 'ghost',
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="primary">Birincil (Vurgulu)</option>
                    <option value="secondary">İkincil</option>
                    <option value="outline">Çerçeveli</option>
                    <option value="ghost">Sade</option>
                  </select>
                </div>
              )}

              {(selectedElement.type === 'dropdown' ||
                selectedElement.type === 'buttonGroup' ||
                selectedElement.type === 'tabs') && (
                <div>
                  <label className={labelCls}>Seçenekler (virgülle ayırın)</label>
                  <input
                    type="text"
                    value={(selectedElement.options ?? []).join(', ')}
                    onChange={(e) => {
                      const opts = e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        options: opts,
                        value: opts[0] ?? '',
                      }));
                    }}
                    className={inputCls}
                  />
                </div>
              )}

              {selectedElement.type === 'slider' && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={labelCls}>Min</label>
                    <input
                      type="number"
                      value={selectedElement.min ?? 0}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          min: Number(e.target.value),
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Maks</label>
                    <input
                      type="number"
                      value={selectedElement.max ?? 100}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          max: Number(e.target.value),
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Birim</label>
                    <input
                      type="text"
                      value={selectedElement.unit ?? ''}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          unit: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs text-zinc-600 dark:text-zinc-300">Görünür</span>
                <input
                  type="checkbox"
                  checked={selectedElement.visible}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, (el) => ({
                      ...el,
                      visible: e.target.checked,
                    }))
                  }
                  className="accent-[#E50914] w-3.5 h-3.5"
                />
              </label>
            </div>

            {/* Layout Controls */}
            <div className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                Yerleşim
              </div>

              {selectedElement.type === 'grid' && (
                <div>
                  <label className={labelCls}>Izgara Sütun Sayısı</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={selectedElement.layout.columns ?? 2}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        layout: { ...el.layout, columns: Number(e.target.value) },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              )}

              {(selectedElement.type === 'container' || selectedElement.type === 'accordion') && (
                <div>
                  <label className={labelCls}>Yön</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          layout: { ...el.layout, direction: 'col' },
                        }))
                      }
                      className={`py-1.5 text-xs rounded-md border ${
                        selectedElement.layout.direction === 'col'
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      Dikey
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          layout: { ...el.layout, direction: 'row' },
                        }))
                      }
                      className={`py-1.5 text-xs rounded-md border ${
                        selectedElement.layout.direction === 'row'
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      Yatay
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Yüzey</label>
                  <select
                    value={selectedElement.layout.surface}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        layout: {
                          ...el.layout,
                          surface: e.target.value as 'plain' | 'panel' | 'subtle',
                        },
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="plain">Şeffaf</option>
                    <option value="panel">Kart</option>
                    <option value="subtle">Hafif Dolgu</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Genişlik</label>
                  <select
                    value={selectedElement.layout.width}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        layout: { ...el.layout, width: e.target.value as 'full' | 'auto' },
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="full">Tam Genişlik</option>
                    <option value="auto">Otomatik</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>İç Boşluk (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    step={2}
                    value={selectedElement.layout.padding}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        layout: { ...el.layout, padding: Number(e.target.value) },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Aralık (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    step={2}
                    value={selectedElement.layout.gap}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) => ({
                        ...el,
                        layout: { ...el.layout, gap: Number(e.target.value) },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* Sınırsız Özelleştirme (Serbest Dönüşüm & İleri Stil) */}
            <div className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                  Sınırsız Özelleştirme
                </span>
                <button
                  type="button"
                  onClick={() => updateAdvStyle({ ...DEFAULT_ADVANCED_STYLE })}
                  className="text-[10px] text-zinc-400 hover:text-zinc-200"
                >
                  Sıfırla
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-zinc-600 dark:text-zinc-300">Opaklık</span>
                  <span className="font-mono tabular-nums text-zinc-400">{curAdv.opacity}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={curAdv.opacity}
                  onChange={(e) => updateAdvStyle({ opacity: Number(e.target.value) })}
                  className="w-full accent-[#E50914]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Serbest X (px)</label>
                  <input
                    type="number"
                    value={curAdv.offsetX}
                    onChange={(e) => updateAdvStyle({ offsetX: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Serbest Y (px)</label>
                  <input
                    type="number"
                    value={curAdv.offsetY}
                    onChange={(e) => updateAdvStyle({ offsetY: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Döndürme (°)</label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={curAdv.rotation}
                    onChange={(e) => updateAdvStyle({ rotation: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Gölge</label>
                  <select
                    value={curAdv.shadow}
                    onChange={(e) =>
                      updateAdvStyle({ shadow: e.target.value as AdvancedStyleConfig['shadow'] })
                    }
                    className={inputCls}
                  >
                    <option value="none">Yok</option>
                    <option value="sm">Hafif</option>
                    <option value="md">Orta</option>
                    <option value="lg">Derin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Özel Dolgu</label>
                  <input
                    type="color"
                    value={curAdv.customBg || theme.surface}
                    onChange={(e) => updateAdvStyle({ customBg: e.target.value })}
                    className="w-full h-7 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer bg-transparent"
                  />
                </div>
                <div>
                  <label className={labelCls}>Özel Metin</label>
                  <input
                    type="color"
                    value={curAdv.customText || theme.textPrimary}
                    onChange={(e) => updateAdvStyle({ customText: e.target.value })}
                    className="w-full h-7 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer bg-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Quick Flow Trigger Link */}
            {(selectedElement.type === 'button' ||
              selectedElement.type === 'input' ||
              selectedElement.type === 'slider' ||
              selectedElement.type === 'dropdown' ||
              selectedElement.type === 'toggle' ||
              selectedElement.type === 'checkbox' ||
              selectedElement.type === 'tabs' ||
              selectedElement.type === 'date' ||
              selectedElement.type === 'buttonGroup') && (
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                <button
                  type="button"
                  onClick={() =>
                    onQuickCreateEventNode(
                      selectedElement.id,
                      selectedElement.type === 'button' ? 'onClick' : 'onChange'
                    )
                  }
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
                >
                  <GitBranch className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>
                    {selectedElement.type === 'button'
                      ? 'Tıklama Olayı Oluştur'
                      : 'Değişim Olayı Oluştur'}
                  </span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Hiçbir öğe seçili değil
            </p>
            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
              Özelliklerini düzenlemek için tuvalden bir bileşen veya akış alanından bir düğüm seçin.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
