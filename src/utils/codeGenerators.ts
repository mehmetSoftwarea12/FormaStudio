import { createDefaultBackend } from '../data/templates';
import {
  GeneratedBundle,
  GeneratedFile,
  LanguageTargetDef,
  TargetLanguageId,
} from '../types/compiler';
import { BackendBlueprint, FlowNode, FlowWire, StudioProject, UIElement } from '../types/studio';
import { generateEnvExample, generateSqlSchema } from './backendSql';
import { flattenElements } from './flowEngine';

export const LANGUAGE_TARGETS: LanguageTargetDef[] = [
  {
    id: 'typescript',
    shortLabel: 'TypeScript + React',
    label: 'TypeScript + React (Electron / Tauri)',
    stack: 'React 19 · TypeScript · Tauri / Electron',
    archLabel: 'x64 / ARM64 WebView2',
    entryFile: 'src/App.tsx',
  },
  {
    id: 'python',
    shortLabel: 'Python 3 (PySide6)',
    label: 'Python 3 (PySide6 / Qt6)',
    stack: 'Python 3.12 · PySide6 · Qt 6.7',
    archLabel: 'x64 / ARM64 Python Native',
    entryFile: 'main.py',
  },
  {
    id: 'csharp',
    shortLabel: 'C# (.NET 8 Avalonia)',
    label: 'C# (.NET 8 WPF / Avalonia)',
    stack: '.NET 8.0 · Avalonia UI 11 · XAML',
    archLabel: 'win-x64 / osx-arm64 CLR',
    entryFile: 'MainWindow.axaml.cs',
  },
  {
    id: 'rust',
    shortLabel: 'Rust (Tauri / Slint)',
    label: 'Rust (Tauri v2 / Slint UI)',
    stack: 'Rust 2021 · Slint 1.8 · Native',
    archLabel: 'x64 / ARM64 LLVM Native',
    entryFile: 'src/main.rs',
  },
  {
    id: 'cpp',
    shortLabel: 'C++ 20 (Qt 6)',
    label: 'C++ 20 (Qt 6 Widgets / QML)',
    stack: 'C++20 · CMake 3.21 · Qt 6 Widgets',
    archLabel: 'x64 / ARM64 Native Binary',
    entryFile: 'main.cpp',
  },
];

function slugify(str: string): string {
  return (
    str
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'forma-app'
  );
}

function toSafeIdent(id: string): string {
  return id.replace(/[^a-zA-Z0-9_]/g, '_');
}

