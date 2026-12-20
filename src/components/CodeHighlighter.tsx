import React from 'react';
import { GeneratedFile } from '../types/compiler';

interface CodeHighlighterProps {
  code: string;
  language: GeneratedFile['language'];
}

const KEYWORD_MAP: Record<string, Set<string>> = {
  common: new Set([
    'import', 'from', 'export', 'default', 'const', 'let', 'var', 'function', 'return',
    'if', 'else', 'for', 'while', 'true', 'false', 'null', 'undefined', 'new', 'type', 'interface',
    'class', 'public', 'private', 'protected', 'void', 'async', 'await', 'using', 'namespace',
    'partial', 'string', 'int', 'double', 'bool', 'def', 'self', 'None', 'True', 'False',
    'fn', 'pub', 'mod', 'use', 'struct', 'impl', 'mut', 'match', 'in', 'component', 'property',
    'callback', 'inherits', 'auto', 'nullptr', 'override', 'explicit', 'include',
    'cmake_minimum_required', 'project', 'set', 'find_package', 'add_executable', 'target_link_libraries',
    'CREATE', 'TABLE', 'IF', 'NOT', 'EXISTS', 'PRIMARY', 'KEY', 'UNIQUE', 'NULL', 'DEFAULT',
    'REFERENCES', 'ON', 'DELETE', 'CASCADE', 'SET', 'INDEX', 'ALTER', 'ADD', 'CONSTRAINT',
    'SELECT', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'WHERE', 'UUID', 'VARCHAR', 'TEXT',
    'INTEGER', 'BOOLEAN', 'TIMESTAMP', 'JSONB', 'BYTEA', 'SERIAL', 'CHECK', 'FOREIGN',
  ]),
};

function tokenizeLine(line: string, language: GeneratedFile['language']): React.ReactNode[] {
  if (!line) return [' '];

  // Full-line comments
  const trimmed = line.trimStart();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('<!--')
  ) {
    return [
      <span key="c" className="text-slate-500 italic">
        {line}
      </span>,
    ];
  }

  // XML/AXAML tag highlighting
  if (language === 'xml') {
    const parts = line.split(/(<\/?[A-Za-z0-9_.:-]+|\s[A-Za-z0-9_.:-]+=|".*?"|\/?>)/g);
    return parts.map((part, idx) => {
      if (!part) return null;
      if (part.startsWith('<') || part === '>' || part === '/>') {
        return (
          <span key={idx} className="text-sky-400">
            {part}
          </span>
        );
      }
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-emerald-400">
            {part}
          </span>
        );
      }
      if (part.endsWith('=')) {
        return (
          <span key={idx} className="text-amber-300">
            {part}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  }

  // General tokenizer for code, CSS/QSS, TOML, JSON
  const regex = /("(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\/\/.*$|#[0-9A-Fa-f]{3,8}\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const tokens: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let cls = 'text-slate-200';

    if (token.startsWith('//')) {
      cls = 'text-slate-500 italic';
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
      cls = 'text-emerald-400';
    } else if (token.startsWith('#') && /^#[0-9A-Fa-f]{3,8}$/.test(token)) {
      cls = 'text-pink-400';
    } else if (/^\d/.test(token)) {
      cls = 'text-amber-300';
    } else if (KEYWORD_MAP.common.has(token)) {
      cls = 'text-blue-400 font-medium';
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
      cls = 'text-cyan-300';
    }

    tokens.push(
      <span key={keyIdx++} className={cls}>
        {token}
      </span>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }

  return tokens;
}

export const CodeHighlighter: React.FC<CodeHighlighterProps> = ({ code, language }) => {
  const lines = React.useMemo(() => code.split('\n'), [code]);

  return (
    <div className="font-mono text-[12px] leading-[1.65] select-text">
      <table className="w-full border-collapse">
        <tbody>
          {lines.map((line, idx) => (
            <tr key={idx} className="hover:bg-white/[0.03]">
              <td className="w-11 pr-4 pl-4 py-0 text-right text-slate-600 select-none tabular-nums align-top text-[11px]">
                {idx + 1}
              </td>
              <td className="pr-6 py-0 whitespace-pre text-slate-200">
                {tokenizeLine(line, language)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
