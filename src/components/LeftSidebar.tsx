import React, { useState } from 'react';
import {
  AlignLeft,
  BarChart3,
  Box,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Columns3,
  Eye,
  EyeOff,
  Gauge,
  GitBranch,
  Heading,
  LayoutGrid,
  ListFilter,
  Minus,
  MousePointerClick,
  PanelTop,
  Search,
  SeparatorHorizontal,
  SlidersHorizontal,
  Table2,
  TextCursorInput,
  ToggleLeft,
  Type,
} from 'lucide-react';
import { PALETTE_ITEMS } from '../data/templates';
import { ComponentType, FlowNodeCategory, FlowNodeKind, UIElement } from '../types/studio';
import { FLOW_NODE_TEMPLATES } from './FlowEditor';

interface LeftSidebarProps {
  elements: UIElement[];
  selectedIds: string[];
  activeTab: 'components' | 'nodes' | 'tree';
  onTabChange: (tab: 'components' | 'nodes' | 'tree') => void;
  onAddComponent: (type: ComponentType) => void;
  onAddFlowNode: (kind: FlowNodeKind) => void;
  onSelectElement: (id: string) => void;
  onToggleVisibility: (id: string) => void;
}

function getComponentIcon(type: ComponentType) {
  const cls = 'w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0';
  switch (type) {
    case 'container':
      return <Box className={cls} />;
    case 'grid':
      return <LayoutGrid className={cls} />;
    case 'accordion':
      return <ChevronDown className={cls} />;
    case 'tabs':
      return <PanelTop className={cls} />;
    case 'divider':
      return <Minus className={cls} />;
    case 'spacer':
      return <SeparatorHorizontal className={cls} />;
    case 'heading':
      return <Heading className={cls} />;
    case 'text':
      return <Type className={cls} />;
    case 'metric':
      return <BarChart3 className={cls} />;
    case 'progress':
      return <Gauge className={cls} />;
    case 'code':
      return <Code2 className={cls} />;
    case 'table':
      return <Table2 className={cls} />;
    case 'button':
      return <MousePointerClick className={cls} />;
    case 'input':
      return <TextCursorInput className={cls} />;
    case 'textarea':
      return <AlignLeft className={cls} />;
    case 'dropdown':
      return <ListFilter className={cls} />;
    case 'checkbox':
      return <CheckSquare className={cls} />;
    case 'toggle':
      return <ToggleLeft className={cls} />;
    case 'buttonGroup':
      return <Columns3 className={cls} />;
    case 'slider':
      return <SlidersHorizontal className={cls} />;
    case 'date':
      return <Calendar className={cls} />;
  }
}

function getCategoryLabel(cat: 'layout' | 'display' | 'input') {
  if (cat === 'layout') return 'Düzen';
  if (cat === 'display') return 'İçerik ve Veri';
  return 'Etkileşim';
}

function getNodeCategoryLabel(cat: FlowNodeCategory) {
  if (cat === 'event') return 'Olaylar';
  if (cat === 'control') return 'Kontrol';
  if (cat === 'action') return 'Eylemler';
  return 'Veri ve Hesap';
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  elements,
  selectedIds,
  activeTab,
  onTabChange,
  onAddComponent,
  onAddFlowNode,
  onSelectElement,
  onToggleVisibility,
}) => {
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filteredComponents = PALETTE_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  const filteredNodes = FLOW_NODE_TEMPLATES.filter((n) =>
    n.title.toLowerCase().includes(query.toLowerCase())
  );

  const renderTreeNodes = (list: UIElement[], depth = 0) => {
    return list.map((el) => {
      const hasChildren = el.children.length > 0;
      const isExpanded = expandedIds[el.id] ?? true;
      const isSelected = selectedIds.includes(el.id);

      return (
        <div key={el.id}>
          <div
            onClick={() => onSelectElement(el.id)}
            style={{ paddingLeft: `${10 + depth * 14}px` }}
            className={`group flex items-center justify-between pr-2 py-1.5 text-xs rounded-md cursor-pointer transition-colors ${
              isSelected
                ? 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedIds((prev) => ({ ...prev, [el.id]: !isExpanded }));
                  }}
                  className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </button>
              ) : (
                <span className="w-4 shrink-0" />
              )}
              {getComponentIcon(el.type)}
              <span className="truncate">{el.name}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleVisibility(el.id);
              }}
              title={el.visible ? 'Gizle' : 'Göster'}
              className={`p-1 rounded transition-opacity ${
                !el.visible
                  ? 'opacity-100 text-zinc-400'
                  : 'opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
              }`}
            >
              {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            </button>
          </div>
          {hasChildren && isExpanded && <div>{renderTreeNodes(el.children, depth + 1)}</div>}
        </div>
      );
    });
  };

  return (
    <aside className="w-60 shrink-0 border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] flex flex-col h-full overflow-hidden">
      {/* Sidebar Segmented Tabs */}
      <div className="p-2.5 border-b border-zinc-200 dark:border-zinc-800/90">
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-zinc-100 dark:bg-[#09090B]">
          <button
            type="button"
            onClick={() => onTabChange('components')}
            className={`py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'components'
                ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            Bileşenler
          </button>
          <button
            type="button"
            onClick={() => onTabChange('nodes')}
            className={`py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'nodes'
                ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            Düğümler
          </button>
          <button
            type="button"
            onClick={() => onTabChange('tree')}
            className={`py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'tree'
                ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            Ağaç
          </button>
        </div>

        {activeTab !== 'tree' && (
          <div className="relative mt-2">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={activeTab === 'components' ? 'Bileşen ara...' : 'Düğüm ara...'}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-md bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-500"
            />
          </div>
        )}
      </div>

      {/* Scrollable Palette Content */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {activeTab === 'components' &&
          (['layout', 'display', 'input'] as const).map((cat) => {
            const items = filteredComponents.filter((c) => c.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat}>
                <div className="px-1.5 mb-1.5 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                  {getCategoryLabel(cat)}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-forma-component', item.type);
                      }}
                      onClick={() => onAddComponent(item.type)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[#17171B] text-left transition-colors"
                    >
                      {getComponentIcon(item.type)}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                          {item.label}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

        {activeTab === 'nodes' &&
          (['event', 'control', 'action', 'data'] as const).map((cat) => {
            const items = filteredNodes.filter((n) => n.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat}>
                <div className="px-1.5 mb-1.5 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                  {getNodeCategoryLabel(cat)}
                </div>
                <div className="space-y-0.5">
                  {items.map((node) => (
                    <button
                      key={node.kind}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-forma-node', node.kind);
                      }}
                      onClick={() => onAddFlowNode(node.kind)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[#17171B] text-left transition-colors"
                    >
                      <GitBranch className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {node.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

        {activeTab === 'tree' && (
          <div className="space-y-0.5">
            {elements.length === 0 ? (
              <p className="text-xs text-zinc-400 dark:text-zinc-500 px-2 py-4 text-center">
                Henüz bileşen eklenmedi.
              </p>
            ) : (
              renderTreeNodes(elements)
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
