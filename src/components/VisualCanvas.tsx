import React, { useState } from 'react';
import {
  Box,
  Copy,
  Eye,
  EyeOff,
  Infinity as InfinityIcon,
  Layers,
  Maximize,
  Minus,
  Monitor,
  MousePointer,
  MousePointer2,
  Paintbrush,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Smartphone,
  Tablet,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  AppTheme,
  CanvasBreakpoint,
  CanvasToolMode,
  ComponentType,
  UIElement,
} from '../types/studio';
import { flattenElements } from '../utils/flowEngine';
import { CanvasRenderer } from './CanvasRenderer';

interface VisualCanvasProps {
  appTitle: string;
  elements: UIElement[];
  theme: AppTheme;
  selectedIds: string[];
  isPreview: boolean;
  zoom: number;
  toolMode: CanvasToolMode;
  breakpoint: CanvasBreakpoint;
  globalAnimKey: number;
  elementAnimKeys: Record<string, number>;
  hasCopiedStyle: boolean;
  notifications: string[];
  onToolModeChange: (mode: CanvasToolMode) => void;
  onBreakpointChange: (bp: CanvasBreakpoint) => void;
  onPlayAllAnimations: () => void;
  onPlaySingleAnimation: (id: string) => void;
  onBrushApply: (id: string) => void;
  onZoomChange: (zoom: number) => void;
  onSelect: (id: string | null, additive?: boolean) => void;
  onClearCanvas: () => void;
  onMoveElement: (id: string, dir: 'up' | 'down') => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onBatchGroup: () => void;
  onBatchDuplicate: () => void;
  onBatchToggleVisibility: () => void;
  onBatchDelete: () => void;
  onClearSelection: () => void;
  onDropNewComponent: (type: ComponentType, targetContainerId: string | null) => void;
  onElementUpdate: (id: string, updater: (el: UIElement) => UIElement) => void;
  onTriggerEvent: (kind: 'onClick' | 'onChange', elementId: string, value?: string) => void;
  onDismissNotification: (idx: number) => void;
}

