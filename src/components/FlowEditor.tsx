import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GitBranch,
  Grid,
  HelpCircle,
  Maximize2,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { FlowNode, FlowNodeCategory, FlowNodeKind, FlowWire, UIElement } from '../types/studio';
import { flattenElements, getNodePorts } from '../utils/flowEngine';

const NODE_WIDTH = 224;
const HEADER_HEIGHT = 32;
const BODY_TOP_PAD = 8;
const ROW_HEIGHT = 26;

export const FLOW_NODE_TEMPLATES: {
  kind: FlowNodeKind;
  category: FlowNodeCategory;
  title: string;
}[] = [
  { kind: 'onClick', category: 'event', title: 'Tıklandığında' },
  { kind: 'onChange', category: 'event', title: 'Değiştiğinde' },
  { kind: 'onInit', category: 'event', title: 'Başlangıçta' },
  { kind: 'branch', category: 'control', title: 'Koşul (Eğer)' },
  { kind: 'delay', category: 'control', title: 'Gecikme (ms)' },
  { kind: 'setText', category: 'action', title: 'Metin Güncelle' },
  { kind: 'setVisible', category: 'action', title: 'Görünürlük Ayarla' },
  { kind: 'playAnimation', category: 'action', title: 'Animasyon Oynat' },
  { kind: 'counter', category: 'action', title: 'Sayaç Artır/Azalt' },
  { kind: 'notify', category: 'action', title: 'Bildirim Göster' },
  { kind: 'getValue', category: 'data', title: 'Değer Oku' },
  { kind: 'concat', category: 'data', title: 'Metin Birleştir' },
  { kind: 'math', category: 'data', title: 'Hesapla' },
];

interface FlowEditorProps {
  nodes: FlowNode[];
  wires: FlowWire[];
  elements: UIElement[];
  selectedNodeId: string | null;
  activatedNodeIds: string[];
  onSelectNode: (id: string | null) => void;
  onAddNode: (kind: FlowNodeKind, x: number, y: number) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onDeleteNode: (id: string) => void;
  onAddWire: (wire: Omit<FlowWire, 'id'>) => void;
  onDeleteWire: (id: string) => void;
}

function getPortCoords(node: FlowNode, portId: string, direction: 'in' | 'out') {
  const ports = getNodePorts(node.kind);
  const list = direction === 'in' ? ports.inputs : ports.outputs;
  const idx = Math.max(0, list.findIndex((p) => p.id === portId));
  return {
    x: direction === 'in' ? node.x : node.x + NODE_WIDTH,
    y: node.y + HEADER_HEIGHT + BODY_TOP_PAD + idx * ROW_HEIGHT + ROW_HEIGHT / 2,
  };
}

function getCategoryAccent(category: FlowNodeCategory) {
  switch (category) {
    case 'event':
      return {
        dot: 'bg-[#E50914]',
        headerBg: 'bg-red-50/75 dark:bg-[#230B0D]',
        headerText: 'text-red-700 dark:text-red-300',
      };
    case 'control':
      return {
        dot: 'bg-amber-600',
        headerBg: 'bg-amber-50/80 dark:bg-amber-950/35',
        headerText: 'text-amber-700 dark:text-amber-300',
      };
    case 'action':
      return {
        dot: 'bg-emerald-600',
        headerBg: 'bg-emerald-50/80 dark:bg-emerald-950/35',
        headerText: 'text-emerald-700 dark:text-emerald-300',
      };
    case 'data':
      return {
        dot: 'bg-zinc-600 dark:bg-zinc-400',
        headerBg: 'bg-zinc-100/90 dark:bg-zinc-800/75',
        headerText: 'text-zinc-700 dark:text-zinc-200',
      };
  }
}

