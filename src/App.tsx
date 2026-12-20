import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { BackendDesigner } from './components/BackendDesigner';
import { ExportModal } from './components/ExportModal';
import { FLOW_NODE_TEMPLATES, FlowEditor } from './components/FlowEditor';
import { LeftSidebar } from './components/LeftSidebar';
import { RightInspector } from './components/RightInspector';
import { TopBar } from './components/TopBar';
import { VisualCanvas } from './components/VisualCanvas';
import { WelcomeScreen } from './components/WelcomeScreen';
import { createDefaultBackend, createDefaultElement, STARTER_TEMPLATES } from './data/templates';
import { TargetLanguageId } from './types/compiler';
import {
  AdvancedStyleConfig,
  AnimationConfig,
  AppTheme,
  BackendBlueprint,
  CanvasBreakpoint,
  CanvasToolMode,
  ComponentType,
  FlowNode,
  FlowNodeKind,
  FlowWire,
  LayoutProps,
  StudioProject,
  StudioViewMode,
  UIElement,
} from './types/studio';
import {
  cloneElementWithNewIds,
  deleteElementFromTree,
  executeFlowGraph,
  findElementById,
  insertElementIntoTree,
  isContainerType,
  moveElementInTree,
  updateElementTree,
  wrapElementsInContainer,
} from './utils/flowEngine';

function cloneProject(proj: StudioProject): StudioProject {
  return JSON.parse(JSON.stringify(proj));
}