export const VisualCanvas: React.FC<VisualCanvasProps> = ({
  appTitle,
  elements,
  theme,
  selectedIds,
  isPreview,
  zoom,
  toolMode,
  breakpoint,
  globalAnimKey,
  elementAnimKeys,
  hasCopiedStyle,
  notifications,
  onToolModeChange,
  onBreakpointChange,
  onPlayAllAnimations,
  onPlaySingleAnimation,
  onBrushApply,
  onZoomChange,
  onSelect,
  onClearCanvas,
  onMoveElement,
  onDuplicateElement,
  onDeleteElement,
  onBatchGroup,
  onBatchDuplicate,
  onBatchToggleVisibility,
  onBatchDelete,
  onClearSelection,
  onDropNewComponent,
  onElementUpdate,
  onTriggerEvent,
  onDismissNotification,
}) => {
  const [isDragOverRoot, setIsDragOverRoot] = useState(false);
  const totalCount = flattenElements(elements).length;

  const handleRootDragOver = (e: React.DragEvent) => {
    if (isPreview) return;
    e.preventDefault();
    setIsDragOverRoot(true);
  };

  const handleRootDragLeave = () => {
    setIsDragOverRoot(false);
  };

  const handleRootDrop = (e: React.DragEvent) => {
    if (isPreview) return;
    e.preventDefault();
    setIsDragOverRoot(false);
    const compType = e.dataTransfer.getData('application/x-forma-component') as ComponentType;
    if (compType) {
      onDropNewComponent(compType, null);
    }
  };

  const tools: { id: CanvasToolMode; label: string; shortcut: string; icon: React.ReactNode }[] = [
    { id: 'select', label: 'Seç', shortcut: 'V', icon: <MousePointer className="w-3.5 h-3.5" /> },
    { id: 'multi', label: 'Çoklu Seç', shortcut: 'M', icon: <MousePointer2 className="w-3.5 h-3.5" /> },
    { id: 'text', label: 'Metin', shortcut: 'T', icon: <Type className="w-3.5 h-3.5" /> },
    { id: 'ruler', label: 'Cetvel', shortcut: 'R', icon: <Ruler className="w-3.5 h-3.5" /> },
    {
      id: 'brush',
      label: hasCopiedStyle ? 'Stili Uygula' : 'Stil Al',
      shortcut: 'B',
      icon: <Paintbrush className="w-3.5 h-3.5" />,
    },
  ];

  const breakpoints: { id: CanvasBreakpoint; label: string; icon: React.ReactNode }[] = [
    { id: 'desktop', label: 'Masaüstü (840px)', icon: <Monitor className="w-3.5 h-3.5" /> },
    { id: 'tablet', label: 'Tablet (640px)', icon: <Tablet className="w-3.5 h-3.5" /> },
    { id: 'mobile', label: 'Mobil (380px)', icon: <Smartphone className="w-3.5 h-3.5" /> },
    { id: 'unlimited', label: 'Sınırsız (%100)', icon: <InfinityIcon className="w-3.5 h-3.5" /> },
  ];

  const frameMaxWidth =
    breakpoint === 'mobile'
      ? '380px'
      : breakpoint === 'tablet'
      ? '640px'
      : breakpoint === 'unlimited'
      ? '100%'
      : '840px';

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-zinc-100 dark:bg-[#09090B]">
      {/* Multi-Tool Canvas Toolbar */}
      <div className="h-10 shrink-0 px-3 border-b border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] flex items-center justify-between gap-3 overflow-x-auto">
        {/* Left: Status + Multi-Tool Selector */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 whitespace-nowrap">
              {isPreview ? (
                <Eye className="w-3.5 h-3.5 text-[#E50914]" />
              ) : (
                <Layers className="w-3.5 h-3.5 text-zinc-400" />
              )}
              {isPreview ? 'Canlı Önizleme' : 'Görsel Tuval'}
            </span>
            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="tabular-nums whitespace-nowrap">{totalCount} öğe</span>
          </div>

          {!isPreview && (
            <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-zinc-100 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800">
              {tools.map((t) => {
                const active = toolMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onToolModeChange(t.id)}
                    title={`${t.label} (${t.shortcut})`}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {t.icon}
                    <span className="hidden xl:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Breakpoints + Play Animations + Zoom + Clear */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-zinc-100 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800">
            {breakpoints.map((bp) => {
              const active = breakpoint === bp.id;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => onBreakpointChange(bp.id)}
                  title={bp.label}
                  className={`p-1 rounded transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {bp.icon}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onPlayAllAnimations}
            title="Tüm Giriş Animasyonlarını Oynat"
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] text-zinc-700 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors whitespace-nowrap"
          >
            <Play className="w-3 h-3 text-[#E50914]" />
            <span>Oynat</span>
          </button>

          <div className="flex items-center border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden bg-zinc-50 dark:bg-[#09090B]">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(50, zoom - 10))}
              title="Uzaklaştır"
              className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
              %{zoom}
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(140, zoom + 10))}
              title="Yakınlaştır"
              className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
            {zoom !== 100 && (
              <button
                type="button"
                onClick={() => onZoomChange(100)}
                title="Sıfırla"
                className="p-1.5 border-l border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          {!isPreview && elements.length > 0 && (
            <button
              type="button"
              onClick={onClearCanvas}
              className="flex items-center gap-1 px-2 py-1 text-xs text-zinc-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Temizle</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Architectural Dot-Grid Viewport */}
      <div
        onClick={() => !isPreview && onSelect(null)}
        onDragOver={handleRootDragOver}
        onDragLeave={handleRootDragLeave}
        onDrop={handleRootDrop}
        className="relative flex-1 overflow-auto studio-dot-grid p-6 sm:p-8 flex justify-center items-start"
      >
        {/* Multi-Selection Batch Action Bar */}
        {!isPreview && selectedIds.length > 1 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#111114] text-white border border-zinc-700 shadow-xl text-xs"
          >
            <span className="font-mono tabular-nums font-medium px-1.5 text-[#E50914]">
              {selectedIds.length} öğe seçili
            </span>
            <span className="h-4 w-px bg-zinc-700" />
            <button
              type="button"
              onClick={onBatchGroup}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Grupla</span>
            </button>
            <button
              type="button"
              onClick={onBatchDuplicate}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Çoğalt</span>
            </button>
            <button
              type="button"
              onClick={onBatchToggleVisibility}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Gizle/Göster</span>
            </button>
            <button
              type="button"
              onClick={onBatchDelete}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-red-600/80 text-red-400 hover:text-white transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Sil</span>
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              title="Seçimi Temizle"
              className="p-1 rounded hover:bg-zinc-800 text-zinc-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Live Toast Notifications from Flow Engine */}
        {notifications.length > 0 && (
          <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-xs">
            {notifications.map((msg, i) => (
              <div
                key={i}
                onClick={() => onDismissNotification(i)}
                className="px-4 py-2.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-medium shadow-lg border border-zinc-700/40 cursor-pointer"
              >
                {msg}
              </div>
            ))}
          </div>
        )}

        {/* App Frame with Dynamic Breakpoint Width */}
        <div
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'top center',
            maxWidth: frameMaxWidth,
            backgroundColor: theme.background,
            borderColor: isDragOverRoot ? theme.accent : theme.border,
            borderRadius: `${theme.radius + 4}px`,
          }}
          className="w-full border shadow-sm transition-all duration-200 overflow-hidden"
        >
          {/* Minimalist App Title Bar */}
          <div
            style={{
              backgroundColor: theme.surface,
              borderBottom: `1px solid ${theme.border}`,
            }}
            className="px-5 py-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold tracking-tight" style={{ color: theme.textPrimary }}>
                {appTitle || 'Yeni Uygulama'}
              </span>
              {breakpoint === 'unlimited' && (
                <span
                  className="text-[10px] font-mono flex items-center gap-1 opacity-60"
                  style={{ color: theme.textSecondary }}
                >
                  <Maximize className="w-3 h-3" />
                  Sınırsız Tuval
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 opacity-40">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.textSecondary }} />
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.textSecondary }} />
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.textSecondary }} />
            </div>
          </div>

          {/* App Body */}
          <div className="p-6 flex flex-col gap-4 min-h-[260px]">
            {elements.length === 0 ? (
              <div
                style={{
                  borderColor: isDragOverRoot ? theme.accent : theme.border,
                  color: theme.textSecondary,
                }}
                className="flex-1 min-h-[200px] border border-dashed rounded-lg flex flex-col items-center justify-center gap-2 p-8 text-center"
              >
                <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>
                  Tuval şu an boş
                </p>
                <p className="text-xs max-w-xs">
                  Sol panelden bileşenlere tıklayın veya bu alana sürükleyip bırakarak arayüzünüzü oluşturun.
                </p>
              </div>
            ) : (
              elements.map((el) => (
                <CanvasRenderer
                  key={el.id}
                  element={el}
                  theme={theme}
                  selectedIds={selectedIds}
                  isPreview={isPreview}
                  toolMode={toolMode}
                  parentDirection="col"
                  globalAnimKey={globalAnimKey}
                  elementAnimKeys={elementAnimKeys}
                  onSelect={onSelect}
                  onMove={onMoveElement}
                  onDuplicate={onDuplicateElement}
                  onDelete={onDeleteElement}
                  onDropNewComponent={(type, targetId) => onDropNewComponent(type, targetId)}
                  onElementUpdate={onElementUpdate}
                  onTriggerEvent={onTriggerEvent}
                  onPlaySingleAnimation={onPlaySingleAnimation}
                  onBrushApply={onBrushApply}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