export const FlowEditor: React.FC<FlowEditorProps> = ({
  nodes,
  wires,
  elements,
  selectedNodeId,
  activatedNodeIds,
  onSelectNode,
  onAddNode,
  onMoveNode,
  onDeleteNode,
  onAddWire,
  onDeleteWire,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 24, y: 20 });
  const [zoom, setZoom] = useState(1);
  const [snap, setSnap] = useState(true);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const [draggingNode, setDraggingNode] = useState<{
    id: string;
    startMouseX: number;
    startMouseY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const [panning, setPanning] = useState<{
    startMouseX: number;
    startMouseY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const [connectingFrom, setConnectingFrom] = useState<{
    nodeId: string;
    portId: string;
    kind: 'exec' | 'data';
    mouseX: number;
    mouseY: number;
  } | null>(null);

  const flatElements = useMemo(() => flattenElements(elements), [elements]);

  const screenToWorld = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (draggingNode) {
        const dx = (e.clientX - draggingNode.startMouseX) / zoom;
        const dy = (e.clientY - draggingNode.startMouseY) / zoom;
        let nx = draggingNode.startX + dx;
        let ny = draggingNode.startY + dy;
        if (snap) {
          nx = Math.round(nx / 16) * 16;
          ny = Math.round(ny / 16) * 16;
        }
        onMoveNode(draggingNode.id, nx, ny);
      } else if (panning) {
        setPan({
          x: panning.startPanX + (e.clientX - panning.startMouseX),
          y: panning.startPanY + (e.clientY - panning.startMouseY),
        });
      } else if (connectingFrom) {
        const pt = screenToWorld(e.clientX, e.clientY);
        setConnectingFrom((prev) => (prev ? { ...prev, mouseX: pt.x, mouseY: pt.y } : null));
      }
    };

    const handleMouseUp = () => {
      setDraggingNode(null);
      setPanning(null);
      setConnectingFrom(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingNode, panning, connectingFrom, zoom, snap, pan]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedWireId) {
          onDeleteWire(selectedWireId);
          setSelectedWireId(null);
        } else if (selectedNodeId) {
          onDeleteNode(selectedNodeId);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedWireId, selectedNodeId, onDeleteWire, onDeleteNode]);

  const handleDropNode = (e: React.DragEvent) => {
    e.preventDefault();
    const kind = e.dataTransfer.getData('application/x-forma-node') as FlowNodeKind;
    if (!kind) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    const x = snap ? Math.round((pt.x - NODE_WIDTH / 2) / 16) * 16 : pt.x - NODE_WIDTH / 2;
    const y = snap ? Math.round((pt.y - 24) / 16) * 16 : pt.y - 24;
    onAddNode(kind, x, y);
  };

  const makeBezierPath = (x1: number, y1: number, x2: number, y2: number) => {
    const delta = Math.max(48, Math.abs(x2 - x1) * 0.5);
    return `M ${x1} ${y1} C ${x1 + delta} ${y1}, ${x2 - delta} ${y2}, ${x2} ${y2}`;
  };

  const getNodeSubtitle = (node: FlowNode) => {
    const targetEl = node.config.elementId
      ? flatElements.find((e) => e.id === node.config.elementId)
      : undefined;

    if (node.kind === 'counter') {
      const step = node.config.counterStep ?? 1;
      const stepStr = step >= 0 ? `+${step}` : `${step}`;
      return targetEl ? `${targetEl.name} (${stepStr})` : `Adım: ${stepStr}`;
    }
    if (node.kind === 'delay') {
      return `Bekleme: ${node.config.delayMs ?? 300} ms`;
    }
    if (node.kind === 'playAnimation') {
      return targetEl ? `Animasyon: ${targetEl.name}` : 'Animasyon oynat';
    }
    if (targetEl) {
      return targetEl.name;
    }
    if (node.kind === 'math') {
      const opSymbol =
        node.config.mathOp === 'add'
          ? '+'
          : node.config.mathOp === 'sub'
          ? '−'
          : node.config.mathOp === 'div'
          ? '÷'
          : '×';
      return `İşlem: ${opSymbol} ${node.config.operand ?? 1}`;
    }
    if (node.kind === 'concat') {
      return `"${node.config.prefix ?? ''}" + değer`;
    }
    if (node.kind === 'notify') {
      return node.config.message || 'Bildirim metni';
    }
    if (node.kind === 'branch') {
      return `Eğer ${node.config.operator ?? '='} "${node.config.compareValue ?? ''}"`;
    }
    return null;
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-zinc-100 dark:bg-[#09090B]">
      {/* Flow Sub-Toolbar */}
      <div className="h-10 shrink-0 px-4 border-b border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-[#E50914]" />
            Akış Alanı
          </span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
          <span className="tabular-nums">{nodes.length} düğüm</span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
          <span className="tabular-nums">{wires.length} bağlantı</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSnap((s) => !s)}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border transition-colors ${
              snap
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white font-medium'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>Izgara</span>
          </button>

          <div className="flex items-center border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden bg-zinc-100 dark:bg-[#09090B]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
              className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              title="Uzaklaştır"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
              %{Math.round(zoom * 100)}
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
              className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              title="Yakınlaştır"
            >
              <Plus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 24, y: 20 });
              }}
              className="p-1.5 border-l border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              title="Görünümü Sıfırla"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowHelp((h) => !h)}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Kısayollar ve Kullanım"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            {showHelp && (
              <div className="absolute right-0 top-9 z-40 w-64 p-3 rounded-lg bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 shadow-lg text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5">
                <p className="font-semibold text-zinc-900 dark:text-white">Akış Editörü İpuçları</p>
                <p>· Sol panelden düğüm sürükleyin veya tıklayarak ekleyin.</p>
                <p>· Çıkış portundan giriş portuna sürükleyerek kablo bağlayın.</p>
                <p>· Kablo veya düğüm seçip Delete tuşuyla silin.</p>
                <p>· Boş alanı sürükleyerek çalışma alanını kaydırın.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Node Graph Canvas */}
      <div
        ref={containerRef}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.flowBg === 'true') {
            onSelectNode(null);
            setSelectedWireId(null);
            setPanning({
              startMouseX: e.clientX,
              startMouseY: e.clientY,
              startPanX: pan.x,
              startPanY: pan.y,
            });
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDropNode}
        className="relative flex-1 overflow-hidden flow-grid cursor-grab active:cursor-grabbing select-none"
      >
        {nodes.length === 0 && (
          <div
            data-flow-bg="true"
            className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none"
          >
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Henüz akış düğümü yok
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-sm">
              Sol paneldeki Akış Düğümleri sekmesinden olay ve eylem düğümleri ekleyerek uygulamanıza etkileşim kazandırın.
            </p>
          </div>
        )}

        {/* World Transform Layer */}
        <div
          data-flow-bg="true"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute inset-0"
        >
          {/* SVG Wires Layer */}
          <svg className="overflow-visible absolute top-0 left-0 w-1 h-1 pointer-events-none">
            {wires.map((wire) => {
              const fromNode = nodes.find((n) => n.id === wire.fromNodeId);
              const toNode = nodes.find((n) => n.id === wire.toNodeId);
              if (!fromNode || !toNode) return null;

              const fromPorts = getNodePorts(fromNode.kind).outputs;
              const fromPort = fromPorts.find((p) => p.id === wire.fromPortId);
              const isExec = fromPort?.kind === 'exec';

              const p1 = getPortCoords(fromNode, wire.fromPortId, 'out');
              const p2 = getPortCoords(toNode, wire.toPortId, 'in');
              const d = makeBezierPath(p1.x, p1.y, p2.x, p2.y);

              const isWireSelected = selectedWireId === wire.id;
              const isActive =
                activatedNodeIds.includes(fromNode.id) && activatedNodeIds.includes(toNode.id);

              return (
                <g key={wire.id} className="pointer-events-auto cursor-pointer">
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={12}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedWireId(wire.id);
                      onSelectNode(null);
                    }}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={
                      isWireSelected
                        ? '#EF4444'
                        : isActive
                        ? '#E50914'
                        : isExec
                        ? '#E50914'
                        : '#71717A'
                    }
                    strokeWidth={isWireSelected || isActive ? 2.5 : 1.75}
                    strokeDasharray={isExec ? undefined : '4 3'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedWireId(wire.id);
                      onSelectNode(null);
                    }}
                  />
                </g>
              );
            })}

            {/* Active Dragging Wire */}
            {connectingFrom && (() => {
              const srcNode = nodes.find((n) => n.id === connectingFrom.nodeId);
              if (!srcNode) return null;
              const p1 = getPortCoords(srcNode, connectingFrom.portId, 'out');
              const d = makeBezierPath(p1.x, p1.y, connectingFrom.mouseX, connectingFrom.mouseY);
              return (
                <path
                  d={d}
                  fill="none"
                  stroke={connectingFrom.kind === 'exec' ? '#E50914' : '#A1A1AA'}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              );
            })()}
          </svg>

          {/* Nodes Layer */}
          {nodes.map((node) => {
            const { inputs, outputs } = getNodePorts(node.kind);
            const rowCount = Math.max(inputs.length, outputs.length, 1);
            const accent = getCategoryAccent(node.category);
            const isSelected = selectedNodeId === node.id;
            const isActivated = activatedNodeIds.includes(node.id);
            const subtitle = getNodeSubtitle(node);

            return (
              <div
                key={node.id}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${NODE_WIDTH}px`,
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onSelectNode(node.id);
                  setSelectedWireId(null);
                  setDraggingNode({
                    id: node.id,
                    startMouseX: e.clientX,
                    startMouseY: e.clientY,
                    startX: node.x,
                    startY: node.y,
                  });
                }}
                className={`absolute rounded-lg bg-white dark:bg-[#141418] border transition-shadow ${
                  isSelected
                    ? 'border-[#E50914] ring-2 ring-[#E50914]/25 shadow-md z-20'
                    : isActivated
                    ? 'border-[#E50914] ring-2 ring-[#E50914]/35 shadow-md z-10'
                    : 'border-zinc-200 dark:border-zinc-800 shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                {/* Node Header */}
                <div
                  style={{ height: `${HEADER_HEIGHT}px` }}
                  className={`px-2.5 rounded-t-[7px] border-b border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2 cursor-move ${accent.headerBg}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`} />
                    <span className={`text-[11px] font-semibold truncate ${accent.headerText}`}>
                      {node.title}
                    </span>
                  </div>
                  {isSelected && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNode(node.id);
                      }}
                      title="Düğümü Sil"
                      className="p-0.5 text-zinc-500 hover:text-red-500 rounded"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Ports Grid */}
                <div style={{ paddingTop: `${BODY_TOP_PAD}px`, paddingBottom: '8px' }}>
                  {Array.from({ length: rowCount }).map((_, idx) => {
                    const inPort = inputs[idx];
                    const outPort = outputs[idx];
                    const canAcceptDrop =
                      Boolean(connectingFrom) &&
                      Boolean(inPort) &&
                      connectingFrom!.nodeId !== node.id &&
                      connectingFrom!.kind === inPort!.kind;

                    return (
                      <div
                        key={idx}
                        style={{ height: `${ROW_HEIGHT}px` }}
                        className="relative flex items-center justify-between px-3 text-[11px]"
                      >
                        {/* Input Port (Full Row Drop Target) */}
                        {inPort ? (
                          <div
                            onMouseDown={(e) => {
                              if (connectingFrom) e.stopPropagation();
                            }}
                            onMouseUp={(e) => {
                              if (connectingFrom) {
                                e.stopPropagation();
                                if (canAcceptDrop) {
                                  onAddWire({
                                    fromNodeId: connectingFrom.nodeId,
                                    fromPortId: connectingFrom.portId,
                                    toNodeId: node.id,
                                    toPortId: inPort.id,
                                  });
                                }
                                setConnectingFrom(null);
                              }
                            }}
                            className={`flex items-center gap-1.5 py-1 pr-2 rounded transition-colors ${
                              canAcceptDrop
                                ? 'bg-[#E50914]/15 ring-1 ring-[#E50914]/50 cursor-pointer'
                                : ''
                            }`}
                          >
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              title={`${inPort.label} (${inPort.kind === 'exec' ? 'Akış' : 'Veri'})`}
                              className={`-ml-[18px] w-3 h-3 border-2 border-white dark:border-[#141418] transition-transform hover:scale-125 ${
                                inPort.kind === 'exec'
                                  ? 'rounded-[3px] bg-[#E50914]'
                                  : 'rounded-full bg-zinc-400'
                              }`}
                            />
                            <span className="text-zinc-600 dark:text-zinc-300 truncate max-w-[85px]">
                              {inPort.label}
                            </span>
                          </div>
                        ) : (
                          <span />
                        )}

                        {/* Output Port */}
                        {outPort ? (
                          <div className="flex items-center gap-1.5 ml-auto">
                            <span className="text-zinc-600 dark:text-zinc-300 truncate max-w-[85px]">
                              {outPort.label}
                            </span>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                const pt = screenToWorld(e.clientX, e.clientY);
                                setConnectingFrom({
                                  nodeId: node.id,
                                  portId: outPort.id,
                                  kind: outPort.kind,
                                  mouseX: pt.x,
                                  mouseY: pt.y,
                                });
                              }}
                              title="Bağlantı çek"
                              className={`-mr-[18px] w-3 h-3 border-2 border-white dark:border-[#141418] transition-transform hover:scale-125 cursor-crosshair ${
                                outPort.kind === 'exec'
                                  ? 'rounded-[3px] bg-[#E50914]'
                                  : 'rounded-full bg-zinc-400'
                              }`}
                            />
                          </div>
                        ) : (
                          <span />
                        )}
                      </div>
                    );
                  })}

                  {/* Minimalist Config Subtitle */}
                  {subtitle && (
                    <div className="mt-1 mx-2.5 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80 text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                      {subtitle}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