export default function App() {
  const [project, setProject] = useState<StudioProject>(() => cloneProject(STARTER_TEMPLATES[0]));
  const [past, setPast] = useState<StudioProject[]>([]);
  const [future, setFuture] = useState<StudioProject[]>([]);

  const [viewMode, setViewMode] = useState<StudioViewMode>('split');
  const [studioDark, setStudioDark] = useState(true);
  const [targetLanguage, setTargetLanguage] = useState<TargetLanguageId>('typescript');
  const [leftTab, setLeftTab] = useState<'components' | 'nodes' | 'tree'>('components');
  const [selectedIds, setSelectedIds] = useState<string[]>(['btg_plan']);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [canvasZoom, setCanvasZoom] = useState(100);
  const [toolMode, setToolMode] = useState<CanvasToolMode>('select');
  const [breakpoint, setBreakpoint] = useState<CanvasBreakpoint>('desktop');
  const [globalAnimKey, setGlobalAnimKey] = useState(0);
  const [elementAnimKeys, setElementAnimKeys] = useState<Record<string, number>>({});
  const [copiedStyle, setCopiedStyle] = useState<{
    layout: Partial<LayoutProps>;
    animation?: AnimationConfig;
    style?: AdvancedStyleConfig;
  } | null>(null);

  const [splitRatio, setSplitRatio] = useState(54);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showExport, setShowExport] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [activatedNodeIds, setActivatedNodeIds] = useState<string[]>([]);

  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', studioDark);
  }, [studioDark]);

  // Tool keyboard shortcuts (V, M, T, R, B)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'v') setToolMode('select');
      if (k === 'm') setToolMode('multi');
      if (k === 't') setToolMode('text');
      if (k === 'r') setToolMode('ruler');
      if (k === 'b') setToolMode('brush');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Resizable split divider
  useEffect(() => {
    if (!isDraggingSplit) return;
    const onMove = (e: MouseEvent) => {
      const rect = workspaceRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pct = ((e.clientY - rect.top) / rect.height) * 100;
      setSplitRatio(Math.min(78, Math.max(24, pct)));
    };
    const onUp = () => setIsDraggingSplit(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDraggingSplit]);

  const pushToast = useCallback((msg: string) => {
    setNotifications((cur) => [...cur, msg]);
    setTimeout(() => {
      setNotifications((cur) => cur.slice(1));
    }, 3200);
  }, []);

  const commitProject = useCallback(
    (updater: (prev: StudioProject) => StudioProject, recordHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setPast((p) => [...p.slice(-29), prev]);
          setFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [project, ...f]);
    setProject(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, project]);
    setProject(next);
  };

  const handleSelectTemplate = (templateId: string) => {
    const found = STARTER_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    setPast([]);
    setFuture([]);
    setProject(cloneProject(found));
    setSelectedIds(found.elements[0] ? [found.elements[0].id] : []);
    setSelectedNodeId(null);
    setNotifications([]);
  };

  const handleSelectElement = (id: string | null, additive = false) => {
    if (!id) {
      setSelectedIds([]);
      return;
    }
    setSelectedNodeId(null);
    if (additive) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  };

  const handleAddComponent = (type: ComponentType, targetContainerId?: string | null) => {
    const suffix = Math.random().toString(36).slice(2, 6);
    const newEl = createDefaultElement(type, suffix);

    let insertInto = targetContainerId;
    if (insertInto === undefined && selectedIds[0]) {
      const sel = findElementById(project.elements, selectedIds[0]);
      if (sel && isContainerType(sel.type)) {
        insertInto = sel.id;
      }
    }

    commitProject((prev) => ({
      ...prev,
      elements: insertElementIntoTree(prev.elements, newEl, insertInto),
    }));
    setSelectedIds([newEl.id]);
    setSelectedNodeId(null);
  };

  const handleUpdateElement = (id: string, updater: (el: UIElement) => UIElement) => {
    commitProject(
      (prev) => ({
        ...prev,
        elements: updateElementTree(prev.elements, id, updater),
      }),
      false
    );
  };

  const handleMoveElement = (id: string, dir: 'up' | 'down') => {
    commitProject((prev) => ({
      ...prev,
      elements: moveElementInTree(prev.elements, id, dir),
    }));
  };

  const handleDuplicateElement = (id: string) => {
    const target = findElementById(project.elements, id);
    if (!target) return;
    const copy = cloneElementWithNewIds(target);
    commitProject((prev) => ({
      ...prev,
      elements: [...prev.elements, copy],
    }));
    setSelectedIds([copy.id]);
  };

  const handleDeleteElement = (id: string) => {
    commitProject((prev) => ({
      ...prev,
      elements: deleteElementFromTree(prev.elements, id),
    }));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  // Batch Multi-Select Operations
  const handleBatchGroup = () => {
    if (selectedIds.length < 2) return;
    commitProject((prev) => {
      const { nextElements, newContainerId } = wrapElementsInContainer(prev.elements, selectedIds);
      setSelectedIds([newContainerId]);
      return { ...prev, elements: nextElements };
    });
    pushToast('Seçili bileşenler kapsayıcı içinde gruplandı.');
  };

  const handleBatchDuplicate = () => {
    if (selectedIds.length === 0) return;
    commitProject((prev) => {
      const copies: UIElement[] = [];
      for (const id of selectedIds) {
        const found = findElementById(prev.elements, id);
        if (found) copies.push(cloneElementWithNewIds(found));
      }
      setSelectedIds(copies.map((c) => c.id));
      return { ...prev, elements: [...prev.elements, ...copies] };
    });
  };

  const handleBatchToggleVisibility = () => {
    commitProject((prev) => {
      let next = prev.elements;
      for (const id of selectedIds) {
        next = updateElementTree(next, id, (el) => ({ ...el, visible: !el.visible }));
      }
      return { ...prev, elements: next };
    });
  };

  const handleBatchDelete = () => {
    commitProject((prev) => {
      let next = prev.elements;
      for (const id of selectedIds) {
        next = deleteElementFromTree(next, id);
      }
      return { ...prev, elements: next };
    });
    setSelectedIds([]);
  };

  const handleBrushApply = (id: string) => {
    const target = findElementById(project.elements, id);
    if (!target) return;

    if (!copiedStyle) {
      setCopiedStyle({
        layout: {
          surface: target.layout.surface,
          padding: target.layout.padding,
          gap: target.layout.gap,
        },
        animation: target.animation ? { ...target.animation } : undefined,
        style: target.style ? { ...target.style } : undefined,
      });
      pushToast(`"${target.name}" stili kopyalandı. Uygulamak için başka bir bileşene tıklayın.`);
    } else {
      commitProject((prev) => ({
        ...prev,
        elements: updateElementTree(prev.elements, id, (el) => ({
          ...el,
          layout: { ...el.layout, ...copiedStyle.layout },
          animation: copiedStyle.animation ? { ...copiedStyle.animation } : el.animation,
          style: copiedStyle.style ? { ...copiedStyle.style } : el.style,
        })),
      }));
      setCopiedStyle(null);
      setToolMode('select');
      pushToast(`Stil "${target.name}" bileşenine uygulandı.`);
    }
  };

  const handleClearCanvas = () => {
    commitProject((prev) => ({ ...prev, elements: [] }));
    setSelectedIds([]);
  };

  const handleAddFlowNode = (kind: FlowNodeKind, x?: number, y?: number, presetElementId?: string) => {
    const tpl = FLOW_NODE_TEMPLATES.find((t) => t.kind === kind);
    if (!tpl) return;
    const id = `node_${Math.random().toString(36).slice(2, 7)}`;
    const newNode: FlowNode = {
      id,
      kind,
      category: tpl.category,
      title: tpl.title,
      x: x ?? 80 + (project.nodes.length % 4) * 40,
      y: y ?? 60 + (project.nodes.length % 4) * 36,
      config: presetElementId ? { elementId: presetElementId } : {},
    };
    commitProject((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
    }));
    setSelectedNodeId(id);
    setSelectedIds([]);
    if (viewMode === 'canvas') {
      setViewMode('split');
    }
  };

  const handleMoveFlowNode = (id: string, x: number, y: number) => {
    setProject((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)),
    }));
  };

  const handleUpdateFlowNode = (id: string, updater: (node: FlowNode) => FlowNode) => {
    commitProject(
      (prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === id ? updater(n) : n)),
      }),
      false
    );
  };

  const handleDeleteFlowNode = (id: string) => {
    commitProject((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== id),
      wires: prev.wires.filter((w) => w.fromNodeId !== id && w.toNodeId !== id),
    }));
    if (selectedNodeId === id) {
      setSelectedNodeId(null);
    }
  };

  const handleAddWire = (wire: Omit<FlowWire, 'id'>) => {
    const duplicate = project.wires.some(
      (w) =>
        w.fromNodeId === wire.fromNodeId &&
        w.fromPortId === wire.fromPortId &&
        w.toNodeId === wire.toNodeId &&
        w.toPortId === wire.toPortId
    );
    if (duplicate) return;

    const newWire: FlowWire = {
      ...wire,
      id: `w_${Math.random().toString(36).slice(2, 7)}`,
    };
    commitProject((prev) => ({
      ...prev,
      wires: [
        ...prev.wires.filter((w) => !(w.toNodeId === wire.toNodeId && w.toPortId === wire.toPortId)),
        newWire,
      ],
    }));
  };

  const handleDeleteWire = (id: string) => {
    commitProject((prev) => ({
      ...prev,
      wires: prev.wires.filter((w) => w.id !== id),
    }));
  };

  const handlePlaySingleAnimation = useCallback((elId: string) => {
    setElementAnimKeys((prev) => ({ ...prev, [elId]: (prev[elId] ?? 0) + 1 }));
  }, []);

  const handlePlayAllAnimations = useCallback(() => {
    setGlobalAnimKey((k) => k + 1);
  }, []);

  const handleTriggerEvent = useCallback(
    (kind: 'onInit' | 'onClick' | 'onChange', elementId?: string, value?: string) => {
      setProject((prev) => {
        const res = executeFlowGraph({
          elements: prev.elements,
          nodes: prev.nodes,
          wires: prev.wires,
          triggerKind: kind,
          sourceElementId: elementId,
          eventValue: value,
        });

        if (res.notifications.length > 0) {
          setNotifications((cur) => [...cur, ...res.notifications]);
          setTimeout(() => {
            setNotifications((cur) => cur.slice(res.notifications.length));
          }, 3500);
        }

        if (res.triggeredAnimationElementIds.length > 0) {
          setElementAnimKeys((cur) => {
            const next = { ...cur };
            for (const eid of res.triggeredAnimationElementIds) {
              next[eid] = (next[eid] ?? 0) + 1;
            }
            return next;
          });
        }

        if (res.activatedNodeIds.length > 0) {
          setActivatedNodeIds(res.activatedNodeIds);
          setTimeout(() => setActivatedNodeIds([]), 750);
        }

        return { ...prev, elements: res.updatedElements };
      });
    },
    []
  );

  const handleViewModeChange = (mode: StudioViewMode) => {
    setViewMode(mode);
    if (mode === 'flow') {
      setLeftTab('nodes');
    } else if (mode === 'canvas') {
      setLeftTab('components');
    }
    if (mode === 'preview') {
      setGlobalAnimKey((k) => k + 1);
      handleTriggerEvent('onInit');
    }
  };

  const handleUpdateTheme = (theme: AppTheme) => {
    commitProject((prev) => ({ ...prev, theme }));
  };

  const handleUpdateBackend = useCallback(
    (updater: (prev: BackendBlueprint) => BackendBlueprint) => {
      commitProject((prev) => ({
        ...prev,
        backend: updater(prev.backend ?? createDefaultBackend('blank')),
      }));
    },
    [commitProject]
  );

  const selectedElement = useMemo(
    () => (selectedIds[0] ? findElementById(project.elements, selectedIds[0]) : null),
    [project.elements, selectedIds]
  );

  const selectedNode = useMemo(
    () => (selectedNodeId ? project.nodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [project.nodes, selectedNodeId]
  );

  const isPreview = viewMode === 'preview';
  const hideSidebars = isPreview || viewMode === 'backend';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-zinc-100 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      <TopBar
        project={project}
        templates={STARTER_TEMPLATES}
        viewMode={viewMode}
        studioDark={studioDark}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        targetLanguage={targetLanguage}
        onTargetLanguageChange={setTargetLanguage}
        onSelectTemplate={handleSelectTemplate}
        onViewModeChange={handleViewModeChange}
        onToggleStudioDark={() => setStudioDark((d) => !d)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenExport={() => setShowExport(true)}
        onOpenWelcome={() => setShowWelcome(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {!hideSidebars && (
          <LeftSidebar
            elements={project.elements}
            selectedIds={selectedIds}
            activeTab={leftTab}
            onTabChange={setLeftTab}
            onAddComponent={(type) => handleAddComponent(type)}
            onAddFlowNode={(kind) => handleAddFlowNode(kind)}
            onSelectElement={(id) => handleSelectElement(id, false)}
            onToggleVisibility={(id) =>
              handleUpdateElement(id, (el) => ({ ...el, visible: !el.visible }))
            }
          />
        )}

        {/* Center Workspace */}
        <main ref={workspaceRef} className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {(viewMode === 'canvas' || viewMode === 'preview' || viewMode === 'split') && (
            <div
              style={{
                height: viewMode === 'split' ? `${splitRatio}%` : '100%',
              }}
              className="min-h-0 w-full overflow-hidden"
            >
              <VisualCanvas
                appTitle={project.appTitle}
                elements={project.elements}
                theme={project.theme}
                selectedIds={selectedIds}
                isPreview={isPreview}
                zoom={canvasZoom}
                toolMode={toolMode}
                breakpoint={breakpoint}
                globalAnimKey={globalAnimKey}
                elementAnimKeys={elementAnimKeys}
                hasCopiedStyle={Boolean(copiedStyle)}
                notifications={notifications}
                onToolModeChange={(m) => {
                  setToolMode(m);
                  if (m !== 'brush') setCopiedStyle(null);
                }}
                onBreakpointChange={setBreakpoint}
                onPlayAllAnimations={handlePlayAllAnimations}
                onPlaySingleAnimation={handlePlaySingleAnimation}
                onBrushApply={handleBrushApply}
                onZoomChange={setCanvasZoom}
                onSelect={handleSelectElement}
                onClearCanvas={handleClearCanvas}
                onMoveElement={handleMoveElement}
                onDuplicateElement={handleDuplicateElement}
                onDeleteElement={handleDeleteElement}
                onBatchGroup={handleBatchGroup}
                onBatchDuplicate={handleBatchDuplicate}
                onBatchToggleVisibility={handleBatchToggleVisibility}
                onBatchDelete={handleBatchDelete}
                onClearSelection={() => setSelectedIds([])}
                onDropNewComponent={(type, targetId) => handleAddComponent(type, targetId)}
                onElementUpdate={handleUpdateElement}
                onTriggerEvent={(kind, elId, val) => handleTriggerEvent(kind, elId, val)}
                onDismissNotification={(idx) =>
                  setNotifications((cur) => cur.filter((_, i) => i !== idx))
                }
              />
            </div>
          )}

          {viewMode === 'split' && (
            <div
              onMouseDown={() => setIsDraggingSplit(true)}
              title="Bölme boyutunu ayarla"
              className="h-1.5 shrink-0 bg-zinc-200 dark:bg-zinc-800 hover:bg-[#E50914] dark:hover:bg-[#E50914] cursor-row-resize transition-colors"
            />
          )}

          {(viewMode === 'flow' || viewMode === 'split') && (
            <div
              style={{
                height: viewMode === 'split' ? `${100 - splitRatio}%` : '100%',
              }}
              className="min-h-0 w-full overflow-hidden"
            >
              <FlowEditor
                nodes={project.nodes}
                wires={project.wires}
                elements={project.elements}
                selectedNodeId={selectedNodeId}
                activatedNodeIds={activatedNodeIds}
                onSelectNode={(id) => {
                  setSelectedNodeId(id);
                  if (id) setSelectedIds([]);
                }}
                onAddNode={(kind, x, y) => handleAddFlowNode(kind, x, y)}
                onMoveNode={handleMoveFlowNode}
                onDeleteNode={handleDeleteFlowNode}
                onAddWire={handleAddWire}
                onDeleteWire={handleDeleteWire}
              />
            </div>
          )}
          {viewMode === 'backend' && (
            <BackendDesigner
              appTitle={project.appTitle}
              backend={project.backend ?? createDefaultBackend('blank')}
              onChange={handleUpdateBackend}
              onOpenExport={() => setShowExport(true)}
            />
          )}
        </main>

        {!hideSidebars && (
          <RightInspector
            appTitle={project.appTitle}
            elements={project.elements}
            selectedElement={selectedElement}
            selectedNode={selectedNode}
            theme={project.theme}
            onUpdateAppTitle={(title) =>
              commitProject((prev) => ({ ...prev, appTitle: title }), false)
            }
            onUpdateElement={handleUpdateElement}
            onDeleteElement={handleDeleteElement}
            onUpdateNode={handleUpdateFlowNode}
            onDeleteNode={handleDeleteFlowNode}
            onQuickCreateEventNode={(elId, kind) =>
              handleAddFlowNode(kind, undefined, undefined, elId)
            }
            onPlaySingleAnimation={handlePlaySingleAnimation}
            onPlayAllAnimations={handlePlayAllAnimations}
            onUpdateTheme={handleUpdateTheme}
          />
        )}
      </div>

      {showExport && (
        <ExportModal
          project={project}
          initialLanguage={targetLanguage}
          onLanguageChange={setTargetLanguage}
          onClose={() => setShowExport(false)}
        />
      )}

      <AnimatePresence>
        {showWelcome && (
          <WelcomeScreen
            templates={STARTER_TEMPLATES}
            onStartTemplate={(templateId) => {
              handleSelectTemplate(templateId);
              setShowWelcome(false);
            }}
            onStartBlank={() => {
              handleSelectTemplate('tpl_blank');
              setShowWelcome(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
