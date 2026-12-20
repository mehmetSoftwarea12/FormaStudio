import { FlowNode, FlowNodeKind, FlowPort, FlowWire, UIElement } from '../types/studio';

export function getNodePorts(kind: FlowNodeKind): { inputs: FlowPort[]; outputs: FlowPort[] } {
  switch (kind) {
    case 'onInit':
      return {
        inputs: [],
        outputs: [{ id: 'exec_out', label: 'Başlat', kind: 'exec', direction: 'out' }],
      };
    case 'onClick':
      return {
        inputs: [],
        outputs: [{ id: 'exec_out', label: 'Tetikle', kind: 'exec', direction: 'out' }],
      };
    case 'onChange':
      return {
        inputs: [],
        outputs: [
          { id: 'exec_out', label: 'Tetikle', kind: 'exec', direction: 'out' },
          { id: 'value_out', label: 'Yeni Değer', kind: 'data', direction: 'out' },
        ],
      };
    case 'branch':
      return {
        inputs: [
          { id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' },
          { id: 'val_in', label: 'Değer', kind: 'data', direction: 'in' },
        ],
        outputs: [
          { id: 'true_out', label: 'Doğru', kind: 'exec', direction: 'out' },
          { id: 'false_out', label: 'Yanlış', kind: 'exec', direction: 'out' },
        ],
      };
    case 'delay':
      return {
        inputs: [{ id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' }],
        outputs: [{ id: 'exec_out', label: 'Sonra', kind: 'exec', direction: 'out' }],
      };
    case 'setText':
      return {
        inputs: [
          { id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' },
          { id: 'text_in', label: 'Metin', kind: 'data', direction: 'in' },
        ],
        outputs: [{ id: 'exec_out', label: 'Sonraki', kind: 'exec', direction: 'out' }],
      };
    case 'setVisible':
      return {
        inputs: [{ id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' }],
        outputs: [{ id: 'exec_out', label: 'Sonraki', kind: 'exec', direction: 'out' }],
      };
    case 'playAnimation':
      return {
        inputs: [{ id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' }],
        outputs: [{ id: 'exec_out', label: 'Sonraki', kind: 'exec', direction: 'out' }],
      };
    case 'counter':
      return {
        inputs: [{ id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' }],
        outputs: [
          { id: 'exec_out', label: 'Sonraki', kind: 'exec', direction: 'out' },
          { id: 'value_out', label: 'Yeni Sayı', kind: 'data', direction: 'out' },
        ],
      };
    case 'notify':
      return {
        inputs: [
          { id: 'exec_in', label: 'Giriş', kind: 'exec', direction: 'in' },
          { id: 'msg_in', label: 'Mesaj', kind: 'data', direction: 'in' },
        ],
        outputs: [{ id: 'exec_out', label: 'Sonraki', kind: 'exec', direction: 'out' }],
      };
    case 'getValue':
      return {
        inputs: [],
        outputs: [{ id: 'value_out', label: 'Değer', kind: 'data', direction: 'out' }],
      };
    case 'concat':
      return {
        inputs: [
          { id: 'a_in', label: 'A', kind: 'data', direction: 'in' },
          { id: 'b_in', label: 'B', kind: 'data', direction: 'in' },
        ],
        outputs: [{ id: 'result_out', label: 'Sonuç', kind: 'data', direction: 'out' }],
      };
    case 'math':
      return {
        inputs: [{ id: 'a_in', label: 'Sayı', kind: 'data', direction: 'in' }],
        outputs: [{ id: 'result_out', label: 'Sonuç', kind: 'data', direction: 'out' }],
      };
  }
}

export function isContainerType(type: UIElement['type']): boolean {
  return type === 'container' || type === 'grid' || type === 'accordion' || type === 'tabs';
}

export function flattenElements(elements: UIElement[]): UIElement[] {
  const result: UIElement[] = [];
  for (const el of elements) {
    result.push(el);
    if (el.children.length > 0) {
      result.push(...flattenElements(el.children));
    }
  }
  return result;
}

export function findElementById(elements: UIElement[], id: string): UIElement | null {
  for (const el of elements) {
    if (el.id === id) return el;
    const found = findElementById(el.children, id);
    if (found) return found;
  }
  return null;
}

export function updateElementTree(
  elements: UIElement[],
  id: string,
  updater: (el: UIElement) => UIElement
): UIElement[] {
  return elements.map((el) => {
    if (el.id === id) {
      return updater(el);
    }
    if (el.children.length > 0) {
      return { ...el, children: updateElementTree(el.children, id, updater) };
    }
    return el;
  });
}

export function deleteElementFromTree(elements: UIElement[], id: string): UIElement[] {
  return elements
    .filter((el) => el.id !== id)
    .map((el) => ({
      ...el,
      children: deleteElementFromTree(el.children, id),
    }));
}

export function insertElementIntoTree(
  elements: UIElement[],
  newElement: UIElement,
  targetContainerId?: string | null
): UIElement[] {
  if (!targetContainerId) {
    return [...elements, newElement];
  }
  return elements.map((el) => {
    if (el.id === targetContainerId && isContainerType(el.type)) {
      return { ...el, children: [...el.children, newElement] };
    }
    if (el.children.length > 0) {
      return { ...el, children: insertElementIntoTree(el.children, newElement, targetContainerId) };
    }
    return el;
  });
}

export function moveElementInTree(
  elements: UIElement[],
  id: string,
  direction: 'up' | 'down'
): UIElement[] {
  const idx = elements.findIndex((el) => el.id === id);
  if (idx !== -1) {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= elements.length) return elements;
    const copy = [...elements];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    return copy;
  }
  return elements.map((el) => ({
    ...el,
    children: moveElementInTree(el.children, id, direction),
  }));
}

export function cloneElementWithNewIds(el: UIElement): UIElement {
  const rand = Math.random().toString(36).slice(2, 6);
  return {
    ...el,
    id: `${el.type.slice(0, 3)}_${rand}`,
    name: `${el.name} Kopya`,
    children: el.children.map(cloneElementWithNewIds),
  };
}

export function wrapElementsInContainer(
  elements: UIElement[],
  selectedIds: string[]
): { nextElements: UIElement[]; newContainerId: string } {
  const selectedSet = new Set(selectedIds);
  const picked: UIElement[] = [];

  const stripPicked = (list: UIElement[]): UIElement[] => {
    const kept: UIElement[] = [];
    for (const item of list) {
      if (selectedSet.has(item.id)) {
        picked.push(item);
      } else {
        kept.push({ ...item, children: stripPicked(item.children) });
      }
    }
    return kept;
  };

  const remaining = stripPicked(elements);
  const newId = `con_${Math.random().toString(36).slice(2, 6)}`;
  const groupContainer: UIElement = {
    id: newId,
    type: 'container',
    name: 'Grup Kapsayıcı',
    visible: true,
    layout: {
      direction: 'col',
      gap: 12,
      padding: 16,
      align: 'stretch',
      justify: 'start',
      surface: 'panel',
      width: 'full',
    },
    children: picked,
  };

  return {
    nextElements: [...remaining, groupContainer],
    newContainerId: newId,
  };
}

export interface FlowExecutionContext {
  elements: UIElement[];
  nodes: FlowNode[];
  wires: FlowWire[];
  triggerKind: 'onInit' | 'onClick' | 'onChange';
  sourceElementId?: string;
  eventValue?: string;
}

export interface FlowExecutionResult {
  updatedElements: UIElement[];
  notifications: string[];
  activatedNodeIds: string[];
  triggeredAnimationElementIds: string[];
}

export function executeFlowGraph(ctx: FlowExecutionContext): FlowExecutionResult {
  let currentElements = ctx.elements;
  const notifications: string[] = [];
  const activatedNodeIds: string[] = [];
  const triggeredAnimationElementIds: string[] = [];

  const evalDataPort = (
    nodeId: string,
    portId: string,
    eventData: string | undefined,
    visited: Set<string>
  ): string => {
    const key = `${nodeId}:${portId}`;
    if (visited.has(key)) return '';
    visited.add(key);

    const incomingWire = ctx.wires.find((w) => w.toNodeId === nodeId && w.toPortId === portId);
    if (!incomingWire) return '';

    const srcNode = ctx.nodes.find((n) => n.id === incomingWire.fromNodeId);
    if (!srcNode) return '';

    activatedNodeIds.push(srcNode.id);

    if (srcNode.kind === 'onChange') {
      return eventData ?? '';
    }

    if (srcNode.kind === 'getValue' || srcNode.kind === 'counter') {
      const target = srcNode.config.elementId
        ? findElementById(currentElements, srcNode.config.elementId)
        : null;
      if (!target) return '';
      if (target.type === 'slider' || target.type === 'progress') return String(target.numericValue ?? 0);
      if (target.type === 'checkbox' || target.type === 'toggle') return target.checked ? 'Evet' : 'Hayır';
      return target.value ?? target.text ?? target.label ?? '';
    }

    if (srcNode.kind === 'math') {
      const rawA = evalDataPort(srcNode.id, 'a_in', eventData, visited);
      const normalized = rawA.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
      const numA = parseFloat(normalized) || 0;
      const op = srcNode.config.mathOp ?? 'mul';
      const operand = srcNode.config.operand ?? 1;
      let res = numA;
      if (op === 'add') res = numA + operand;
      if (op === 'sub') res = numA - operand;
      if (op === 'mul') res = numA * operand;
      if (op === 'div') res = operand !== 0 ? numA / operand : 0;
      return Number.isInteger(res) ? res.toLocaleString('tr-TR') : res.toFixed(2);
    }

    if (srcNode.kind === 'concat') {
      const a = evalDataPort(srcNode.id, 'a_in', eventData, visited);
      const b = evalDataPort(srcNode.id, 'b_in', eventData, visited);
      const prefix = srcNode.config.prefix ?? '';
      const suffix = srcNode.config.suffix ?? '';
      return `${prefix}${a}${b}${suffix}`;
    }

    return '';
  };

  const runExecChain = (node: FlowNode, outPortId: string, eventData: string | undefined, depth = 0) => {
    if (depth > 25) return;
    activatedNodeIds.push(node.id);

    const outgoingWires = ctx.wires.filter(
      (w) => w.fromNodeId === node.id && w.fromPortId === outPortId
    );

    for (const wire of outgoingWires) {
      const nextNode = ctx.nodes.find((n) => n.id === wire.toNodeId);
      if (!nextNode) continue;
      activatedNodeIds.push(nextNode.id);

      if (nextNode.kind === 'setText') {
        const dataVal = evalDataPort(nextNode.id, 'text_in', eventData, new Set());
        const template = nextNode.config.template || '{value}';
        const finalStr = template.includes('{value}')
          ? template.replace('{value}', dataVal || eventData || '')
          : dataVal || template;
        if (nextNode.config.elementId) {
          currentElements = updateElementTree(currentElements, nextNode.config.elementId, (el) => {
            if (el.type === 'metric') return { ...el, value: finalStr };
            if (el.type === 'button') return { ...el, label: finalStr };
            if (el.type === 'input' || el.type === 'textarea') return { ...el, value: finalStr };
            return { ...el, text: finalStr };
          });
        }
        runExecChain(nextNode, 'exec_out', eventData, depth + 1);
      } else if (nextNode.kind === 'setVisible') {
        if (nextNode.config.elementId) {
          const mode = nextNode.config.visibilityMode ?? 'toggle';
          currentElements = updateElementTree(currentElements, nextNode.config.elementId, (el) => ({
            ...el,
            visible: mode === 'show' ? true : mode === 'hide' ? false : !el.visible,
          }));
        }
        runExecChain(nextNode, 'exec_out', eventData, depth + 1);
      } else if (nextNode.kind === 'playAnimation') {
        if (nextNode.config.elementId) {
          triggeredAnimationElementIds.push(nextNode.config.elementId);
        }
        runExecChain(nextNode, 'exec_out', eventData, depth + 1);
      } else if (nextNode.kind === 'counter') {
        const step = nextNode.config.counterStep ?? 1;
        let nextValStr = String(step);
        if (nextNode.config.elementId) {
          currentElements = updateElementTree(currentElements, nextNode.config.elementId, (el) => {
            if (el.type === 'progress' || el.type === 'slider') {
              const nv = Math.min(el.max ?? 100, Math.max(el.min ?? 0, (el.numericValue ?? 0) + step));
              nextValStr = String(nv);
              return { ...el, numericValue: nv };
            }
            const curNum = parseFloat((el.value ?? el.text ?? '0').replace(/[^\d.-]/g, '')) || 0;
            const nv = curNum + step;
            nextValStr = String(nv);
            if (el.type === 'metric') return { ...el, value: nextValStr };
            return { ...el, text: nextValStr };
          });
        }
        runExecChain(nextNode, 'exec_out', nextValStr, depth + 1);
      } else if (nextNode.kind === 'delay') {
        runExecChain(nextNode, 'exec_out', eventData, depth + 1);
      } else if (nextNode.kind === 'notify') {
        const dynamicMsg = evalDataPort(nextNode.id, 'msg_in', eventData, new Set());
        const msg = dynamicMsg || nextNode.config.message || 'Eylem başarıyla tamamlandı.';
        notifications.push(msg);
        runExecChain(nextNode, 'exec_out', eventData, depth + 1);
      } else if (nextNode.kind === 'branch') {
        const val = evalDataPort(nextNode.id, 'val_in', eventData, new Set()) || eventData || '';
        const cmp = nextNode.config.compareValue ?? '';
        const op = nextNode.config.operator ?? 'equals';
        let pass = false;
        if (op === 'equals') pass = val.trim() === cmp.trim();
        if (op === 'contains') pass = val.toLowerCase().includes(cmp.toLowerCase());
        if (op === 'gt') pass = (parseFloat(val) || 0) > (parseFloat(cmp) || 0);
        if (op === 'lt') pass = (parseFloat(val) || 0) < (parseFloat(cmp) || 0);
        runExecChain(nextNode, pass ? 'true_out' : 'false_out', eventData, depth + 1);
      }
    }
  };

  const matchingTriggers = ctx.nodes.filter((n) => {
    if (n.kind !== ctx.triggerKind) return false;
    if (ctx.triggerKind === 'onInit') return true;
    return n.config.elementId === ctx.sourceElementId;
  });

  for (const trigger of matchingTriggers) {
    runExecChain(trigger, 'exec_out', ctx.eventValue, 0);
  }

  return {
    updatedElements: currentElements,
    notifications,
    activatedNodeIds: Array.from(new Set(activatedNodeIds)),
    triggeredAnimationElementIds: Array.from(new Set(triggeredAnimationElementIds)),
  };
}
