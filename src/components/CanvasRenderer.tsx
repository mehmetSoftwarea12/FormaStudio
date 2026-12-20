import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Lock,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AppTheme,
  CanvasToolMode,
  ComponentType,
  UIElement,
} from '../types/studio';
import { isContainerType } from '../utils/flowEngine';

interface CanvasRendererProps {
  element: UIElement;
  theme: AppTheme;
  selectedIds: string[];
  isPreview: boolean;
  toolMode: CanvasToolMode;
  parentDirection: 'col' | 'row' | 'grid';
  globalAnimKey: number;
  elementAnimKeys: Record<string, number>;
  onSelect: (id: string, additive?: boolean) => void;
  onMove: (id: string, dir: 'up' | 'down') => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onDropNewComponent: (type: ComponentType, targetContainerId: string) => void;
  onElementUpdate: (id: string, updater: (el: UIElement) => UIElement) => void;
  onTriggerEvent: (kind: 'onClick' | 'onChange', elementId: string, value?: string) => void;
  onPlaySingleAnimation: (id: string) => void;
  onBrushApply: (id: string) => void;
}

export const CanvasRenderer: React.FC<CanvasRendererProps> = ({
  element,
  theme,
  selectedIds,
  isPreview,
  toolMode,
  parentDirection,
  globalAnimKey,
  elementAnimKeys,
  onSelect,
  onMove,
  onDuplicate,
  onDelete,
  onDropNewComponent,
  onElementUpdate,
  onTriggerEvent,
  onPlaySingleAnimation,
  onBrushApply,
}) => {
  const [dragOverContainer, setDragOverContainer] = useState(false);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [inlineDraft, setInlineDraft] = useState('');

  if (!element.visible && isPreview) {
    return null;
  }

  const isSelected = !isPreview && selectedIds.includes(element.id);
  const isPrimarySelected = !isPreview && selectedIds[0] === element.id;
  const isContainerLike = isContainerType(element.type);
  const advStyle = element.style;
  const anim = element.animation;

  const getSurfaceStyle = (): React.CSSProperties => {
    const bw = advStyle?.borderWidth ?? 1;
    const base: React.CSSProperties = {
      borderRadius: `${theme.radius}px`,
      padding: element.layout.padding ? `${element.layout.padding}px` : undefined,
      width: element.layout.width === 'full' ? '100%' : 'auto',
    };

    if (element.layout.surface === 'panel') {
      base.backgroundColor = advStyle?.customBg || theme.surface;
      base.border = `${bw}px solid ${theme.border}`;
    } else if (element.layout.surface === 'subtle') {
      base.backgroundColor = advStyle?.customBg || theme.surfaceSubtle;
      base.border = `${bw}px solid ${theme.border}`;
    } else if (advStyle?.customBg) {
      base.backgroundColor = advStyle.customBg;
    }

    if (advStyle) {
      if (advStyle.shadow === 'sm') base.boxShadow = '0 1px 3px rgba(0,0,0,0.12)';
      if (advStyle.shadow === 'md') base.boxShadow = '0 6px 16px rgba(0,0,0,0.18)';
      if (advStyle.shadow === 'lg') base.boxShadow = '0 14px 32px rgba(0,0,0,0.26)';
      if (advStyle.blur > 0) base.filter = `blur(${advStyle.blur}px)`;
    }

    return base;
  };

  const flexStyle: React.CSSProperties =
    element.type === 'grid'
      ? {
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(1, element.layout.columns ?? 2)}, minmax(0, 1fr))`,
          gap: `${element.layout.gap}px`,
        }
      : {
          display: 'flex',
          flexDirection: element.layout.direction === 'row' ? 'row' : 'column',
          gap: `${element.layout.gap}px`,
          alignItems:
            element.layout.align === 'center'
              ? 'center'
              : element.layout.align === 'end'
              ? 'flex-end'
              : element.layout.align === 'stretch'
              ? 'stretch'
              : 'flex-start',
          justifyContent:
            element.layout.justify === 'center'
              ? 'center'
              : element.layout.justify === 'end'
              ? 'flex-end'
              : element.layout.justify === 'between'
              ? 'space-between'
              : 'flex-start',
          flexWrap: element.layout.direction === 'row' ? 'wrap' : 'nowrap',
        };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isContainerLike || isPreview || advStyle?.locked) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOverContainer(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.stopPropagation();
    setDragOverContainer(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isContainerLike || isPreview || advStyle?.locked) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOverContainer(false);
    const compType = e.dataTransfer.getData('application/x-forma-component') as ComponentType;
    if (compType) {
      onDropNewComponent(compType, element.id);
    }
  };

  const startInlineEdit = () => {
    if (isPreview || advStyle?.locked) return;
    if (
      element.type === 'heading' ||
      element.type === 'text' ||
      element.type === 'button' ||
      element.type === 'metric'
    ) {
      const cur =
        element.type === 'button'
          ? element.label ?? ''
          : element.type === 'metric'
          ? element.value ?? ''
          : element.text ?? '';
      setInlineDraft(cur);
      setInlineEditing(true);
    }
  };

  const commitInlineEdit = () => {
    setInlineEditing(false);
    onElementUpdate(element.id, (el) => {
      if (el.type === 'button') return { ...el, label: inlineDraft };
      if (el.type === 'metric') return { ...el, value: inlineDraft };
      return { ...el, text: inlineDraft };
    });
  };

  // Compute Motion animation props
  const animKey = `${element.id}-${globalAnimKey}-${elementAnimKeys[element.id] ?? 0}`;
  const getInitialAnim = () => {
    if (!anim || anim.entrance === 'none') return false;
    switch (anim.entrance) {
      case 'fade':
        return { opacity: 0 };
      case 'slideUp':
        return { opacity: 0, y: 18 };
      case 'slideDown':
        return { opacity: 0, y: -18 };
      case 'slideLeft':
        return { opacity: 0, x: 22 };
      case 'scale':
        return { opacity: 0, scale: 0.92 };
      case 'spring':
        return { opacity: 0, scale: 0.85, y: 12 };
      case 'blur':
        return { opacity: 0, filter: 'blur(8px)' };
      default:
        return false;
    }
  };

  const getTargetAnim = () => {
    const baseOpacity = !element.visible && !isPreview ? 0.42 : (advStyle?.opacity ?? 100) / 100;
    const baseX = advStyle?.offsetX ?? 0;
    const baseY = advStyle?.offsetY ?? 0;
    const baseRot = advStyle?.rotation ?? 0;

    if (anim?.loopMode === 'float') {
      return {
        opacity: baseOpacity,
        x: baseX,
        y: [baseY, baseY - 6, baseY],
        scale: 1,
        rotate: baseRot,
        filter: advStyle?.blur ? `blur(${advStyle.blur}px)` : 'blur(0px)',
      };
    }

    if (anim?.loopMode === 'pulse') {
      return {
        opacity: [baseOpacity, baseOpacity * 0.72, baseOpacity],
        x: baseX,
        y: baseY,
        scale: [1, 1.025, 1],
        rotate: baseRot,
        filter: advStyle?.blur ? `blur(${advStyle.blur}px)` : 'blur(0px)',
      };
    }

    return {
      opacity: baseOpacity,
      x: baseX,
      y: baseY,
      scale: 1,
      rotate: baseRot,
      filter: advStyle?.blur ? `blur(${advStyle.blur}px)` : 'blur(0px)',
    };
  };

  const getTransition = () => {
    if (anim?.loopMode && anim.loopMode !== 'none') {
      return {
        duration: Math.max(0.8, (anim?.duration ?? 0.4) * 3),
        repeat: Infinity,
        ease: 'easeInOut' as const,
      };
    }
    if (anim?.easing === 'spring' || anim?.entrance === 'spring') {
      return {
        type: 'spring' as const,
        stiffness: 340,
        damping: 22,
        delay: anim?.delay ?? 0,
      };
    }
    const ease =
      anim?.easing === 'linear'
        ? ('linear' as const)
        : anim?.easing === 'cubic'
        ? ([0.16, 1, 0.3, 1] as const)
        : ('easeOut' as const);
    return {
      duration: anim?.duration ?? 0.3,
      delay: anim?.delay ?? 0,
      ease,
    };
  };

  const childDir: 'col' | 'row' | 'grid' =
    element.type === 'grid' ? 'grid' : element.layout.direction;

  const renderChildList = (children: UIElement[]) =>
    children.map((child) => (
      <CanvasRenderer
        key={child.id}
        element={child}
        theme={theme}
        selectedIds={selectedIds}
        isPreview={isPreview}
        toolMode={toolMode}
        parentDirection={childDir}
        globalAnimKey={globalAnimKey}
        elementAnimKeys={elementAnimKeys}
        onSelect={onSelect}
        onMove={onMove}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onDropNewComponent={onDropNewComponent}
        onElementUpdate={onElementUpdate}
        onTriggerEvent={onTriggerEvent}
        onPlaySingleAnimation={onPlaySingleAnimation}
        onBrushApply={onBrushApply}
      />
    ));

  const renderInnerContent = () => {
    if (inlineEditing) {
      return (
        <input
          autoFocus
          value={inlineDraft}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setInlineDraft(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitInlineEdit();
            if (e.key === 'Escape') setInlineEditing(false);
          }}
          style={{
            backgroundColor: theme.background,
            color: advStyle?.customText || theme.textPrimary,
            border: `1px solid ${theme.accent}`,
            borderRadius: `${Math.max(4, theme.radius - 2)}px`,
          }}
          className="w-full px-2.5 py-1 text-sm font-medium focus:outline-none"
        />
      );
    }

    switch (element.type) {
      case 'container':
      case 'grid':
        return (
          <div
            style={{ ...flexStyle, minHeight: element.children.length === 0 ? '64px' : undefined }}
            className="w-full"
          >
            {element.children.length === 0 && !isPreview ? (
              <div
                className="col-span-full w-full py-5 px-3 flex items-center justify-center gap-2 text-xs rounded border border-dashed"
                style={{
                  borderColor: dragOverContainer ? theme.accent : theme.border,
                  color: theme.textSecondary,
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {element.type === 'grid'
                    ? `Izgara (${element.layout.columns ?? 2} sütun) içine bileşen sürükleyin`
                    : 'Bileşeni buraya sürükleyin'}
                </span>
              </div>
            ) : (
              renderChildList(element.children)
            )}
          </div>
        );

      case 'accordion': {
        const open = element.isOpen ?? true;
        return (
          <div className="w-full">
            <button
              type="button"
              onClick={(e) => {
                if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
                onElementUpdate(element.id, (el) => ({ ...el, isOpen: !(el.isOpen ?? true) }));
                e.stopPropagation();
              }}
              className="w-full flex items-center justify-between text-left font-medium text-sm py-0.5"
              style={{ color: advStyle?.customText || theme.textPrimary }}
            >
              <span>{element.label || 'Akordeon Başlığı'}</span>
              {open ? (
                <ChevronDown className="w-4 h-4 shrink-0" style={{ color: theme.textSecondary }} />
              ) : (
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: theme.textSecondary }} />
              )}
            </button>
            {open && (
              <div
                style={{
                  ...flexStyle,
                  marginTop: '12px',
                  paddingTop: '12px',
                  borderTop: `1px solid ${theme.border}`,
                }}
                className="w-full"
              >
                {element.children.length === 0 && !isPreview ? (
                  <div
                    className="w-full py-4 text-center text-xs rounded border border-dashed"
                    style={{ borderColor: theme.border, color: theme.textSecondary }}
                  >
                    Akordeon içine bileşen sürükleyin
                  </div>
                ) : (
                  renderChildList(element.children)
                )}
              </div>
            )}
          </div>
        );
      }

      case 'tabs': {
        const opts = element.options ?? ['Genel', 'Detaylar', 'Ayarlar'];
        const activeTab = element.value || opts[0];
        return (
          <div className="w-full space-y-3">
            <div
              className="flex items-center gap-1 border-b"
              style={{ borderColor: theme.border }}
            >
              {opts.map((opt) => {
                const active = opt === activeTab;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
                      onElementUpdate(element.id, (el) => ({ ...el, value: opt }));
                      onTriggerEvent('onChange', element.id, opt);
                    }}
                    style={{
                      color: active ? theme.accent : theme.textSecondary,
                      borderBottom: active ? `2px solid ${theme.accent}` : '2px solid transparent',
                    }}
                    className="px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            <div style={flexStyle} className="w-full">
              {element.children.length === 0 ? (
                <div className="text-xs py-2" style={{ color: theme.textSecondary }}>
                  Aktif sekme: <strong style={{ color: theme.textPrimary }}>{activeTab}</strong>
                </div>
              ) : (
                renderChildList(element.children)
              )}
            </div>
          </div>
        );
      }

      case 'divider':
        return <div className="w-full h-px my-1" style={{ backgroundColor: theme.border }} />;

      case 'spacer':
        return (
          <div
            style={{ height: `${element.numericValue ?? 24}px` }}
            className="w-full flex items-center justify-center"
          >
            {!isPreview && (
              <span className="text-[10px] font-mono opacity-40" style={{ color: theme.textSecondary }}>
                Boşluk {element.numericValue ?? 24}px
              </span>
            )}
          </div>
        );

      case 'heading': {
        const sizeClass =
          element.headingLevel === 1
            ? 'text-2xl font-bold tracking-tight'
            : element.headingLevel === 3
            ? 'text-base font-semibold'
            : 'text-xl font-semibold tracking-tight';
        return (
          <div
            className={sizeClass}
            style={{ color: advStyle?.customText || theme.textPrimary, textWrap: 'balance' }}
          >
            {element.text || 'Başlık'}
          </div>
        );
      }

      case 'text':
        return (
          <p
            className="text-sm leading-relaxed"
            style={{ color: advStyle?.customText || theme.textSecondary }}
          >
            {element.text || 'Metin bloğu'}
          </p>
        );

      case 'metric':
        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium" style={{ color: theme.textSecondary }}>
              {element.label || 'Gösterge'}
            </span>
            <span
              className="text-2xl font-bold tracking-tight tabular-nums"
              style={{ color: advStyle?.customText || theme.textPrimary }}
            >
              {element.value || '0'}
            </span>
            {element.metricSubtitle && (
              <span className="text-xs tabular-nums" style={{ color: theme.textSecondary }}>
                {element.metricSubtitle}
              </span>
            )}
          </div>
        );

      case 'progress': {
        const val = element.numericValue ?? 68;
        const max = element.max ?? 100;
        const pct = Math.min(100, Math.max(0, (val / Math.max(1, max)) * 100));
        return (
          <div className="w-full flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium" style={{ color: theme.textPrimary }}>
                {element.label || 'İlerleme'}
              </span>
              <span className="font-mono tabular-nums" style={{ color: theme.textSecondary }}>
                {Math.round(pct)}%
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: theme.surfaceSubtle, border: `1px solid ${theme.border}` }}
            >
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: theme.accent }}
              />
            </div>
          </div>
        );
      }

      case 'code':
        return (
          <div className="w-full space-y-1.5">
            {element.label && (
              <div className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>
                {element.label}
              </div>
            )}
            <pre
              className="w-full p-3 text-xs font-mono overflow-x-auto leading-relaxed"
              style={{
                backgroundColor: theme.background,
                color: advStyle?.customText || theme.textPrimary,
                border: `1px solid ${theme.border}`,
                borderRadius: `${Math.max(4, theme.radius - 2)}px`,
              }}
            >
              {element.text || ''}
            </pre>
          </div>
        );

      case 'table': {
        const headers = element.tableHeaders ?? ['Sütun 1', 'Sütun 2'];
        const rows = element.tableRows ?? [];
        return (
          <div
            className="w-full overflow-x-auto"
            style={{
              border: `1px solid ${theme.border}`,
              borderRadius: `${theme.radius}px`,
            }}
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  style={{
                    backgroundColor: theme.surfaceSubtle,
                    borderBottom: `1px solid ${theme.border}`,
                  }}
                >
                  {headers.map((h, i) => (
                    <th key={i} className="px-3 py-2.5 font-semibold" style={{ color: theme.textPrimary }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    style={{
                      borderBottom: rIdx < rows.length - 1 ? `1px solid ${theme.border}` : undefined,
                    }}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2.5 tabular-nums"
                        style={{ color: cIdx === 0 ? theme.textPrimary : theme.textSecondary }}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'button': {
        const variant = element.variant ?? 'primary';
        const btnStyle: React.CSSProperties = {
          borderRadius: `${Math.max(4, theme.radius - 2)}px`,
          backgroundColor:
            advStyle?.customBg ||
            (variant === 'primary'
              ? theme.accent
              : variant === 'secondary'
              ? theme.surfaceSubtle
              : 'transparent'),
          color:
            advStyle?.customText || (variant === 'primary' ? theme.accentText : theme.textPrimary),
          border: variant === 'outline' ? `1px solid ${theme.border}` : '1px solid transparent',
        };
        return (
          <button
            type="button"
            disabled={element.disabled}
            onClick={(e) => {
              e.stopPropagation();
              if (!isPreview) {
                if (toolMode === 'text') {
                  startInlineEdit();
                  return;
                }
                if (toolMode === 'brush') {
                  onBrushApply(element.id);
                  return;
                }
                onSelect(element.id, e.shiftKey || toolMode === 'multi');
              }
              onTriggerEvent('onClick', element.id);
            }}
            style={btnStyle}
            className="px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 active:scale-[0.99] disabled:opacity-50 whitespace-nowrap"
          >
            {element.label || 'Buton'}
          </button>
        );
      }

      case 'input':
        return (
          <div className="flex flex-col gap-1.5 w-full">
            {element.label && (
              <label className="text-xs font-medium" style={{ color: theme.textPrimary }}>
                {element.label}
              </label>
            )}
            <input
              type="text"
              value={element.value ?? ''}
              placeholder={element.placeholder || ''}
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
              }}
              onChange={(e) => {
                const next = e.target.value;
                onElementUpdate(element.id, (el) => ({ ...el, value: next }));
                onTriggerEvent('onChange', element.id, next);
              }}
              style={{
                backgroundColor: theme.background,
                border: `1px solid ${theme.border}`,
                borderRadius: `${Math.max(4, theme.radius - 2)}px`,
                color: theme.textPrimary,
              }}
              className="w-full px-3 py-2 text-sm focus:outline-none"
            />
          </div>
        );

      case 'date':
        return (
          <div className="flex flex-col gap-1.5 w-full">
            {element.label && (
              <label className="text-xs font-medium" style={{ color: theme.textPrimary }}>
                {element.label}
              </label>
            )}
            <input
              type="date"
              value={element.value ?? ''}
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
              }}
              onChange={(e) => {
                const next = e.target.value;
                onElementUpdate(element.id, (el) => ({ ...el, value: next }));
                onTriggerEvent('onChange', element.id, next);
              }}
              style={{
                backgroundColor: theme.background,
                border: `1px solid ${theme.border}`,
                borderRadius: `${Math.max(4, theme.radius - 2)}px`,
                color: theme.textPrimary,
              }}
              className="w-full px-3 py-2 text-sm font-mono focus:outline-none"
            />
          </div>
        );

      case 'textarea':
        return (
          <div className="flex flex-col gap-1.5 w-full">
            {element.label && (
              <label className="text-xs font-medium" style={{ color: theme.textPrimary }}>
                {element.label}
              </label>
            )}
            <textarea
              rows={3}
              value={element.value ?? ''}
              placeholder={element.placeholder || ''}
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
              }}
              onChange={(e) => {
                const next = e.target.value;
                onElementUpdate(element.id, (el) => ({ ...el, value: next }));
                onTriggerEvent('onChange', element.id, next);
              }}
              style={{
                backgroundColor: theme.background,
                border: `1px solid ${theme.border}`,
                borderRadius: `${Math.max(4, theme.radius - 2)}px`,
                color: theme.textPrimary,
              }}
              className="w-full px-3 py-2 text-sm focus:outline-none resize-y"
            />
          </div>
        );

      case 'dropdown':
        return (
          <div className="flex flex-col gap-1.5 w-full">
            {element.label && (
              <label className="text-xs font-medium" style={{ color: theme.textPrimary }}>
                {element.label}
              </label>
            )}
            <select
              value={element.value ?? ''}
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
              }}
              onChange={(e) => {
                const next = e.target.value;
                onElementUpdate(element.id, (el) => ({ ...el, value: next }));
                onTriggerEvent('onChange', element.id, next);
              }}
              style={{
                backgroundColor: theme.background,
                border: `1px solid ${theme.border}`,
                borderRadius: `${Math.max(4, theme.radius - 2)}px`,
                color: theme.textPrimary,
              }}
              className="w-full px-3 py-2 text-sm focus:outline-none"
            >
              {(element.options ?? []).map((opt, idx) => (
                <option key={idx} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );

      case 'checkbox':
        return (
          <label
            onClick={(e) => {
              e.stopPropagation();
              if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
            }}
            className="flex items-center gap-2.5 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={Boolean(element.checked)}
              onChange={(e) => {
                const next = e.target.checked;
                onElementUpdate(element.id, (el) => ({ ...el, checked: next }));
                onTriggerEvent('onChange', element.id, next ? 'Evet' : 'Hayır');
              }}
              style={{ accentColor: theme.accent }}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm" style={{ color: theme.textPrimary }}>
              {element.label || 'Onay kutusu'}
            </span>
          </label>
        );

      case 'toggle': {
        const on = Boolean(element.checked);
        return (
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
              const next = !on;
              onElementUpdate(element.id, (el) => ({ ...el, checked: next }));
              onTriggerEvent('onChange', element.id, next ? 'Açık' : 'Kapalı');
            }}
            className="flex items-center justify-between gap-3 cursor-pointer select-none py-0.5"
          >
            <span className="text-sm" style={{ color: theme.textPrimary }}>
              {element.label || 'Anahtar'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              style={{
                backgroundColor: on ? theme.accent : theme.border,
              }}
              className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-150"
            >
              <span
                className="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 mt-0.5"
                style={{
                  transform: on ? 'translateX(18px)' : 'translateX(2px)',
                }}
              />
            </button>
          </div>
        );
      }

      case 'buttonGroup': {
        const options = element.options ?? ['Seçenek A', 'Seçenek B'];
        return (
          <div className="flex flex-col gap-1.5 w-full">
            {element.label && (
              <span className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                {element.label}
              </span>
            )}
            <div
              className="grid gap-1 p-1 w-full"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, options.length)}, minmax(0, 1fr))`,
                backgroundColor: theme.surfaceSubtle,
                border: `1px solid ${theme.border}`,
                borderRadius: `${Math.max(4, theme.radius - 2)}px`,
              }}
            >
              {options.map((opt) => {
                const active = element.value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
                      onElementUpdate(element.id, (el) => ({ ...el, value: opt }));
                      onTriggerEvent('onChange', element.id, opt);
                    }}
                    style={{
                      backgroundColor: active ? theme.accent : 'transparent',
                      color: active ? theme.accentText : theme.textSecondary,
                      borderRadius: `${Math.max(3, theme.radius - 4)}px`,
                    }}
                    className="px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate"
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'slider': {
        const val = element.numericValue ?? 50;
        const min = element.min ?? 0;
        const max = element.max ?? 100;
        const step = element.step ?? 1;
        return (
          <div className="flex flex-col gap-2 w-full">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium" style={{ color: theme.textPrimary }}>
                {element.label || 'Değer'}
              </span>
              <span className="font-mono tabular-nums font-medium" style={{ color: theme.textSecondary }}>
                {val}
                {element.unit || ''}
              </span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={val}
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview) onSelect(element.id, e.shiftKey || toolMode === 'multi');
              }}
              onChange={(e) => {
                const next = Number(e.target.value);
                onElementUpdate(element.id, (el) => ({ ...el, numericValue: next }));
                onTriggerEvent('onChange', element.id, String(next));
              }}
              style={{ accentColor: theme.accent }}
              className="w-full cursor-pointer"
            />
          </div>
        );
      }
    }
  };

  return (
    <motion.div
      key={animKey}
      initial={getInitialAnim()}
      animate={getTargetAnim()}
      transition={getTransition()}
      whileHover={anim && anim.hoverScale > 1 ? { scale: anim.hoverScale } : undefined}
      whileTap={anim && anim.tapScale < 1 ? { scale: anim.tapScale } : undefined}
      onClick={(e) => {
        if (isPreview) return;
        e.stopPropagation();
        if (toolMode === 'brush') {
          onBrushApply(element.id);
          return;
        }
        if (toolMode === 'text') {
          startInlineEdit();
          onSelect(element.id, false);
          return;
        }
        onSelect(element.id, e.shiftKey || toolMode === 'multi');
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        startInlineEdit();
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        ...getSurfaceStyle(),
        flex: parentDirection === 'row' && element.layout.width === 'full' ? '1 1 0%' : '0 0 auto',
        minWidth: parentDirection === 'row' && element.layout.width === 'full' ? '180px' : undefined,
        outline: isSelected
          ? '2px solid #E50914'
          : dragOverContainer
          ? '2px dashed #E50914'
          : toolMode === 'ruler' && !isPreview
          ? '1px dashed rgba(244,244,245,0.28)'
          : undefined,
        outlineOffset: '2px',
      }}
      className={`relative group ${
        !isPreview
          ? toolMode === 'text'
            ? 'cursor-text'
            : toolMode === 'brush'
            ? 'cursor-crosshair'
            : 'cursor-pointer hover:outline hover:outline-1 hover:outline-zinc-400/40'
          : ''
      }`}
    >
      {/* Ruler Mode Dimension Badge */}
      {toolMode === 'ruler' && !isPreview && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -bottom-4 right-0 z-10 px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-100 border border-zinc-700 font-mono text-[9px] tabular-nums pointer-events-none"
        >
          p:{element.layout.padding} · g:{element.layout.gap}
          {advStyle?.offsetX || advStyle?.offsetY
            ? ` · Δ(${advStyle.offsetX},${advStyle.offsetY})`
            : ''}
        </div>
      )}

      {isPrimarySelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-7 left-0 z-20 flex items-center gap-0.5 bg-zinc-950 text-white border border-zinc-800 px-1.5 py-0.5 rounded shadow-md text-[11px] font-medium"
        >
          {advStyle?.locked && <Lock className="w-3 h-3 text-amber-400 mr-0.5" />}
          <span className="px-1 max-w-[110px] truncate">{element.name}</span>
          {anim && anim.entrance !== 'none' && (
            <button
              type="button"
              title="Animasyonu Oynat"
              onClick={() => onPlaySingleAnimation(element.id)}
              className="p-0.5 hover:bg-zinc-800 rounded text-[#E50914]"
            >
              <Play className="w-3 h-3" />
            </button>
          )}
          {!advStyle?.locked && (
            <>
              <button
                type="button"
                title="Yukarı Taşı"
                onClick={() => onMove(element.id, 'up')}
                className="p-0.5 hover:bg-zinc-800 rounded"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Aşağı Taşı"
                onClick={() => onMove(element.id, 'down')}
                className="p-0.5 hover:bg-zinc-800 rounded"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Çoğalt"
                onClick={() => onDuplicate(element.id)}
                className="p-0.5 hover:bg-zinc-800 rounded"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Sil"
                onClick={() => onDelete(element.id)}
                className="p-0.5 hover:bg-red-600 rounded"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}
        </div>
      )}

      {renderInnerContent()}
    </motion.div>
  );
};