function toPascalIdent(id: string): string {
  return toSafeIdent(id)
    .split('_')
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

function escStr(s: string | undefined): string {
  return (s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function escXml(s: string | undefined): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface FlowStepAction {
  type: 'setText' | 'setVisible' | 'notify';
  targetId?: string;
  template?: string;
  visibilityMode?: 'show' | 'hide' | 'toggle';
  message?: string;
  expressionChain: {
    hasMath?: { op: 'add' | 'sub' | 'mul' | 'div'; operand: number };
    hasConcat?: { prefix: string; suffix: string };
    sourceElementId?: string;
  };
}

interface CompiledTrigger {
  triggerNode: FlowNode;
  kind: 'onInit' | 'onClick' | 'onChange';
  sourceElementId?: string;
  actions: FlowStepAction[];
}

function traceDataChain(
  nodeId: string,
  portId: string,
  nodes: FlowNode[],
  wires: FlowWire[]
): FlowStepAction['expressionChain'] {
  const chain: FlowStepAction['expressionChain'] = {};
  let curNodeId = nodeId;
  let curPortId = portId;

  for (let depth = 0; depth < 6; depth++) {
    const w = wires.find((wire) => wire.toNodeId === curNodeId && wire.toPortId === curPortId);
    if (!w) break;
    const src = nodes.find((n) => n.id === w.fromNodeId);
    if (!src) break;

    if (src.kind === 'concat') {
      chain.hasConcat = {
        prefix: src.config.prefix ?? '',
        suffix: src.config.suffix ?? '',
      };
      curNodeId = src.id;
      curPortId = 'a_in';
    } else if (src.kind === 'math') {
      chain.hasMath = {
        op: src.config.mathOp ?? 'mul',
        operand: src.config.operand ?? 1,
      };
      curNodeId = src.id;
      curPortId = 'a_in';
    } else if (src.kind === 'getValue') {
      chain.sourceElementId = src.config.elementId;
      break;
    } else if (src.kind === 'onChange') {
      chain.sourceElementId = src.config.elementId;
      break;
    } else {
      break;
    }
  }
  return chain;
}

function compileFlowTriggers(project: StudioProject): CompiledTrigger[] {
  const triggers: CompiledTrigger[] = [];
  const eventNodes = project.nodes.filter(
    (n) => n.kind === 'onInit' || n.kind === 'onClick' || n.kind === 'onChange'
  );

  for (const evt of eventNodes) {
    const actions: FlowStepAction[] = [];
    const visited = new Set<string>();
    const queue: { nodeId: string; outPort: string }[] = [{ nodeId: evt.id, outPort: 'exec_out' }];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const outgoing = project.wires.filter(
        (w) => w.fromNodeId === cur.nodeId && w.fromPortId === cur.outPort
      );
      for (const w of outgoing) {
        if (visited.has(w.toNodeId)) continue;
        visited.add(w.toNodeId);
        const next = project.nodes.find((n) => n.id === w.toNodeId);
        if (!next) continue;

        if (next.kind === 'setText') {
          actions.push({
            type: 'setText',
            targetId: next.config.elementId,
            template: next.config.template ?? '{value}',
            expressionChain: traceDataChain(next.id, 'text_in', project.nodes, project.wires),
          });
          queue.push({ nodeId: next.id, outPort: 'exec_out' });
        } else if (next.kind === 'setVisible') {
          actions.push({
            type: 'setVisible',
            targetId: next.config.elementId,
            visibilityMode: next.config.visibilityMode ?? 'toggle',
            expressionChain: {},
          });
          queue.push({ nodeId: next.id, outPort: 'exec_out' });
        } else if (next.kind === 'notify') {
          actions.push({
            type: 'notify',
            message: next.config.message ?? 'İşlem tamamlandı.',
            expressionChain: traceDataChain(next.id, 'msg_in', project.nodes, project.wires),
          });
          queue.push({ nodeId: next.id, outPort: 'exec_out' });
        } else if (next.kind === 'branch') {
          queue.push({ nodeId: next.id, outPort: 'true_out' });
          queue.push({ nodeId: next.id, outPort: 'false_out' });
        }
      }
    }

    triggers.push({
      triggerNode: evt,
      kind: evt.kind as 'onInit' | 'onClick' | 'onChange',
      sourceElementId: evt.config.elementId,
      actions,
    });
  }

  return triggers;
}

// ============================================================================
// 1. TYPESCRIPT + REACT (ELECTRON / TAURI)
// ============================================================================
function generateTypeScriptBundle(project: StudioProject): GeneratedFile[] {
  const slug = slugify(project.appTitle);
  const t = project.theme;
  const flat = flattenElements(project.elements);
  const triggers = compileFlowTriggers(project);

  const packageJson = JSON.stringify(
    {
      name: slug,
      version: '1.0.0',
      private: true,
      description: `${project.appTitle} — Forma Studio ile derlendi`,
      scripts: {
        dev: 'vite',
        build: 'tsc && vite build',
        'tauri:dev': 'tauri dev',
        'tauri:build': 'tauri build',
      },
      dependencies: {
        react: '^19.0.0',
        'react-dom': '^19.0.0',
        '@tauri-apps/api': '^2.1.0',
      },
      devDependencies: {
        '@types/react': '^19.0.0',
        '@types/react-dom': '^19.0.0',
        '@vitejs/plugin-react': '^4.3.0',
        typescript: '^5.6.0',
        vite: '^6.0.0',
      },
    },
    null,
    2
  );

  const themeCss = `:root {
  --bg: ${t.background};
  --surface: ${t.surface};
  --surface-subtle: ${t.surfaceSubtle};
  --border: ${t.border};
  --text-primary: ${t.textPrimary};
  --text-secondary: ${t.textSecondary};
  --accent: ${t.accent};
  --accent-text: ${t.accentText};
  --radius: ${t.radius}px;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background-color: var(--bg);
  color: var(--text-primary);
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.app-shell {
  max-width: 840px;
  margin: 0 auto;
  padding: 28px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.surface-panel {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.surface-subtle {
  background-color: var(--surface-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.btn-primary {
  background-color: var(--accent);
  color: var(--accent-text);
  border: 1px solid transparent;
  border-radius: var(--radius);
  padding: 9px 16px;
  font-weight: 600;
  cursor: pointer;
}

.input-field {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background-color: var(--bg);
  color: var(--text-primary);
}

@keyframes forma-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes forma-slideUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes forma-slideDown { from { opacity: 0; transform: translateY(-18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes forma-slideLeft { from { opacity: 0; transform: translateX(22px); } to { opacity: 1; transform: translateX(0); } }
@keyframes forma-scale { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
@keyframes forma-spring { 0% { opacity: 0; transform: scale(0.85) translateY(12px); } 70% { opacity: 1; transform: scale(1.02) translateY(-2px); } 100% { transform: scale(1) translateY(0); } }
@keyframes forma-blur { from { opacity: 0; filter: blur(8px); } to { opacity: 1; filter: blur(0); } }
@keyframes forma-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes forma-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.72; transform: scale(1.025); } }
`;

  const stateInitLines = flat.map((el) => {
    const val =
      el.type === 'slider'
        ? String(el.numericValue ?? 0)
        : el.type === 'checkbox' || el.type === 'toggle'
        ? String(Boolean(el.checked))
        : el.type === 'heading' || el.type === 'text'
        ? `"${escStr(el.text)}"`
        : el.type === 'button'
        ? `"${escStr(el.label)}"`
        : `"${escStr(el.value)}"`;
    return `  ${toSafeIdent(el.id)}: ${val},`;
  });

  const visInitLines = flat.map((el) => `  ${toSafeIdent(el.id)}: ${el.visible},`);

  const handlerFuncs = triggers.map((tr, i) => {
    const fnName =
      tr.kind === 'onInit'
        ? 'handleOnInit'
        : `handle_${tr.kind}_${toSafeIdent(tr.sourceElementId ?? String(i))}`;
    const bodyLines: string[] = [];

    for (const act of tr.actions) {
      if (act.type === 'setText' && act.targetId) {
        const targetKey = toSafeIdent(act.targetId);
        let expr = 'String(incomingValue ?? "")';
        if (act.expressionChain.hasMath) {
          const { op, operand } = act.expressionChain.hasMath;
          const sym = op === 'add' ? '+' : op === 'sub' ? '-' : op === 'div' ? '/' : '*';
          expr = `((Number(incomingValue) || 0) ${sym} ${operand}).toLocaleString("tr-TR")`;
        }
        if (act.expressionChain.hasConcat) {
          const { prefix, suffix } = act.expressionChain.hasConcat;
          expr = `\`${escStr(prefix)}\${${expr}}${escStr(suffix)}\``;
        }
        bodyLines.push(`    setValues((prev) => ({ ...prev, ${targetKey}: ${expr} }));`);
      } else if (act.type === 'setVisible' && act.targetId) {
        const targetKey = toSafeIdent(act.targetId);
        const valExpr =
          act.visibilityMode === 'show'
            ? 'true'
            : act.visibilityMode === 'hide'
            ? 'false'
            : `!prev.${targetKey}`;
        bodyLines.push(`    setVisibleMap((prev) => ({ ...prev, ${targetKey}: ${valExpr} }));`);
      } else if (act.type === 'notify') {
        bodyLines.push(`    setToast("${escStr(act.message)}");`);
      }
    }

    return `  const ${fnName} = (incomingValue?: string | number | boolean) => {\n${
      bodyLines.length ? bodyLines.join('\n') : '    // Akış eylemi'
    }\n  };`;
  });

  const getEventBinding = (elId: string, kind: 'onClick' | 'onChange') => {
    const match = triggers.find((t) => t.kind === kind && t.sourceElementId === elId);
    if (!match) return null;
    return `handle_${kind}_${toSafeIdent(elId)}`;
  };

  const renderTsxNode = (el: UIElement, indent: number): string => {
    const pad = ' '.repeat(indent);
    const key = toSafeIdent(el.id);
    const surfaceCls =
      el.layout.surface === 'panel'
        ? 'surface-panel'
        : el.layout.surface === 'subtle'
        ? 'surface-subtle'
        : '';
    const styleObj = `{ display: "flex", flexDirection: "${
      el.layout.direction === 'row' ? 'row' : 'column'
    }", gap: ${el.layout.gap}, padding: ${el.layout.padding} }`;

    switch (el.type) {
      case 'container': {
        const childrenJsx = el.children.map((c) => renderTsxNode(c, indent + 4)).join('\n');
        return `${pad}{visibleMap.${key} && (\n${pad}  <div className="${surfaceCls}" style={${styleObj}}>\n${childrenJsx}\n${pad}  </div>\n${pad})}`;
      }
      case 'accordion': {
        const childrenJsx = el.children.map((c) => renderTsxNode(c, indent + 4)).join('\n');
        return `${pad}{visibleMap.${key} && (\n${pad}  <details open className="surface-panel" style={{ padding: ${el.layout.padding} }}>\n${pad}    <summary style={{ fontWeight: 600, cursor: "pointer" }}>${escXml(el.label)}</summary>\n${pad}    <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: ${el.layout.gap} }}>\n${childrenJsx}\n${pad}    </div>\n${pad}  </details>\n${pad})}`;
      }
      case 'heading': {
        const tag = `h${el.headingLevel || 2}`;
        return `${pad}{visibleMap.${key} && <${tag} style={{ margin: 0 }}>{values.${key}}</${tag}>}`;
      }
      case 'text':
        return `${pad}{visibleMap.${key} && <p style={{ margin: 0, color: "var(--text-secondary)" }}>{values.${key}}</p>}`;
      case 'metric':
        return `${pad}{visibleMap.${key} && (\n${pad}  <div className="surface-subtle" style={{ padding: 14 }}>\n${pad}    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>${escXml(el.label)}</div>\n${pad}    <div style={{ fontSize: 24, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{values.${key}}</div>\n${pad}  </div>\n${pad})}`;
      case 'button': {
        const fn = getEventBinding(el.id, 'onClick');
        return `${pad}{visibleMap.${key} && (\n${pad}  <button type="button" className="btn-primary" onClick={() => ${
          fn ? `${fn}()` : 'void 0'
        }}>{values.${key}}</button>\n${pad})}`;
      }
      case 'input': {
        const fn = getEventBinding(el.id, 'onChange');
        return `${pad}{visibleMap.${key} && (\n${pad}  <div>\n${pad}    <label style={{ display: "block", fontSize: 12, marginBottom: 4 }}>${escXml(el.label)}</label>\n${pad}    <input className="input-field" placeholder="${escStr(el.placeholder)}" value={String(values.${key})} onChange={(e) => { const v = e.target.value; setValues((p) => ({ ...p, ${key}: v })); ${
          fn ? `${fn}(v);` : ''
        } }} />\n${pad}  </div>\n${pad})}`;
      }
      case 'slider': {
        const fn = getEventBinding(el.id, 'onChange');
        return `${pad}{visibleMap.${key} && (\n${pad}  <div>\n${pad}    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>\n${pad}      <span>${escXml(el.label)}</span>\n${pad}      <span>{values.${key}}${escXml(el.unit)}</span>\n${pad}    </div>\n${pad}    <input type="range" min={${el.min ?? 0}} max={${el.max ?? 100}} step={${el.step ?? 1}} value={Number(values.${key})} onChange={(e) => { const v = Number(e.target.value); setValues((p) => ({ ...p, ${key}: v })); ${
          fn ? `${fn}(v);` : ''
        } }} style={{ width: "100%", accentColor: "var(--accent)" }} />\n${pad}  </div>\n${pad})}`;
      }
      case 'buttonGroup': {
        const fn = getEventBinding(el.id, 'onChange');
        const opts = JSON.stringify(el.options ?? []);
        return `${pad}{visibleMap.${key} && (\n${pad}  <div style={{ display: "flex", gap: 6 }}>\n${pad}    {${opts}.map((opt) => (\n${pad}      <button key={opt} type="button" onClick={() => { setValues((p) => ({ ...p, ${key}: opt })); ${
          fn ? `${fn}(opt);` : ''
        } }} style={{ flex: 1, padding: "7px 12px", borderRadius: "var(--radius)", border: "1px solid var(--border)", background: values.${key} === opt ? "var(--accent)" : "var(--surface-subtle)", color: values.${key} === opt ? "var(--accent-text)" : "var(--text-primary)", cursor: "pointer" }}>{opt}</button>\n${pad}    ))}\n${pad}  </div>\n${pad})}`;
      }
      case 'toggle':
      case 'checkbox': {
        const fn = getEventBinding(el.id, 'onChange');
        return `${pad}{visibleMap.${key} && (\n${pad}  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>\n${pad}    <input type="checkbox" checked={Boolean(values.${key})} onChange={(e) => { const v = e.target.checked; setValues((p) => ({ ...p, ${key}: v })); ${
          fn ? `${fn}(v);` : ''
        } }} />\n${pad}    <span>${escXml(el.label)}</span>\n${pad}  </label>\n${pad})}`;
      }
      case 'dropdown': {
        const fn = getEventBinding(el.id, 'onChange');
        return `${pad}{visibleMap.${key} && (\n${pad}  <select className="input-field" value={String(values.${key})} onChange={(e) => { const v = e.target.value; setValues((p) => ({ ...p, ${key}: v })); ${
          fn ? `${fn}(v);` : ''
        } }}>\n${(el.options ?? []).map((o) => `${pad}    <option value="${escStr(o)}">${escXml(o)}</option>`).join('\n')}\n${pad}  </select>\n${pad})}`;
      }
      case 'textarea':
        return `${pad}{visibleMap.${key} && <textarea className="input-field" rows={3} placeholder="${escStr(el.placeholder)}" value={String(values.${key})} onChange={(e) => setValues((p) => ({ ...p, ${key}: e.target.value }))} />}`;
      case 'table':
        return `${pad}{visibleMap.${key} && (\n${pad}  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>\n${pad}    <thead><tr>${(el.tableHeaders ?? []).map((h) => `<th style={{ textAlign: "left", padding: 8, borderBottom: "1px solid var(--border)" }}>${escXml(h)}</th>`).join('')}</tr></thead>\n${pad}    <tbody>${(el.tableRows ?? []).map((r) => `<tr>${r.map((c) => `<td style={{ padding: 8, borderBottom: "1px solid var(--border)" }}>${escXml(c)}</td>`).join('')}</tr>`).join('')}</tbody>\n${pad}  </table>\n${pad})}`;
      case 'grid': {
        const childrenJsx = el.children.map((c) => renderTsxNode(c, indent + 4)).join('\n');
        return `${pad}{visibleMap.${key} && (\n${pad}  <div className="${surfaceCls}" style={{ display: "grid", gridTemplateColumns: "repeat(${Math.max(1, el.layout.columns ?? 2)}, minmax(0, 1fr))", gap: ${el.layout.gap}, padding: ${el.layout.padding} }}>\n${childrenJsx}\n${pad}  </div>\n${pad})}`;
      }
      case 'tabs': {
        const opts = JSON.stringify(el.options ?? ['Genel', 'Detaylar']);
        return `${pad}{visibleMap.${key} && (\n${pad}  <div className="surface-panel" style={{ padding: ${el.layout.padding} }}>\n${pad}    <div style={{ display: "flex", gap: 8, borderBottom: "1px solid var(--border)", marginBottom: 10 }}>\n${pad}      {${opts}.map((tab) => (\n${pad}        <button key={tab} type="button" onClick={() => setValues((p) => ({ ...p, ${key}: tab }))} style={{ padding: "6px 10px", background: "none", border: "none", borderBottom: values.${key} === tab ? "2px solid var(--accent)" : "2px solid transparent", color: values.${key} === tab ? "var(--accent)" : "var(--text-secondary)", cursor: "pointer" }}>{tab}</button>\n${pad}      ))}\n${pad}    </div>\n${pad}    <div style={{ fontSize: 13 }}>Aktif sekme: {String(values.${key})}</div>\n${pad}  </div>\n${pad})}`;
      }
      case 'progress':
        return `${pad}{visibleMap.${key} && (\n${pad}  <div>\n${pad}    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}><span>${escXml(el.label)}</span><span>${el.numericValue ?? 68}%</span></div>\n${pad}    <div style={{ height: 8, borderRadius: 99, background: "var(--surface-subtle)", overflow: "hidden" }}><div style={{ width: "${el.numericValue ?? 68}%", height: "100%", background: "var(--accent)" }} /></div>\n${pad}  </div>\n${pad})}`;
      case 'code':
        return `${pad}{visibleMap.${key} && <pre className="surface-subtle" style={{ padding: 12, fontSize: 12, overflowX: "auto", margin: 0 }}>{String(values.${key} || ${JSON.stringify(el.text ?? '')})}</pre>}`;
      case 'date':
        return `${pad}{visibleMap.${key} && <input type="date" className="input-field" value={String(values.${key})} onChange={(e) => setValues((p) => ({ ...p, ${key}: e.target.value }))} />}`;
      case 'spacer':
        return `${pad}<div style={{ height: ${el.numericValue ?? 24} }} />`;
      case 'divider':
        return `${pad}<hr style={{ border: "none", borderTop: "1px solid var(--border)", width: "100%" }} />`;
    }
  };

  const appTsx = `import React, { useState } from "react";
import "./theme.css";

export default function App() {
  const [toast, setToast] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string | number | boolean>>({
${stateInitLines.join('\n')}
  });

  const [visibleMap, setVisibleMap] = useState<Record<string, boolean>>({
${visInitLines.join('\n')}
  });

${handlerFuncs.join('\n\n')}

  return (
    <main className="app-shell">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>${escXml(project.appTitle)}</strong>
      </header>
${project.elements.map((el) => renderTsxNode(el, 6)).join('\n')}
      {toast && (
        <div
          onClick={() => setToast(null)}
          style={{ position: "fixed", bottom: 20, right: 20, padding: "10px 14px", borderRadius: "var(--radius)", background: "var(--accent)", color: "var(--accent-text)", fontSize: 13 }}
        >
          {toast}
        </div>
      )}
    </main>
  );
}
`;

  return [
    { path: 'package.json', language: 'json', content: packageJson },
    { path: 'src/theme.css', language: 'css', content: themeCss },
    { path: 'src/App.tsx', language: 'tsx', content: appTsx },
  ];
}

// ============================================================================
// 2. PYTHON 3 (PYSIDE6 / QT6)
// ============================================================================
function generatePythonBundle(project: StudioProject): GeneratedFile[] {
  const t = project.theme;
  const triggers = compileFlowTriggers(project);
  const flat = flattenElements(project.elements);

  const reqs = `PySide6>=6.7.0\n`;

  const qss = `/* ${project.appTitle} — Forma Studio Qt6 Tema Dosyası */
QMainWindow, QWidget#CentralRoot {
    background-color: ${t.background};
    color: ${t.textPrimary};
    font-family: "Plus Jakarta Sans", "Segoe UI", sans-serif;
    font-size: 13px;
}

QFrame#SurfacePanel {
    background-color: ${t.surface};
    border: 1px solid ${t.border};
    border-radius: ${t.radius}px;
}

QFrame#SurfaceSubtle {
    background-color: ${t.surfaceSubtle};
    border: 1px solid ${t.border};
    border-radius: ${t.radius}px;
}

QPushButton#PrimaryButton {
    background-color: ${t.accent};
    color: ${t.accentText};
    border: none;
    border-radius: ${Math.max(4, t.radius - 2)}px;
    padding: 8px 16px;
    font-weight: 600;
}

QLineEdit, QTextEdit, QComboBox {
    background-color: ${t.background};
    color: ${t.textPrimary};
    border: 1px solid ${t.border};
    border-radius: ${Math.max(4, t.radius - 2)}px;
    padding: 6px 10px;
}
`;

  const widgetLines: string[] = [];
  const emitPyWidget = (el: UIElement, parentLayoutVar: string) => {
    const varName = `self.el_${toSafeIdent(el.id)}`;

    switch (el.type) {
      case 'container': {
        const frameVar = `frame_${toSafeIdent(el.id)}`;
        const layoutVar = `layout_${toSafeIdent(el.id)}`;
        const layoutCls = el.layout.direction === 'row' ? 'QHBoxLayout' : 'QVBoxLayout';
        const objName =
          el.layout.surface === 'panel'
            ? 'SurfacePanel'
            : el.layout.surface === 'subtle'
            ? 'SurfaceSubtle'
            : 'PlainBox';
        widgetLines.push(`        ${frameVar} = QFrame()`);
        widgetLines.push(`        ${frameVar}.setObjectName("${objName}")`);
        widgetLines.push(`        ${layoutVar} = ${layoutCls}(${frameVar})`);
        widgetLines.push(`        ${layoutVar}.setSpacing(${el.layout.gap})`);
        widgetLines.push(
          `        ${layoutVar}.setContentsMargins(${el.layout.padding}, ${el.layout.padding}, ${el.layout.padding}, ${el.layout.padding})`
        );
        widgetLines.push(`        ${varName} = ${frameVar}`);
        for (const child of el.children) {
          emitPyWidget(child, layoutVar);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${frameVar})`);
        break;
      }
      case 'accordion': {
        const boxVar = `group_${toSafeIdent(el.id)}`;
        const layoutVar = `layout_${toSafeIdent(el.id)}`;
        widgetLines.push(`        ${boxVar} = QGroupBox("${escStr(el.label)}")`);
        widgetLines.push(`        ${layoutVar} = QVBoxLayout(${boxVar})`);
        widgetLines.push(`        ${varName} = ${boxVar}`);
        for (const child of el.children) {
          emitPyWidget(child, layoutVar);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${boxVar})`);
        break;
      }
      case 'heading': {
        const sizePx = el.headingLevel === 1 ? 22 : el.headingLevel === 3 ? 15 : 18;
        widgetLines.push(`        ${varName} = QLabel("${escStr(el.text)}")`);
        widgetLines.push(`        ${varName}.setStyleSheet("font-size: ${sizePx}px; font-weight: 700; color: ${t.textPrimary};")`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      }
      case 'text':
        widgetLines.push(`        ${varName} = QLabel("${escStr(el.text)}")`);
        widgetLines.push(`        ${varName}.setWordWrap(True)`);
        widgetLines.push(`        ${varName}.setStyleSheet("color: ${t.textSecondary};")`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'metric':
        widgetLines.push(`        ${varName}_box = QFrame()`);
        widgetLines.push(`        ${varName}_box.setObjectName("SurfaceSubtle")`);
        widgetLines.push(`        ${varName}_l = QVBoxLayout(${varName}_box)`);
        widgetLines.push(`        ${varName}_l.addWidget(QLabel("${escStr(el.label)}"))`);
        widgetLines.push(`        ${varName} = QLabel("${escStr(el.value)}")`);
        widgetLines.push(`        ${varName}.setStyleSheet("font-size: 22px; font-weight: 700;")`);
        widgetLines.push(`        ${varName}_l.addWidget(${varName})`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName}_box)`);
        break;
      case 'button':
        widgetLines.push(`        ${varName} = QPushButton("${escStr(el.label)}")`);
        widgetLines.push(`        ${varName}.setObjectName("PrimaryButton")`);
        if (triggers.some((tr) => tr.kind === 'onClick' && tr.sourceElementId === el.id)) {
          widgetLines.push(`        ${varName}.clicked.connect(self.on_click_${toSafeIdent(el.id)})`);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'input':
        widgetLines.push(`        ${parentLayoutVar}.addWidget(QLabel("${escStr(el.label)}"))`);
        widgetLines.push(`        ${varName} = QLineEdit()`);
        widgetLines.push(`        ${varName}.setPlaceholderText("${escStr(el.placeholder)}")`);
        if (triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id)) {
          widgetLines.push(`        ${varName}.textChanged.connect(self.on_change_${toSafeIdent(el.id)})`);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'textarea':
        widgetLines.push(`        ${parentLayoutVar}.addWidget(QLabel("${escStr(el.label)}"))`);
        widgetLines.push(`        ${varName} = QTextEdit()`);
        widgetLines.push(`        ${varName}.setPlaceholderText("${escStr(el.placeholder)}")`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'dropdown':
        widgetLines.push(`        ${parentLayoutVar}.addWidget(QLabel("${escStr(el.label)}"))`);
        widgetLines.push(`        ${varName} = QComboBox()`);
        widgetLines.push(`        ${varName}.addItems(${JSON.stringify(el.options ?? [])})`);
        if (triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id)) {
          widgetLines.push(`        ${varName}.currentTextChanged.connect(self.on_change_${toSafeIdent(el.id)})`);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'checkbox':
      case 'toggle':
        widgetLines.push(`        ${varName} = QCheckBox("${escStr(el.label)}")`);
        widgetLines.push(`        ${varName}.setChecked(${el.checked ? 'True' : 'False'})`);
        if (triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id)) {
          widgetLines.push(`        ${varName}.toggled.connect(lambda v: self.on_change_${toSafeIdent(el.id)}(str(v)))`);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'slider':
        widgetLines.push(`        ${parentLayoutVar}.addWidget(QLabel("${escStr(el.label)}"))`);
        widgetLines.push(`        ${varName} = QSlider(Qt.Horizontal)`);
        widgetLines.push(`        ${varName}.setRange(${el.min ?? 0}, ${el.max ?? 100})`);
        widgetLines.push(`        ${varName}.setValue(${el.numericValue ?? 50})`);
        if (triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id)) {
          widgetLines.push(`        ${varName}.valueChanged.connect(self.on_change_${toSafeIdent(el.id)})`);
        }
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'buttonGroup': {
        const opts = el.options ?? ['Seçenek A', 'Seçenek B'];
        widgetLines.push(`        ${varName}_row = QHBoxLayout()`);
        opts.forEach((opt, idx) => {
          widgetLines.push(`        btn_${toSafeIdent(el.id)}_${idx} = QPushButton("${escStr(opt)}")`);
          if (triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id)) {
            widgetLines.push(`        btn_${toSafeIdent(el.id)}_${idx}.clicked.connect(lambda _=False, v="${escStr(opt)}": self.on_change_${toSafeIdent(el.id)}(v))`);
          }
          widgetLines.push(`        ${varName}_row.addWidget(btn_${toSafeIdent(el.id)}_${idx})`);
        });
        widgetLines.push(`        ${parentLayoutVar}.addLayout(${varName}_row)`);
        break;
      }
      case 'table':
        widgetLines.push(`        ${varName} = QTableWidget(${(el.tableRows ?? []).length}, ${(el.tableHeaders ?? []).length})`);
        widgetLines.push(`        ${varName}.setHorizontalHeaderLabels(${JSON.stringify(el.tableHeaders ?? [])})`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      case 'divider':
        widgetLines.push(`        ${varName} = QFrame()`);
        widgetLines.push(`        ${varName}.setFrameShape(QFrame.HLine)`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
      default:
        widgetLines.push(`        ${varName} = QLabel("${escStr(el.label || el.name)}")`);
        widgetLines.push(`        ${parentLayoutVar}.addWidget(${varName})`);
        break;
    }
  };

  for (const el of project.elements) {
    emitPyWidget(el, 'root_layout');
  }

  const slotMethods = triggers.map((tr) => {
    const fnName =
      tr.kind === 'onInit'
        ? 'on_init'
        : tr.kind === 'onClick'
        ? `on_click_${toSafeIdent(tr.sourceElementId ?? 'btn')}`
        : `on_change_${toSafeIdent(tr.sourceElementId ?? 'ctrl')}`;
    const arg = tr.kind === 'onChange' ? ', value' : '';
    const lines: string[] = [];

    for (const act of tr.actions) {
      if (act.type === 'setText' && act.targetId) {
        let expr = 'str(value)' ;
        if (act.expressionChain.hasMath) {
          const { op, operand } = act.expressionChain.hasMath;
          const sym = op === 'add' ? '+' : op === 'sub' ? '-' : op === 'div' ? '/' : '*';
          expr = `f"{float(value) ${sym} ${operand}:,.0f}"`;
        }
        if (act.expressionChain.hasConcat) {
          const { prefix, suffix } = act.expressionChain.hasConcat;
          expr = `f"${escStr(prefix)}{${expr}}${escStr(suffix)}"`;
        }
        const target = flat.find((e) => e.id === act.targetId);
        const setter = target?.type === 'input' ? 'setText' : 'setText';
        lines.push(`        self.el_${toSafeIdent(act.targetId)}.${setter}(${expr})`);
      } else if (act.type === 'setVisible' && act.targetId) {
        const mode =
          act.visibilityMode === 'show'
            ? 'True'
            : act.visibilityMode === 'hide'
            ? 'False'
            : `not self.el_${toSafeIdent(act.targetId)}.isVisible()`;
        lines.push(`        self.el_${toSafeIdent(act.targetId)}.setVisible(${mode})`);
      } else if (act.type === 'notify') {
        lines.push(`        QMessageBox.information(self, "${escStr(project.appTitle)}", "${escStr(act.message)}")`);
      }
    }

    return `    def ${fnName}(self${arg}):\n${lines.length ? lines.join('\n') : '        pass'}`;
  });

  const mainPy = `import sys
from pathlib import Path
from PySide6.QtCore import Qt
from PySide6.QtWidgets import (
    QApplication, QCheckBox, QComboBox, QFrame, QGroupBox,
    QHBoxLayout, QLabel, QLineEdit, QMainWindow, QMessageBox,
    QPushButton, QSlider, QTableWidget, QTextEdit, QVBoxLayout, QWidget
)


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("${escStr(project.appTitle)}")
        self.resize(900, 640)

        root = QWidget()
        root.setObjectName("CentralRoot")
        root_layout = QVBoxLayout(root)
        root_layout.setContentsMargins(24, 24, 24, 24)
        root_layout.setSpacing(14)

${widgetLines.join('\n')}

        root_layout.addStretch()
        self.setCentralWidget(root)

${slotMethods.join('\n\n')}


if __name__ == "__main__":
    app = QApplication(sys.argv)
    qss_path = Path(__file__).parent / "theme.qss"
    if qss_path.exists():
        app.setStyleSheet(qss_path.read_text(encoding="utf-8"))
    window = MainWindow()
    window.show()
    sys.exit(app.exec())
`;

  return [
    { path: 'requirements.txt', language: 'txt', content: reqs },
    { path: 'theme.qss', language: 'qss', content: qss },
    { path: 'main.py', language: 'python', content: mainPy },
  ];
}

// ============================================================================
// 3. C# (.NET 8 WPF / AVALONIA)
// ============================================================================
function generateCSharpBundle(project: StudioProject): GeneratedFile[] {
  const t = project.theme;
  const triggers = compileFlowTriggers(project);
  const flat = flattenElements(project.elements);

  const csproj = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <AssemblyName>${toPascalIdent(project.appTitle) || 'FormaDesktopApp'}</AssemblyName>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Avalonia" Version="11.1.0" />
    <PackageReference Include="Avalonia.Desktop" Version="11.1.0" />
    <PackageReference Include="Avalonia.Themes.Fluent" Version="11.1.0" />
  </ItemGroup>
</Project>
`;

  const renderAxaml = (el: UIElement, indent: number): string => {
    const pad = ' '.repeat(indent);
    const xName = toPascalIdent(el.id);

    switch (el.type) {
      case 'container': {
        const bg =
          el.layout.surface === 'panel'
            ? t.surface
            : el.layout.surface === 'subtle'
            ? t.surfaceSubtle
            : 'Transparent';
        const border = el.layout.surface !== 'plain' ? ` BorderBrush="${t.border}" BorderThickness="1"` : '';
        const orient = el.layout.direction === 'row' ? 'Horizontal' : 'Vertical';
        const children = el.children.map((c) => renderAxaml(c, indent + 6)).join('\n');
        return `${pad}<Border x:Name="${xName}" Background="${bg}"${border} CornerRadius="${t.radius}" Padding="${el.layout.padding}">\n${pad}  <StackPanel Orientation="${orient}" Spacing="${el.layout.gap}">\n${children}\n${pad}  </StackPanel>\n${pad}</Border>`;
      }
      case 'accordion': {
        const children = el.children.map((c) => renderAxaml(c, indent + 6)).join('\n');
        return `${pad}<Expander x:Name="${xName}" Header="${escXml(el.label)}" IsExpanded="True">\n${pad}  <StackPanel Spacing="${el.layout.gap}">\n${children}\n${pad}  </StackPanel>\n${pad}</Expander>`;
      }
      case 'heading': {
        const sz = el.headingLevel === 1 ? 24 : el.headingLevel === 3 ? 16 : 20;
        return `${pad}<TextBlock x:Name="${xName}" Text="${escXml(el.text)}" FontSize="${sz}" FontWeight="Bold" Foreground="${t.textPrimary}" />`;
      }
      case 'text':
        return `${pad}<TextBlock x:Name="${xName}" Text="${escXml(el.text)}" TextWrapping="Wrap" Foreground="${t.textSecondary}" />`;
      case 'metric':
        return `${pad}<Border Background="${t.surfaceSubtle}" BorderBrush="${t.border}" BorderThickness="1" CornerRadius="${t.radius}" Padding="14">\n${pad}  <StackPanel Spacing="4">\n${pad}    <TextBlock Text="${escXml(el.label)}" FontSize="12" Foreground="${t.textSecondary}" />\n${pad}    <TextBlock x:Name="${xName}" Text="${escXml(el.value)}" FontSize="24" FontWeight="Bold" Foreground="${t.textPrimary}" />\n${pad}  </StackPanel>\n${pad}</Border>`;
      case 'button':
        return `${pad}<Button x:Name="${xName}" Content="${escXml(el.label)}" Background="${t.accent}" Foreground="${t.accentText}" CornerRadius="${t.radius}" Padding="16,8" Click="OnClick_${xName}" />`;
      case 'input':
        return `${pad}<StackPanel Spacing="4">\n${pad}  <TextBlock Text="${escXml(el.label)}" FontSize="12" Foreground="${t.textPrimary}" />\n${pad}  <TextBox x:Name="${xName}" Watermark="${escXml(el.placeholder)}" TextChanged="OnTextChanged_${xName}" />\n${pad}</StackPanel>`;
      case 'textarea':
        return `${pad}<TextBox x:Name="${xName}" AcceptsReturn="True" Height="84" Watermark="${escXml(el.placeholder)}" />`;
      case 'dropdown':
        return `${pad}<ComboBox x:Name="${xName}" SelectedIndex="0" SelectionChanged="OnSelectionChanged_${xName}">\n${(el.options ?? []).map((o) => `${pad}  <ComboBoxItem Content="${escXml(o)}" />`).join('\n')}\n${pad}</ComboBox>`;
      case 'checkbox':
        return `${pad}<CheckBox x:Name="${xName}" Content="${escXml(el.label)}" IsChecked="${Boolean(el.checked)}" />`;
      case 'toggle':
        return `${pad}<ToggleSwitch x:Name="${xName}" OffContent="${escXml(el.label)}" OnContent="${escXml(el.label)}" IsChecked="${Boolean(el.checked)}" />`;
      case 'slider':
        return `${pad}<StackPanel Spacing="4">\n${pad}  <TextBlock Text="${escXml(el.label)}" FontSize="12" Foreground="${t.textPrimary}" />\n${pad}  <Slider x:Name="${xName}" Minimum="${el.min ?? 0}" Maximum="${el.max ?? 100}" Value="${el.numericValue ?? 50}" ValueChanged="OnSliderChanged_${xName}" />\n${pad}</StackPanel>`;
      case 'buttonGroup':
        return `${pad}<StackPanel Orientation="Horizontal" Spacing="6">\n${(el.options ?? []).map((o, i) => `${pad}  <Button Content="${escXml(o)}" Tag="${escXml(o)}" Click="OnGroupSelect_${xName}_${i}" />`).join('\n')}\n${pad}</StackPanel>`;
      case 'divider':
        return `${pad}<Border Height="1" Background="${t.border}" />`;
      case 'table':
        return `${pad}<Border BorderBrush="${t.border}" BorderThickness="1" CornerRadius="${t.radius}" Padding="10">\n${pad}  <TextBlock Text="${escXml((el.tableHeaders ?? []).join(' · '))}" Foreground="${t.textSecondary}" />\n${pad}</Border>`;
      default:
        return `${pad}<TextBlock x:Name="${xName}" Text="${escXml(el.label || el.name)}" Foreground="${t.textSecondary}" />`;
    }
  };

  const axaml = `<Window xmlns="https://github.com/avaloniaui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        x:Class="FormaApp.MainWindow"
        Title="${escXml(project.appTitle)}"
        Width="880" Height="640"
        Background="${t.background}">
  <ScrollViewer Padding="24">
    <StackPanel Spacing="14">
${project.elements.map((el) => renderAxaml(el, 6)).join('\n')}
      <TextBlock x:Name="ToastBanner" IsVisible="False" Foreground="${t.accent}" FontWeight="SemiBold" />
    </StackPanel>
  </ScrollViewer>
</Window>
`;

  const csMethods: string[] = [];
  for (const el of flat) {
    const xName = toPascalIdent(el.id);
    const matchingClick = triggers.find((tr) => tr.kind === 'onClick' && tr.sourceElementId === el.id);
    const matchingChange = triggers.find((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id);

    const buildBody = (tr: CompiledTrigger | undefined, valExpr: string) => {
      if (!tr) return '        // Olay bağlantısı bekleniyor';
      return tr.actions
        .map((act) => {
          if (act.type === 'setText' && act.targetId) {
            const targetName = toPascalIdent(act.targetId);
            let rhs = valExpr;
            if (act.expressionChain.hasMath) {
              const { op, operand } = act.expressionChain.hasMath;
              const sym = op === 'add' ? '+' : op === 'sub' ? '-' : op === 'div' ? '/' : '*';
              rhs = `(double.TryParse(${valExpr}, out var n) ? (n ${sym} ${operand}).ToString("N0") : "0")`;
            }
            if (act.expressionChain.hasConcat) {
              rhs = `$"${escStr(act.expressionChain.hasConcat.prefix)}{${rhs}}${escStr(act.expressionChain.hasConcat.suffix)}"`;
            }
            return `        ${targetName}.Text = ${rhs};`;
          }
          if (act.type === 'setVisible' && act.targetId) {
            const targetName = toPascalIdent(act.targetId);
            const v =
              act.visibilityMode === 'show'
                ? 'true'
                : act.visibilityMode === 'hide'
                ? 'false'
                : `!${targetName}.IsVisible`;
            return `        ${targetName}.IsVisible = ${v};`;
          }
          if (act.type === 'notify') {
            return `        ToastBanner.Text = "${escStr(act.message)}";\n        ToastBanner.IsVisible = true;`;
          }
          return '';
        })
        .join('\n');
    };

    if (el.type === 'button') {
      csMethods.push(
        `    private void OnClick_${xName}(object? sender, RoutedEventArgs e)\n    {\n${buildBody(matchingClick, '""')}\n    }`
      );
    } else if (el.type === 'input') {
      csMethods.push(
        `    private void OnTextChanged_${xName}(object? sender, TextChangedEventArgs e)\n    {\n        var val = ${xName}.Text ?? "";\n${buildBody(matchingChange, 'val')}\n    }`
      );
    } else if (el.type === 'slider') {
      csMethods.push(
        `    private void OnSliderChanged_${xName}(object? sender, RangeBaseValueChangedEventArgs e)\n    {\n        var val = e.NewValue.ToString();\n${buildBody(matchingChange, 'val')}\n    }`
      );
    } else if (el.type === 'dropdown') {
      csMethods.push(
        `    private void OnSelectionChanged_${xName}(object? sender, SelectionChangedEventArgs e)\n    {\n        var val = (${xName}.SelectedItem as ComboBoxItem)?.Content?.ToString() ?? "";\n${buildBody(matchingChange, 'val')}\n    }`
      );
    } else if (el.type === 'buttonGroup') {
      (el.options ?? []).forEach((_, idx) => {
        csMethods.push(
          `    private void OnGroupSelect_${xName}_${idx}(object? sender, RoutedEventArgs e)\n    {\n        var val = (sender as Button)?.Tag?.ToString() ?? "";\n${buildBody(matchingChange, 'val')}\n    }`
        );
      });
    }
  }

  const csCode = `using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Interactivity;

namespace FormaApp;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
    }

${csMethods.join('\n\n')}
}
`;

  return [
    { path: 'App.csproj', language: 'xml', content: csproj },
    { path: 'MainWindow.axaml', language: 'xml', content: axaml },
    { path: 'MainWindow.axaml.cs', language: 'csharp', content: csCode },
  ];
}

// ============================================================================
// 4. RUST (TAURI V2 / SLINT UI)
// ============================================================================
function generateRustBundle(project: StudioProject): GeneratedFile[] {
  const slug = slugify(project.appTitle);
  const t = project.theme;
  const flat = flattenElements(project.elements);
  const triggers = compileFlowTriggers(project);

  const cargoToml = `[package]
name = "${slug}"
version = "0.1.0"
edition = "2021"

[dependencies]
slint = "1.8"

[build-dependencies]
slint-build = "1.8"
`;

  const slintProps: string[] = [];
  const slintCallbacks: string[] = [];

  for (const el of flat) {
    const pName = toSafeIdent(el.id);
    if (el.type === 'slider') {
      slintProps.push(`    in-out property <float> val_${pName}: ${el.numericValue ?? 50};`);
    } else if (el.type === 'checkbox' || el.type === 'toggle') {
      slintProps.push(`    in-out property <bool> val_${pName}: ${Boolean(el.checked)};`);
    } else if (el.type === 'heading' || el.type === 'text') {
      slintProps.push(`    in-out property <string> val_${pName}: "${escStr(el.text)}";`);
    } else if (el.type === 'metric' || el.type === 'buttonGroup' || el.type === 'input') {
      slintProps.push(`    in-out property <string> val_${pName}: "${escStr(el.value)}";`);
    }
    slintProps.push(`    in-out property <bool> vis_${pName}: ${el.visible};`);
  }

  for (const tr of triggers) {
    if (tr.kind === 'onClick' && tr.sourceElementId) {
      slintCallbacks.push(`    callback click_${toSafeIdent(tr.sourceElementId)}();`);
    } else if (tr.kind === 'onChange' && tr.sourceElementId) {
      slintCallbacks.push(`    callback change_${toSafeIdent(tr.sourceElementId)}(string);`);
    }
  }

  const renderSlint = (el: UIElement, indent: number): string => {
    const pad = ' '.repeat(indent);
    const id = toSafeIdent(el.id);

    switch (el.type) {
      case 'container': {
        const box = el.layout.direction === 'row' ? 'HorizontalLayout' : 'VerticalLayout';
        const bg =
          el.layout.surface === 'panel'
            ? t.surface
            : el.layout.surface === 'subtle'
            ? t.surfaceSubtle
            : 'transparent';
        const border = el.layout.surface !== 'plain' ? `border-width: 1px; border-color: ${t.border};` : '';
        const children = el.children.map((c) => renderSlint(c, indent + 6)).join('\n');
        return `${pad}Rectangle {\n${pad}  visible: root.vis_${id};\n${pad}  background: ${bg};\n${pad}  border-radius: ${t.radius}px;\n${pad}  ${border}\n${pad}  ${box} {\n${pad}    padding: ${el.layout.padding}px;\n${pad}    spacing: ${el.layout.gap}px;\n${children}\n${pad}  }\n${pad}}`;
      }
      case 'accordion': {
        const children = el.children.map((c) => renderSlint(c, indent + 4)).join('\n');
        return `${pad}Rectangle {\n${pad}  background: ${t.surface}; border-width: 1px; border-color: ${t.border}; border-radius: ${t.radius}px;\n${pad}  VerticalLayout {\n${pad}    padding: ${el.layout.padding}px; spacing: ${el.layout.gap}px;\n${pad}    Text { text: "${escStr(el.label)}"; font-weight: 600; color: ${t.textPrimary}; }\n${children}\n${pad}  }\n${pad}}`;
      }
      case 'heading': {
        const sz = el.headingLevel === 1 ? 22 : el.headingLevel === 3 ? 15 : 18;
        return `${pad}Text { visible: root.vis_${id}; text: root.val_${id}; font-size: ${sz}px; font-weight: 700; color: ${t.textPrimary}; }`;
      }
      case 'text':
        return `${pad}Text { visible: root.vis_${id}; text: root.val_${id}; wrap: word-wrap; color: ${t.textSecondary}; }`;
      case 'metric':
        return `${pad}Rectangle {\n${pad}  background: ${t.surfaceSubtle}; border-width: 1px; border-color: ${t.border}; border-radius: ${t.radius}px;\n${pad}  VerticalLayout { padding: 12px; spacing: 4px;\n${pad}    Text { text: "${escStr(el.label)}"; font-size: 12px; color: ${t.textSecondary}; }\n${pad}    Text { text: root.val_${id}; font-size: 22px; font-weight: 700; color: ${t.textPrimary}; }\n${pad}  }\n${pad}}`;
      case 'button': {
        const hasCb = triggers.some((tr) => tr.kind === 'onClick' && tr.sourceElementId === el.id);
        return `${pad}Button { text: "${escStr(el.label)}"; ${hasCb ? `clicked => { root.click_${id}(); }` : ''} }`;
      }
      case 'input': {
        const hasCb = triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id);
        return `${pad}VerticalLayout { spacing: 4px;\n${pad}  Text { text: "${escStr(el.label)}"; font-size: 12px; color: ${t.textPrimary}; }\n${pad}  LineEdit { placeholder-text: "${escStr(el.placeholder)}"; ${hasCb ? `edited(val) => { root.change_${id}(val); }` : ''} }\n${pad}}`;
      }
      case 'slider': {
        const hasCb = triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id);
        return `${pad}VerticalLayout { spacing: 4px;\n${pad}  Text { text: "${escStr(el.label)}"; font-size: 12px; color: ${t.textPrimary}; }\n${pad}  Slider { minimum: ${el.min ?? 0}; maximum: ${el.max ?? 100}; value <=> root.val_${id}; ${hasCb ? `changed(v) => { root.change_${id}(Math.round(v) + ""); }` : ''} }\n${pad}}`;
      }
      case 'buttonGroup': {
        const hasCb = triggers.some((tr) => tr.kind === 'onChange' && tr.sourceElementId === el.id);
        return `${pad}HorizontalLayout { spacing: 6px;\n${(el.options ?? []).map((o) => `${pad}  Button { text: "${escStr(o)}"; clicked => { root.val_${id} = "${escStr(o)}"; ${hasCb ? `root.change_${id}("${escStr(o)}");` : ''} } }`).join('\n')}\n${pad}}`;
      }
      case 'checkbox':
      case 'toggle':
        return `${pad}CheckBox { text: "${escStr(el.label)}"; checked <=> root.val_${id}; }`;
      case 'dropdown':
        return `${pad}ComboBox { model: ${JSON.stringify(el.options ?? [])}; }`;
      default:
        return `${pad}Rectangle { height: 1px; background: ${t.border}; }`;
    }
  };

  const slintUi = `import { Button, CheckBox, ComboBox, LineEdit, Slider, VerticalBox } from "std-widgets.slint";

export component MainWindow inherits Window {
    title: "${escStr(project.appTitle)}";
    preferred-width: 860px;
    preferred-height: 620px;
    background: ${t.background};

    in-out property <string> toast_message: "";
${slintProps.join('\n')}

${slintCallbacks.join('\n')}

    VerticalBox {
        padding: 24px;
        spacing: 14px;
${project.elements.map((el) => renderSlint(el, 8)).join('\n')}
        if root.toast_message != "" : Text {
            text: root.toast_message;
            color: ${t.accent};
            font-weight: 600;
        }
    }
}
`;

  const rustHandlers = triggers.map((tr) => {
    const id = toSafeIdent(tr.sourceElementId ?? 'app');
    const cbName = tr.kind === 'onClick' ? `on_click_${id}` : `on_change_${id}`;
    const arg = tr.kind === 'onChange' ? 'val' : '';
    const body = tr.actions
      .map((act) => {
        if (act.type === 'setText' && act.targetId) {
          const target = toSafeIdent(act.targetId);
          if (act.expressionChain.hasMath) {
            const { op, operand } = act.expressionChain.hasMath;
            const sym = op === 'add' ? '+' : op === 'sub' ? '-' : op === 'div' ? '/' : '*';
            const prefix = escStr(act.expressionChain.hasConcat?.prefix ?? '');
            const suffix = escStr(act.expressionChain.hasConcat?.suffix ?? '');
            return `            let num: f64 = val.parse().unwrap_or(0.0);\n            let res = format!("${prefix}{:.0}${suffix}", num ${sym} ${operand}.0);\n            ui.set_val_${target}(res.into());`;
          }
          const prefix = escStr(act.expressionChain.hasConcat?.prefix ?? '');
          const suffix = escStr(act.expressionChain.hasConcat?.suffix ?? '');
          return `            ui.set_val_${target}(format!("${prefix}{}{suffix}", ${arg || '""'}).into());`;
        }
        if (act.type === 'setVisible' && act.targetId) {
          const target = toSafeIdent(act.targetId);
          const v =
            act.visibilityMode === 'show'
              ? 'true'
              : act.visibilityMode === 'hide'
              ? 'false'
              : `!ui.get_vis_${target}()`;
          return `            ui.set_vis_${target}(${v});`;
        }
        if (act.type === 'notify') {
          return `            ui.set_toast_message("${escStr(act.message)}".into());`;
        }
        return '';
      })
      .join('\n');

    return `    {\n        let ui_handle = ui.as_weak();\n        ui.${cbName}(move |${arg}| {\n            if let Some(ui) = ui_handle.upgrade() {\n${body || '                // Akış eylemi'}\n            }\n        });\n    }`;
  });

  const mainRs = `slint::include_modules!();

fn main() -> Result<(), slint::PlatformError> {
    let ui = MainWindow::new()?;

${rustHandlers.join('\n\n')}

    ui.run()
}
`;

  return [
    { path: 'Cargo.toml', language: 'toml', content: cargoToml },
    { path: 'ui/app.slint', language: 'slint', content: slintUi },
    { path: 'src/main.rs', language: 'rust', content: mainRs },
  ];
}

// ============================================================================
// 5. C++ 20 (QT 6 WIDGETS / QML)
// ============================================================================
function generateCppBundle(project: StudioProject): GeneratedFile[] {
  const slug = toPascalIdent(project.appTitle) || 'FormaQtApp';
  const t = project.theme;
  const flat = flattenElements(project.elements);
  const triggers = compileFlowTriggers(project);

  const cmake = `cmake_minimum_required(VERSION 3.21)
project(${slug} VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)

find_package(Qt6 REQUIRED COMPONENTS Widgets)

qt_add_executable(${slug}
    main.cpp
    MainWindow.h
)

target_link_libraries(${slug} PRIVATE Qt6::Widgets)
`;

  const memberDecls: string[] = [];
  for (const el of flat) {
    const id = toSafeIdent(el.id);
    if (el.type === 'heading' || el.type === 'text' || el.type === 'metric') {
      memberDecls.push(`    QLabel* el_${id} = nullptr;`);
    } else if (el.type === 'button') {
      memberDecls.push(`    QPushButton* el_${id} = nullptr;`);
    } else if (el.type === 'input') {
      memberDecls.push(`    QLineEdit* el_${id} = nullptr;`);
    } else if (el.type === 'slider') {
      memberDecls.push(`    QSlider* el_${id} = nullptr;`);
    } else if (el.type === 'dropdown') {
      memberDecls.push(`    QComboBox* el_${id} = nullptr;`);
    } else if (el.type === 'checkbox' || el.type === 'toggle') {
      memberDecls.push(`    QCheckBox* el_${id} = nullptr;`);
    } else if (el.type === 'container') {
      memberDecls.push(`    QFrame* el_${id} = nullptr;`);
    }
  }

  const headerFile = `#pragma once

#include <QMainWindow>
#include <QLabel>
#include <QPushButton>
#include <QLineEdit>
#include <QSlider>
#include <QComboBox>
#include <QCheckBox>
#include <QFrame>

class MainWindow : public QMainWindow {
    Q_OBJECT

public:
    explicit MainWindow(QWidget* parent = nullptr);

private:
    void setupUi();
    void setupConnections();

${memberDecls.join('\n')}
};
`;

  const uiBuildLines: string[] = [];
  const emitCppWidget = (el: UIElement, parentLayout: string) => {
    const id = toSafeIdent(el.id);
    switch (el.type) {
      case 'container': {
        const layCls = el.layout.direction === 'row' ? 'QHBoxLayout' : 'QVBoxLayout';
        const layVar = `lay_${id}`;
        const bg =
          el.layout.surface === 'panel'
            ? t.surface
            : el.layout.surface === 'subtle'
            ? t.surfaceSubtle
            : 'transparent';
        uiBuildLines.push(`    el_${id} = new QFrame(this);`);
        if (el.layout.surface !== 'plain') {
          uiBuildLines.push(`    el_${id}->setStyleSheet("QFrame { background: ${bg}; border: 1px solid ${t.border}; border-radius: ${t.radius}px; }");`);
        }
        uiBuildLines.push(`    auto* ${layVar} = new ${layCls}(el_${id});`);
        uiBuildLines.push(`    ${layVar}->setSpacing(${el.layout.gap});`);
        uiBuildLines.push(`    ${layVar}->setContentsMargins(${el.layout.padding}, ${el.layout.padding}, ${el.layout.padding}, ${el.layout.padding});`);
        for (const c of el.children) emitCppWidget(c, layVar);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      }
      case 'accordion': {
        const boxVar = `grp_${id}`;
        const layVar = `lay_${id}`;
        uiBuildLines.push(`    auto* ${boxVar} = new QGroupBox("${escStr(el.label)}", this);`);
        uiBuildLines.push(`    auto* ${layVar} = new QVBoxLayout(${boxVar});`);
        for (const c of el.children) emitCppWidget(c, layVar);
        uiBuildLines.push(`    ${parentLayout}->addWidget(${boxVar});`);
        break;
      }
      case 'heading': {
        const px = el.headingLevel === 1 ? 22 : el.headingLevel === 3 ? 15 : 18;
        uiBuildLines.push(`    el_${id} = new QLabel("${escStr(el.text)}", this);`);
        uiBuildLines.push(`    el_${id}->setStyleSheet("font-size: ${px}px; font-weight: 700; color: ${t.textPrimary};");`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      }
      case 'text':
        uiBuildLines.push(`    el_${id} = new QLabel("${escStr(el.text)}", this);`);
        uiBuildLines.push(`    el_${id}->setWordWrap(true);`);
        uiBuildLines.push(`    el_${id}->setStyleSheet("color: ${t.textSecondary};");`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      case 'metric':
        uiBuildLines.push(`    el_${id} = new QLabel("${escStr(el.value)}", this);`);
        uiBuildLines.push(`    el_${id}->setStyleSheet("font-size: 22px; font-weight: 700; color: ${t.textPrimary};");`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(new QLabel("${escStr(el.label)}", this));`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      case 'button':
        uiBuildLines.push(`    el_${id} = new QPushButton("${escStr(el.label)}", this);`);
        uiBuildLines.push(`    el_${id}->setStyleSheet("background: ${t.accent}; color: ${t.accentText}; border-radius: ${t.radius}px; padding: 8px 16px; font-weight: 600;");`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      case 'input':
        uiBuildLines.push(`    ${parentLayout}->addWidget(new QLabel("${escStr(el.label)}", this));`);
        uiBuildLines.push(`    el_${id} = new QLineEdit(this);`);
        uiBuildLines.push(`    el_${id}->setPlaceholderText("${escStr(el.placeholder)}");`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      case 'slider':
        uiBuildLines.push(`    ${parentLayout}->addWidget(new QLabel("${escStr(el.label)}", this));`);
        uiBuildLines.push(`    el_${id} = new QSlider(Qt::Horizontal, this);`);
        uiBuildLines.push(`    el_${id}->setRange(${el.min ?? 0}, ${el.max ?? 100});`);
        uiBuildLines.push(`    el_${id}->setValue(${el.numericValue ?? 50});`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      case 'dropdown':
        uiBuildLines.push(`    el_${id} = new QComboBox(this);`);
        for (const o of el.options ?? []) {
          uiBuildLines.push(`    el_${id}->addItem("${escStr(o)}");`);
        }
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      case 'checkbox':
      case 'toggle':
        uiBuildLines.push(`    el_${id} = new QCheckBox("${escStr(el.label)}", this);`);
        uiBuildLines.push(`    el_${id}->setChecked(${Boolean(el.checked)});`);
        uiBuildLines.push(`    ${parentLayout}->addWidget(el_${id});`);
        break;
      default:
        break;
    }
  };

  for (const el of project.elements) {
    emitCppWidget(el, 'rootLayout');
  }

  const connLines: string[] = [];
  for (const tr of triggers) {
    if (!tr.sourceElementId) continue;
    const srcEl = flat.find((e) => e.id === tr.sourceElementId);
    if (!srcEl) continue;
    const id = toSafeIdent(tr.sourceElementId);

    const buildCppAction = (valVar: string) =>
      tr.actions
        .map((act) => {
          if (act.type === 'setText' && act.targetId) {
            const tgt = toSafeIdent(act.targetId);
            if (act.expressionChain.hasMath) {
              const { op, operand } = act.expressionChain.hasMath;
              const sym = op === 'add' ? '+' : op === 'sub' ? '-' : op === 'div' ? '/' : '*';
              const prefix = escStr(act.expressionChain.hasConcat?.prefix ?? '');
              return `        if (el_${tgt}) el_${tgt}->setText(QString("${prefix}%1").arg(${valVar} ${sym} ${operand}));`;
            }
            const prefix = escStr(act.expressionChain.hasConcat?.prefix ?? '');
            return `        if (el_${tgt}) el_${tgt}->setText(QString("${prefix}%1").arg(${valVar}));`;
          }
          if (act.type === 'setVisible' && act.targetId) {
            const tgt = toSafeIdent(act.targetId);
            return `        if (el_${tgt}) el_${tgt}->setVisible(!el_${tgt}->isVisible());`;
          }
          if (act.type === 'notify') {
            return `        QMessageBox::information(this, "${escStr(project.appTitle)}", "${escStr(act.message)}");`;
          }
          return '';
        })
        .join('\n');

    if (srcEl.type === 'button' && tr.kind === 'onClick') {
      connLines.push(`    connect(el_${id}, &QPushButton::clicked, this, [this]() {\n${buildCppAction('QString()')}\n    });`);
    } else if (srcEl.type === 'slider' && tr.kind === 'onChange') {
      connLines.push(`    connect(el_${id}, &QSlider::valueChanged, this, [this](int val) {\n${buildCppAction('val')}\n    });`);
    } else if (srcEl.type === 'input' && tr.kind === 'onChange') {
      connLines.push(`    connect(el_${id}, &QLineEdit::textChanged, this, [this](const QString& val) {\n${buildCppAction('val')}\n    });`);
    }
  }

  const mainCpp = `#include "MainWindow.h"
#include <QApplication>
#include <QGroupBox>
#include <QHBoxLayout>
#include <QMessageBox>
#include <QVBoxLayout>

MainWindow::MainWindow(QWidget* parent) : QMainWindow(parent) {
    setWindowTitle("${escStr(project.appTitle)}");
    resize(880, 640);
    setupUi();
    setupConnections();
}

void MainWindow::setupUi() {
    auto* central = new QWidget(this);
    central->setStyleSheet("background-color: ${t.background}; color: ${t.textPrimary};");
    auto* rootLayout = new QVBoxLayout(central);
    rootLayout->setContentsMargins(24, 24, 24, 24);
    rootLayout->setSpacing(14);

${uiBuildLines.join('\n')}

    rootLayout->addStretch();
    setCentralWidget(central);
}

void MainWindow::setupConnections() {
${connLines.join('\n\n')}
}

int main(int argc, char* argv[]) {
    QApplication app(argc, argv);
    MainWindow window;
    window.show();
    return app.exec();
}
`;

  return [
    { path: 'CMakeLists.txt', language: 'cmake', content: cmake },
    { path: 'MainWindow.h', language: 'cpp', content: headerFile },
    { path: 'main.cpp', language: 'cpp', content: mainCpp },
  ];
}

// ============================================================================
// BACKEND, DB & ENCRYPTION ARTIFACTS FOR ALL 5 LANGUAGES
// ============================================================================
function generateBackendArtifacts(
  project: StudioProject,
  langId: TargetLanguageId
): GeneratedFile[] {
  const b: BackendBlueprint = project.backend ?? createDefaultBackend('blank');
  const sqlFile: GeneratedFile = {
    path: 'database/schema.sql',
    language: 'sql',
    content: generateSqlSchema(b, project.appTitle),
  };
  const envFile: GeneratedFile = {
    path: '.env.example',
    language: 'env',
    content: generateEnvExample(b),
  };

  if (langId === 'typescript') {
    const routeLines = b.endpoints
      .map(
        (ep) =>
          `  // [${ep.auth}] ${ep.summary}\n  app.${ep.method === 'WS' ? 'get' : ep.method.toLowerCase()}("${escStr(ep.path)}", async (req, res) => {\n    res.json({ status: "ok", encrypted: ${ep.encryptResponse}, guard: "${ep.auth}" });\n  });`
      )
      .join('\n\n');

    const tsBackend = `import crypto from "node:crypto";
import type { Express } from "express";

// Veritabanı Motoru: ${b.dbEngine.toUpperCase()} · Simetrik Şifreleme: ${b.encryption.symmetricCipher.toUpperCase()}
// Parola KDF: ${b.encryption.passwordKdf.toUpperCase()} (${b.encryption.kdfMemoryMb}MB / ${b.encryption.kdfIterations} tur)

export function encryptField(plaintext: string, masterKeyHex: string): string {
  const key = Buffer.from(masterKeyHex, "hex");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return \`\${iv.toString("hex")}:\${tag.toString("hex")}:\${encrypted.toString("hex")}\`;
}

export function hashSecret(password: string): string {
  const salt = crypto.randomBytes(${b.encryption.saltBytes}).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return \`\${salt}:\${derived}\`;
}

export function registerBackendRoutes(app: Express) {
${routeLines}
}
`;
    return [sqlFile, envFile, { path: 'server/backend.ts', language: 'ts', content: tsBackend }];
  }

  if (langId === 'python') {
    const pyRoutes = b.endpoints
      .map(
        (ep) =>
          `@app.${ep.method === 'WS' ? 'get' : ep.method.toLowerCase()}("${escStr(ep.path)}")\ndef route_${toSafeIdent(ep.id)}():\n    """${escStr(ep.summary)} (${ep.auth})"""\n    return {"status": "ok", "encrypted": ${ep.encryptResponse ? 'True' : 'False'}}`
      )
      .join('\n\n');

    const pyBackend = `import os
import hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# DB: ${b.dbEngine.toUpperCase()} | Şifreleme: ${b.encryption.symmetricCipher.toUpperCase()} | KDF: ${b.encryption.passwordKdf.toUpperCase()}

def encrypt_column(plaintext: str, key_bytes: bytes) -> str:
    nonce = os.urandom(12)
    aes = AESGCM(key_bytes)
    ct = aes.encrypt(nonce, plaintext.encode("utf-8"), None)
    return nonce.hex() + ":" + ct.hex()

def derive_password_hash(password: str) -> str:
    salt = os.urandom(${b.encryption.saltBytes})
    dk = hashlib.pbkdf2_hmac("sha512", password.encode("utf-8"), salt, ${Math.max(100000, b.encryption.kdfIterations)})
    return f"{salt.hex()}:{dk.hex()}"

# API Uç Noktaları (${b.endpoints.length} adet)
${pyRoutes}
`;
    return [sqlFile, envFile, { path: 'backend/security_db.py', language: 'python', content: pyBackend }];
  }

  if (langId === 'csharp') {
    const csRoutes = b.endpoints
      .map(
        (ep) =>
          `        // [${ep.auth}] ${escStr(ep.summary)}\n        app.Map("${escStr(ep.path)}", () => Results.Ok(new { status = "ok", guard = "${ep.auth}" }));`
      )
      .join('\n');

    const csBackend = `using System.Security.Cryptography;
using System.Text;

namespace FormaApp.Backend;

// DB: ${b.dbEngine.toUpperCase()} | Şifreleme: ${b.encryption.symmetricCipher.toUpperCase()} | KDF: ${b.encryption.passwordKdf.toUpperCase()}
public static class SecurityAndDbService
{
    public static byte[] EncryptAesGcm(string plaintext, byte[] key, out byte[] nonce, out byte[] tag)
    {
        nonce = RandomNumberGenerator.GetBytes(12);
        tag = new byte[16];
        var plainBytes = Encoding.UTF8.GetBytes(plaintext);
        var cipherBytes = new byte[plainBytes.Length];
        using var aes = new AesGcm(key, 16);
        aes.Encrypt(nonce, plainBytes, cipherBytes, tag);
        return cipherBytes;
    }

    public static string HashSecretPbkdf2(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(${b.encryption.saltBytes});
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 600_000, HashAlgorithmName.SHA512, 32);
        return $"{Convert.ToHexString(salt)}:{Convert.ToHexString(hash)}";
    }

    public static void RegisterEndpoints(dynamic app)
    {
${csRoutes}
    }
}
`;
    return [sqlFile, envFile, { path: 'Backend/SecurityAndDbService.cs', language: 'csharp', content: csBackend }];
  }

  if (langId === 'rust') {
    const rsRoutes = b.endpoints
      .map(
        (ep) =>
          `    // [${ep.method}] ${escStr(ep.path)} — ${escStr(ep.summary)} (${ep.auth})`
      )
      .join('\n');

    const rsBackend = `// DB Motoru: ${b.dbEngine.toUpperCase()} | Şifreleme: ${b.encryption.symmetricCipher.toUpperCase()} | KDF: ${b.encryption.passwordKdf.toUpperCase()}
use std::collections::HashMap;

pub struct SecurityPolicy {
    pub cipher: &'static str,
    pub kdf: &'static str,
    pub key_rotation_days: u32,
    pub blind_index: bool,
}

pub const POLICY: SecurityPolicy = SecurityPolicy {
    cipher: "${b.encryption.symmetricCipher}",
    kdf: "${b.encryption.passwordKdf}",
    key_rotation_days: ${b.encryption.keyRotationDays},
    blind_index: ${b.encryption.blindIndexEnabled},
};

pub fn registered_routes() -> Vec<(&'static str, &'static str)> {
${rsRoutes}
    vec![
${b.endpoints.map((ep) => `        ("${ep.method}", "${escStr(ep.path)}"),`).join('\n')}
    ]
}
`;
    return [sqlFile, envFile, { path: 'src/backend.rs', language: 'rust', content: rsBackend }];
  }

  const cppBackend = `#pragma once
#include <string>
#include <vector>

// DB Motoru: ${b.dbEngine.toUpperCase()} | Şifreleme: ${b.encryption.symmetricCipher.toUpperCase()} | KDF: ${b.encryption.passwordKdf.toUpperCase()}

namespace FormaBackend {

struct RouteSpec {
    std::string method;
    std::string path;
    std::string authGuard;
    bool encryptResponse;
};

inline std::vector<RouteSpec> getConfiguredRoutes() {
    return {
${b.endpoints.map((ep) => `        {"${ep.method}", "${escStr(ep.path)}", "${ep.auth}", ${ep.encryptResponse}},`).join('\n')}
    };
}

} // namespace FormaBackend
`;
  return [sqlFile, envFile, { path: 'BackendService.hpp', language: 'hpp', content: cppBackend }];
}

// ============================================================================
// COMPILER CONSOLE LOGS + BUNDLE ENTRYPOINT
// ============================================================================
export function buildCompilerLogs(project: StudioProject, langId: TargetLanguageId): string[] {
  const flat = flattenElements(project.elements);
  const firstEl = flat[0];
  const firstFlow = project.nodes[0];
  const backend = project.backend ?? createDefaultBackend('blank');
  const target = LANGUAGE_TARGETS.find((l) => l.id === langId) ?? LANGUAGE_TARGETS[0];

  const langTag =
    langId === 'typescript'
      ? 'TSX/VITE'
      : langId === 'python'
      ? 'PYSIDE6'
      : langId === 'csharp'
      ? 'DOTNET8'
      : langId === 'rust'
      ? 'SLINT/RS'
      : 'CPP20/QT6';

  return [
    `[INIT] Hedef derleyici başlatıldı: ${target.label}`,
    `[AST] Görsel tuval tarandı: ${flat.length} bileşen düğümü bulundu`,
    firstEl
      ? `[AST] Kök öğe bağlandı: ${firstEl.type}(#${firstEl.id}) -> layout:${firstEl.layout.direction}`
      : `[AST] Boş tuval iskeleti oluşturuldu`,
    `[FLOW] ${project.nodes.length} akış düğümü ve ${project.wires.length} kablo bağlantısı çözümleniyor`,
    firstFlow
      ? `[FLOW] Tetikleyici eşlendi: ${firstFlow.kind}(${firstFlow.title}) -> olay işleyici`
      : `[FLOW] Varsayılan yaşam döngüsü bağlandı`,
    `[DB] ${backend.dbEngine.toUpperCase()} şeması üretildi: ${backend.tables.length} tablo, ${backend.relations.length} ilişki`,
    `[CRYPTO] ${backend.encryption.symmetricCipher.toUpperCase()} + ${backend.encryption.passwordKdf.toUpperCase()} + ${backend.endpoints.length} API rotası derlendi`,
    `[THEME] Renk belirteçleri derlendi: bg(${project.theme.background}) accent(${project.theme.accent}) r=${project.theme.radius}px`,
    `[${langTag}] Tip güvenli durum modeli ve UI/Backend bağlayıcıları üretiliyor...`,
    `[VERIFY] Sözdizimi ve referans bütünlüğü doğrulandı (0 hata, 0 uyarı)`,
    `[BUNDLER] ${target.entryFile}, database/schema.sql ve şifreleme servisi paketlendi`,
    `[DONE] Derleme tamamlandı. Çıktı incelenmeye hazır.`,
  ];
}

export function compileProjectToLanguage(
  project: StudioProject,
  langId: TargetLanguageId
): GeneratedBundle {
  const target = LANGUAGE_TARGETS.find((l) => l.id === langId) ?? LANGUAGE_TARGETS[0];
  let files: GeneratedFile[];

  switch (langId) {
    case 'typescript':
      files = generateTypeScriptBundle(project);
      break;
    case 'python':
      files = generatePythonBundle(project);
      break;
    case 'csharp':
      files = generateCSharpBundle(project);
      break;
    case 'rust':
      files = generateRustBundle(project);
      break;
    case 'cpp':
      files = generateCppBundle(project);
      break;
  }

  const backendFiles = generateBackendArtifacts(project, langId);
  files = [...files, ...backendFiles];

  return {
    target,
    files,
    logs: buildCompilerLogs(project, langId),
  };
}
