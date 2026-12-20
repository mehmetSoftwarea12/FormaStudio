import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  Database,
  FileCode2,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Table2,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  ApiEndpoint,
  BackendBlueprint,
  DbField,
  DbFieldType,
  DbRelation,
  DbTable,
  EndpointAuthGuard,
  HttpMethod,
} from '../types/studio';
import {
  ASYMMETRIC_ALGOS,
  DB_ENGINES,
  HASH_INTEGRITIES,
  PASSWORD_KDFS,
  SYMMETRIC_CIPHERS,
  TRANSPORT_SECURITIES,
  generateEnvExample,
  generateSqlSchema,
} from '../utils/backendSql';
import { CodeHighlighter } from './CodeHighlighter';

interface BackendDesignerProps {
  appTitle: string;
  backend: BackendBlueprint;
  onChange: (updater: (prev: BackendBlueprint) => BackendBlueprint) => void;
  onOpenExport: () => void;
}

type BackendSubTab = 'db' | 'crypto' | 'api' | 'security';
type LiveCryptoMode = 'aes-gcm' | 'rsa-oaep' | 'pbkdf2' | 'hmac' | 'sha256';

const FIELD_TYPES: { id: DbFieldType; label: string }[] = [
  { id: 'uuid', label: 'UUID' },
  { id: 'string', label: 'Metin (VARCHAR)' },
  { id: 'text', label: 'Uzun Metin (TEXT)' },
  { id: 'int', label: 'Tam Sayı (INT)' },
  { id: 'float', label: 'Ondalık (FLOAT)' },
  { id: 'boolean', label: 'Mantıksal (BOOL)' },
  { id: 'datetime', label: 'Tarih/Saat' },
  { id: 'json', label: 'JSON / JSONB' },
  { id: 'encrypted_text', label: 'Şifreli Metin' },
  { id: 'hashed_secret', label: 'Parola Özeti (Hash)' },
];

const AUTH_GUARDS: { id: EndpointAuthGuard; label: string }[] = [
  { id: 'public', label: 'Herkese Açık' },
  { id: 'jwt-bearer', label: 'JWT Bearer' },
  { id: 'api-key', label: 'API Anahtarı' },
  { id: 'session-cookie', label: 'HttpOnly Çerez' },
  { id: 'rbac-admin', label: 'RBAC Yönetici' },
  { id: 'mtls-cert', label: 'mTLS Sertifika' },
];

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export const BackendDesigner: React.FC<BackendDesignerProps> = ({
  appTitle,
  backend,
  onChange,
  onOpenExport,
}) => {
  const [subTab, setSubTab] = useState<BackendSubTab>('db');
  const [selectedTableId, setSelectedTableId] = useState<string>(
    backend.tables[0]?.id ?? ''
  );
  const [codeTab, setCodeTab] = useState<'sql' | 'env'>('sql');
  const [copiedCode, setCopiedCode] = useState(false);

  // Live Web Crypto API Playground state
  const [cryptoMode, setCryptoMode] = useState<LiveCryptoMode>('aes-gcm');
  const [plainInput, setPlainInput] = useState('Örnek gizli veri: TR82-0006-1000-2948');
  const [cryptoOutput, setCryptoOutput] = useState('');
  const [cryptoMeta, setCryptoMeta] = useState('');
  const [decryptedOutput, setDecryptedOutput] = useState('');
  const [cryptoBusy, setCryptoBusy] = useState(false);
  const [lastAesState, setLastAesState] = useState<{
    key: CryptoKey;
    iv: Uint8Array;
    cipherBuf: ArrayBuffer;
  } | null>(null);
  const [lastRsaState, setLastRsaState] = useState<{
    privateKey: CryptoKey;
    cipherBuf: ArrayBuffer;
  } | null>(null);

  const selectedTable =
    backend.tables.find((t) => t.id === selectedTableId) ?? backend.tables[0] ?? null;

  const sqlOutput = useMemo(
    () => generateSqlSchema(backend, appTitle),
    [backend, appTitle]
  );
  const envOutput = useMemo(() => generateEnvExample(backend), [backend]);

  const inputCls =
    'w-full px-2.5 py-1.5 text-xs rounded-md bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E50914]';
  const cardCls =
    'rounded-lg border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013]';

  // Table mutations
  const handleAddTable = (presetName?: string) => {
    const suffix = Math.random().toString(36).slice(2, 6);
    const name = presetName || `tablo_${backend.tables.length + 1}`;
    const newTbl: DbTable = {
      id: `tbl_${suffix}`,
      name,
      description: `${name} veri tablosu`,
      softDelete: false,
      timestamps: true,
      rowLevelSecurity: false,
      fields: [
        {
          id: `f_${suffix}_id`,
          name: 'id',
          type: 'uuid',
          primaryKey: true,
          nullable: false,
          unique: true,
          indexed: true,
          encrypted: false,
        },
        {
          id: `f_${suffix}_name`,
          name: 'title',
          type: 'string',
          primaryKey: false,
          nullable: false,
          unique: false,
          indexed: true,
          encrypted: false,
        },
      ],
    };
    onChange((prev) => ({ ...prev, tables: [...prev.tables, newTbl] }));
    setSelectedTableId(newTbl.id);
  };

  const handleUpdateTable = (tableId: string, updater: (t: DbTable) => DbTable) => {
    onChange((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === tableId ? updater(t) : t)),
    }));
  };

  const handleDeleteTable = (tableId: string) => {
    const target = backend.tables.find((t) => t.id === tableId);
    onChange((prev) => ({
      ...prev,
      tables: prev.tables.filter((t) => t.id !== tableId),
      relations: prev.relations.filter(
        (r) => r.fromTable !== target?.name && r.toTable !== target?.name
      ),
    }));
    if (selectedTableId === tableId) {
      const remaining = backend.tables.filter((t) => t.id !== tableId);
      setSelectedTableId(remaining[0]?.id ?? '');
    }
  };

  const handleAddField = (tableId: string) => {
    const suffix = Math.random().toString(36).slice(2, 6);
    const newField: DbField = {
      id: `fld_${suffix}`,
      name: `alan_${suffix}`,
      type: 'string',
      primaryKey: false,
      nullable: true,
      unique: false,
      indexed: false,
      encrypted: false,
    };
    handleUpdateTable(tableId, (t) => ({ ...t, fields: [...t.fields, newField] }));
  };

  const handleAddRelation = () => {
    if (backend.tables.length === 0) return;
    const fromTbl = selectedTable ?? backend.tables[0];
    const toTbl = backend.tables.find((t) => t.id !== fromTbl.id) ?? fromTbl;
    const newRel: DbRelation = {
      id: `rel_${Math.random().toString(36).slice(2, 6)}`,
      fromTable: fromTbl.name,
      fromField: fromTbl.fields[1]?.name ?? fromTbl.fields[0]?.name ?? 'user_id',
      toTable: toTbl.name,
      toField: toTbl.fields[0]?.name ?? 'id',
      cardinality: '1:N',
      onDelete: 'CASCADE',
    };
    onChange((prev) => ({ ...prev, relations: [...prev.relations, newRel] }));
  };

  // Endpoint mutations
  const handleAddEndpoint = () => {
    const ep: ApiEndpoint = {
      id: `ep_${Math.random().toString(36).slice(2, 6)}`,
      method: 'GET',
      path: `/api/v1/${selectedTable?.name || 'kayitlar'}`,
      summary: 'Yeni API uç noktası',
      tableId: selectedTable?.id,
      auth: 'jwt-bearer',
      rateLimitPerMin: 60,
      encryptResponse: false,
      cacheSeconds: 0,
    };
    onChange((prev) => ({ ...prev, endpoints: [...prev.endpoints, ep] }));
  };

  const handleGenerateCrudFromTables = () => {
    const existingKeys = new Set(backend.endpoints.map((e) => `${e.method}:${e.path}`));
    const generated: ApiEndpoint[] = [];

    for (const tbl of backend.tables) {
      const basePath = `/api/v1/${tbl.name.replace(/_/g, '-')}`;
      const candidates: Omit<ApiEndpoint, 'id'>[] = [
        {
          method: 'GET',
          path: basePath,
          summary: `${tbl.name} kayıtlarını listele`,
          tableId: tbl.id,
          auth: 'jwt-bearer',
          rateLimitPerMin: 120,
          encryptResponse: tbl.fields.some((f) => f.encrypted),
          cacheSeconds: 15,
        },
        {
          method: 'POST',
          path: basePath,
          summary: `${tbl.name} tablosuna yeni kayıt ekle`,
          tableId: tbl.id,
          auth: 'jwt-bearer',
          rateLimitPerMin: 40,
          encryptResponse: true,
          cacheSeconds: 0,
        },
        {
          method: 'DELETE',
          path: `${basePath}/:id`,
          summary: `${tbl.name} kaydını sil`,
          tableId: tbl.id,
          auth: 'rbac-admin',
          rateLimitPerMin: 20,
          encryptResponse: false,
          cacheSeconds: 0,
        },
      ];

      for (const c of candidates) {
        if (!existingKeys.has(`${c.method}:${c.path}`)) {
          generated.push({
            ...c,
            id: `ep_${Math.random().toString(36).slice(2, 7)}`,
          });
          existingKeys.add(`${c.method}:${c.path}`);
        }
      }
    }

    if (generated.length > 0) {
      onChange((prev) => ({ ...prev, endpoints: [...prev.endpoints, ...generated] }));
    }
  };

  // Real Web Crypto execution
  const handleRunLiveCrypto = async () => {
    if (!window.crypto?.subtle) {
      setCryptoOutput('Tarayıcı Web Crypto API desteklemiyor.');
      return;
    }
    setCryptoBusy(true);
    setDecryptedOutput('');
    setLastAesState(null);
    setLastRsaState(null);

    try {
      const enc = new TextEncoder();
      const data = enc.encode(plainInput);

      if (cryptoMode === 'aes-gcm') {
        const key = await crypto.subtle.generateKey(
          { name: 'AES-GCM', length: 256 },
          true,
          ['encrypt', 'decrypt']
        );
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
        const rawKey = await crypto.subtle.exportKey('raw', key);
        setLastAesState({ key, iv, cipherBuf });
        setCryptoOutput(toBase64(cipherBuf));
        setCryptoMeta(
          `AES-256-GCM · IV (96-bit): ${toHex(iv)} · Anahtar: ${toHex(rawKey).slice(0, 24)}...`
        );
      } else if (cryptoMode === 'rsa-oaep') {
        const keyPair = await crypto.subtle.generateKey(
          {
            name: 'RSA-OAEP',
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: 'SHA-256',
          },
          true,
          ['encrypt', 'decrypt']
        );
        const cipherBuf = await crypto.subtle.encrypt(
          { name: 'RSA-OAEP' },
          keyPair.publicKey,
          data
        );
        setLastRsaState({ privateKey: keyPair.privateKey, cipherBuf });
        setCryptoOutput(toBase64(cipherBuf));
        setCryptoMeta('RSA-OAEP (2048-bit, SHA-256) · Açık anahtarla şifrelendi');
      } else if (cryptoMode === 'pbkdf2') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const baseKey = await crypto.subtle.importKey('raw', data, 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-512' },
          baseKey,
          256
        );
        setCryptoOutput(toHex(bits));
        setCryptoMeta(`PBKDF2-HMAC-SHA512 · 100.000 iterasyon · Salt: ${toHex(salt)}`);
      } else if (cryptoMode === 'hmac') {
        const key = await crypto.subtle.generateKey(
          { name: 'HMAC', hash: 'SHA-256' },
          true,
          ['sign', 'verify']
        );
        const sig = await crypto.subtle.sign('HMAC', key, data);
        const rawKey = await crypto.subtle.exportKey('raw', key);
        setCryptoOutput(toHex(sig));
        setCryptoMeta(`HMAC-SHA256 İmzası · Gizli Anahtar: ${toHex(rawKey).slice(0, 24)}...`);
      } else {
        const digest = await crypto.subtle.digest('SHA-256', data);
        setCryptoOutput(toHex(digest));
        setCryptoMeta('SHA-256 (256-bit tek yönlü kriptografik özet)');
      }
    } catch (err) {
      setCryptoOutput(`Hata: ${err instanceof Error ? err.message : 'İşlem başarısız'}`);
    } finally {
      setCryptoBusy(false);
    }
  };

  const handleDecryptLive = async () => {
    try {
      const dec = new TextDecoder();
      if (cryptoMode === 'aes-gcm' && lastAesState) {
        const plainBuf = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: new Uint8Array(lastAesState.iv) },
          lastAesState.key,
          lastAesState.cipherBuf
        );
        setDecryptedOutput(dec.decode(plainBuf));
      } else if (cryptoMode === 'rsa-oaep' && lastRsaState) {
        const plainBuf = await crypto.subtle.decrypt(
          { name: 'RSA-OAEP' },
          lastRsaState.privateKey,
          lastRsaState.cipherBuf
        );
        setDecryptedOutput(dec.decode(plainBuf));
      }
    } catch {
      setDecryptedOutput('Şifre çözme doğrulaması başarısız.');
    }
  };

  const totalEncryptedColumns = backend.tables.reduce(
    (sum, t) => sum + t.fields.filter((f) => f.encrypted || f.type === 'hashed_secret').length,
    0
  );

  const subTabs: { id: BackendSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'db', label: 'Veritabanı & Tablolar', icon: <Database className="w-3.5 h-3.5" /> },
    { id: 'crypto', label: 'Şifreleme Yöntemleri', icon: <Lock className="w-3.5 h-3.5" /> },
    { id: 'api', label: 'API & Rotalar', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'security', label: 'Kimlik & Canlı SQL', icon: <Shield className="w-3.5 h-3.5" /> },
  ];

  const handleCopySqlOrEnv = async () => {
    await navigator.clipboard.writeText(codeTab === 'sql' ? sqlOutput : envOutput);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full overflow-hidden bg-zinc-100 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Backend Workspace Header Bar */}
      <div className="h-12 shrink-0 px-5 border-b border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
            <Database className="w-4 h-4 text-[#E50914]" />
            <span>Backend & Veritabanı Stüdyosu</span>
          </span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
            {backend.tables.length} tablo · {totalEncryptedColumns} şifreli alan · {backend.endpoints.length} rota
          </span>
        </div>

        {/* Sub-tab Segmented Control */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-100 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
          {subTabs.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#1D1D22] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          className="hidden lg:flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Backend Kodunu Derle</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* ================================================================ */}
          {/* TAB 1: VERİTABANI & TABLOLAR                                    */}
          {/* ================================================================ */}
          {subTab === 'db' && (
            <div className="space-y-5">
              {/* Engine Selector Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {DB_ENGINES.map((eng) => {
                  const active = backend.dbEngine === eng.id;
                  return (
                    <button
                      key={eng.id}
                      type="button"
                      onClick={() => onChange((prev) => ({ ...prev, dbEngine: eng.id }))}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-red-50/60 dark:bg-[#210B0D] border-[#E50914] text-zinc-900 dark:text-white'
                          : 'bg-white dark:bg-[#101013] border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{eng.name}</div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                        {eng.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Tables Split: Sidebar List + Field Schema Designer */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Table List & Relations */}
                <div className="lg:col-span-4 space-y-4">
                  <div className={`${cardCls} p-4 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                        Veritabanı Tabloları
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddTable()}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[11px] font-semibold hover:opacity-90"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Yeni Tablo</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {backend.tables.map((tbl) => {
                        const active = selectedTable?.id === tbl.id;
                        const encCount = tbl.fields.filter((f) => f.encrypted).length;
                        return (
                          <div
                            key={tbl.id}
                            onClick={() => setSelectedTableId(tbl.id)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-md border cursor-pointer transition-colors ${
                              active
                                ? 'bg-zinc-100 dark:bg-[#18181D] border-[#E50914] text-zinc-900 dark:text-white'
                                : 'border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-[#141418]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Table2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <span className="text-xs font-mono font-semibold truncate">
                                  {tbl.name}
                                </span>
                              </div>
                              <div className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                                {tbl.fields.length} sütun
                                {encCount > 0 ? ` · ${encCount} şifreli` : ''}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTable(tbl.id);
                              }}
                              title="Tabloyu Sil"
                              className="p-1 text-zinc-400 hover:text-red-500 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                      {backend.tables.length === 0 && (
                        <p className="text-xs text-zinc-500 py-4 text-center">
                          Henüz tablo yok. İlk tablonuzu ekleyin.
                        </p>
                      )}
                    </div>

                    {/* Quick Table Presets */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                      <div className="text-[11px] text-zinc-500 mb-2">Hızlı Tablo Şablonları</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['sessions', 'payments', 'documents', 'notifications'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleAddTable(preset)}
                            className="px-2.5 py-1.5 text-[11px] font-mono rounded border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] text-left text-zinc-600 dark:text-zinc-300"
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Relations Panel */}
                  <div className={`${cardCls} p-4 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-white">
                        <Link2 className="w-3.5 h-3.5 text-[#E50914]" />
                        <span>İlişkiler (Foreign Keys)</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleAddRelation}
                        disabled={backend.tables.length === 0}
                        className="px-2 py-1 text-[11px] rounded border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] disabled:opacity-40"
                      >
                        + Bağla
                      </button>
                    </div>

                    <div className="space-y-2">
                      {backend.relations.map((rel) => (
                        <div
                          key={rel.id}
                          className="p-2.5 rounded-md bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 space-y-2 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-zinc-700 dark:text-zinc-200 truncate">
                              {rel.fromTable}.{rel.fromField} → {rel.toTable}.{rel.toField}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  relations: prev.relations.filter((r) => r.id !== rel.id),
                                }))
                              }
                              className="text-zinc-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <select
                              value={rel.fromTable}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  relations: prev.relations.map((r) =>
                                    r.id === rel.id ? { ...r, fromTable: e.target.value } : r
                                  ),
                                }))
                              }
                              className={inputCls}
                            >
                              {backend.tables.map((t) => (
                                <option key={t.id} value={t.name}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                            <select
                              value={rel.cardinality}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  relations: prev.relations.map((r) =>
                                    r.id === rel.id
                                      ? { ...r, cardinality: e.target.value as DbRelation['cardinality'] }
                                      : r
                                  ),
                                }))
                              }
                              className={inputCls}
                            >
                              <option value="1:1">1:1</option>
                              <option value="1:N">1:N</option>
                              <option value="N:M">N:M</option>
                            </select>
                            <select
                              value={rel.toTable}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  relations: prev.relations.map((r) =>
                                    r.id === rel.id ? { ...r, toTable: e.target.value } : r
                                  ),
                                }))
                              }
                              className={inputCls}
                            >
                              {backend.tables.map((t) => (
                                <option key={t.id} value={t.name}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                      {backend.relations.length === 0 && (
                        <p className="text-[11px] text-zinc-500">Tanımlı tablo ilişkisi yok.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Selected Table Field Designer */}
                <div className="lg:col-span-8">
                  {selectedTable ? (
                    <div className={`${cardCls} p-5 space-y-5`}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                            Tablo Adı (SQL Tanımlayıcı)
                          </label>
                          <input
                            type="text"
                            value={selectedTable.name}
                            onChange={(e) =>
                              handleUpdateTable(selectedTable.id, (t) => ({
                                ...t,
                                name: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_'),
                              }))
                            }
                            className={`${inputCls} font-mono`}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                            Açıklama
                          </label>
                          <input
                            type="text"
                            value={selectedTable.description}
                            onChange={(e) =>
                              handleUpdateTable(selectedTable.id, (t) => ({
                                ...t,
                                description: e.target.value,
                              }))
                            }
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 py-2.5 border-y border-zinc-100 dark:border-zinc-800/80 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTable.timestamps}
                            onChange={(e) =>
                              handleUpdateTable(selectedTable.id, (t) => ({
                                ...t,
                                timestamps: e.target.checked,
                              }))
                            }
                            className="accent-[#E50914]"
                          />
                          <span>Zaman Damgaları (created_at, updated_at)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTable.softDelete}
                            onChange={(e) =>
                              handleUpdateTable(selectedTable.id, (t) => ({
                                ...t,
                                softDelete: e.target.checked,
                              }))
                            }
                            className="accent-[#E50914]"
                          />
                          <span>Geçici Silme (deleted_at)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTable.rowLevelSecurity}
                            onChange={(e) =>
                              handleUpdateTable(selectedTable.id, (t) => ({
                                ...t,
                                rowLevelSecurity: e.target.checked,
                              }))
                            }
                            className="accent-[#E50914]"
                          />
                          <span>Satır Düzeyi Güvenlik (RLS)</span>
                        </label>
                      </div>

                      {/* Fields Editor Table */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                            Sütunlar ve Alan Şifreleme
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAddField(selectedTable.id)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] text-xs font-medium"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Sütun Ekle</span>
                          </button>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500">
                                <th className="py-2 pr-2 font-medium">Alan Adı</th>
                                <th className="py-2 px-2 font-medium">Veri Tipi</th>
                                <th className="py-2 px-2 text-center font-medium">PK</th>
                                <th className="py-2 px-2 text-center font-medium">Zorunlu</th>
                                <th className="py-2 px-2 text-center font-medium">Tekil</th>
                                <th className="py-2 px-2 text-center font-medium">İndeks</th>
                                <th className="py-2 px-2 text-center font-medium">Şifreli</th>
                                <th className="py-2 pl-2 text-right font-medium" />
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                              {selectedTable.fields.map((fld) => (
                                <tr key={fld.id} className="hover:bg-zinc-50/70 dark:hover:bg-[#141418]">
                                  <td className="py-2 pr-2 min-w-[130px]">
                                    <input
                                      type="text"
                                      value={fld.name}
                                      onChange={(e) =>
                                        handleUpdateTable(selectedTable.id, (t) => ({
                                          ...t,
                                          fields: t.fields.map((f) =>
                                            f.id === fld.id
                                              ? { ...f, name: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_') }
                                              : f
                                          ),
                                        }))
                                      }
                                      className={`${inputCls} font-mono`}
                                    />
                                  </td>
                                  <td className="py-2 px-2 min-w-[155px]">
                                    <select
                                      value={fld.type}
                                      onChange={(e) => {
                                        const nextType = e.target.value as DbFieldType;
                                        handleUpdateTable(selectedTable.id, (t) => ({
                                          ...t,
                                          fields: t.fields.map((f) =>
                                            f.id === fld.id
                                              ? {
                                                  ...f,
                                                  type: nextType,
                                                  encrypted:
                                                    nextType === 'encrypted_text' ? true : f.encrypted,
                                                }
                                              : f
                                          ),
                                        }));
                                      }}
                                      className={inputCls}
                                    >
                                      {FIELD_TYPES.map((ft) => (
                                        <option key={ft.id} value={ft.id}>
                                          {ft.label}
                                        </option>
                                      ))}
                                    </select>
                                  </td>
                                  {(
                                    [
                                      { key: 'primaryKey', invert: false },
                                      { key: 'nullable', invert: true },
                                      { key: 'unique', invert: false },
                                      { key: 'indexed', invert: false },
                                    ] as const
                                  ).map(({ key, invert }) => (
                                    <td key={key} className="py-2 px-2 text-center">
                                      <input
                                        type="checkbox"
                                        checked={invert ? !fld[key] : Boolean(fld[key])}
                                        onChange={(e) =>
                                          handleUpdateTable(selectedTable.id, (t) => ({
                                            ...t,
                                            fields: t.fields.map((f) =>
                                              f.id === fld.id
                                                ? { ...f, [key]: invert ? !e.target.checked : e.target.checked }
                                                : f
                                            ),
                                          }))
                                        }
                                        className="accent-[#E50914] cursor-pointer"
                                      />
                                    </td>
                                  ))}
                                  <td className="py-2 px-2 text-center">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateTable(selectedTable.id, (t) => ({
                                          ...t,
                                          fields: t.fields.map((f) =>
                                            f.id === fld.id ? { ...f, encrypted: !f.encrypted } : f
                                          ),
                                        }))
                                      }
                                      title={fld.encrypted ? 'Sütun şifreli' : 'Şifresiz'}
                                      className={`p-1.5 rounded transition-colors ${
                                        fld.encrypted
                                          ? 'text-[#E50914] bg-red-50 dark:bg-[#240B0D]'
                                          : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                                      }`}
                                    >
                                      {fld.encrypted ? (
                                        <Lock className="w-3.5 h-3.5" />
                                      ) : (
                                        <Unlock className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </td>
                                  <td className="py-2 pl-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateTable(selectedTable.id, (t) => ({
                                          ...t,
                                          fields: t.fields.filter((f) => f.id !== fld.id),
                                        }))
                                      }
                                      className="p-1 text-zinc-400 hover:text-red-500 rounded"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={`${cardCls} p-10 text-center text-xs text-zinc-500`}>
                      Düzenlemek için soldan bir tablo seçin veya yeni tablo oluşturun.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 2: ŞİFRELEME & KRİPTOGRAFİ YÖNTEMLERİ + CANLI LAB            */}
          {/* ================================================================ */}
          {subTab === 'crypto' && (
            <div className="space-y-6">
              {/* Live Web Crypto API Execution Lab */}
              <div className={`${cardCls} p-5 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#E50914]" />
                      <span>Canlı Kriptografi Laboratuvarı (Gerçek Web Crypto API)</span>
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Seçtiğiniz şifreleme veya özetleme yöntemini tarayıcı üzerinde gerçek anahtarlarla anında test edin.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        { id: 'aes-gcm', label: 'AES-256-GCM' },
                        { id: 'rsa-oaep', label: 'RSA-OAEP-2048' },
                        { id: 'pbkdf2', label: 'PBKDF2-SHA512' },
                        { id: 'hmac', label: 'HMAC-SHA256' },
                        { id: 'sha256', label: 'SHA-256' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setCryptoMode(m.id);
                          setDecryptedOutput('');
                        }}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                          cryptoMode === m.id
                            ? 'bg-[#E50914] text-white border-[#E50914]'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-5 flex flex-col gap-2">
                    <label className="text-[11px] font-medium text-zinc-500">
                      Girdi Metni (Plaintext / Parola / Payload)
                    </label>
                    <textarea
                      rows={3}
                      value={plainInput}
                      onChange={(e) => setPlainInput(e.target.value)}
                      className={`${inputCls} font-mono flex-1`}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={cryptoBusy}
                        onClick={handleRunLiveCrypto}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{cryptoBusy ? 'Hesaplanıyor...' : 'Şifrele / Özetle'}</span>
                      </button>
                      {((cryptoMode === 'aes-gcm' && lastAesState) ||
                        (cryptoMode === 'rsa-oaep' && lastRsaState)) && (
                        <button
                          type="button"
                          onClick={handleDecryptLive}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Şifreyi Çöz ve Doğrula</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7 flex flex-col gap-2">
                    <label className="text-[11px] font-medium text-zinc-500">
                      Üretilen Kriptografik Çıktı
                    </label>
                    <div className="flex-1 p-3 rounded-md bg-zinc-950 text-zinc-100 border border-zinc-800 font-mono text-xs break-all space-y-2 min-h-[108px]">
                      {cryptoOutput ? (
                        <>
                          <div className="text-emerald-400">{cryptoOutput}</div>
                          {cryptoMeta && (
                            <div className="text-[11px] text-zinc-400 pt-1.5 border-t border-zinc-800/80">
                              {cryptoMeta}
                            </div>
                          )}
                          {decryptedOutput && (
                            <div className="text-[11px] text-white pt-1.5 border-t border-zinc-800/80">
                              Çözülen Metin: <span className="text-red-400">{decryptedOutput}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="text-zinc-500">
                          Gerçek anahtar üretmek ve kriptografik çıktı almak için "Şifrele / Özetle" butonuna tıklayın.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Global Crypto Parameters */}
              <div className={`${cardCls} p-5`}>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 items-end">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      KDF Belleği (MB)
                    </label>
                    <input
                      type="number"
                      min={16}
                      max={1024}
                      value={backend.encryption.kdfMemoryMb}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          encryption: { ...prev.encryption, kdfMemoryMb: Number(e.target.value) },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      KDF İterasyon
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      value={backend.encryption.kdfIterations}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          encryption: { ...prev.encryption, kdfIterations: Number(e.target.value) },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Anahtar Döngüsü (Gün)
                    </label>
                    <input
                      type="number"
                      min={7}
                      max={365}
                      value={backend.encryption.keyRotationDays}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          encryption: {
                            ...prev.encryption,
                            keyRotationDays: Number(e.target.value),
                          },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Salt Boyutu (Byte)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={64}
                      value={backend.encryption.saltBytes}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          encryption: { ...prev.encryption, saltBytes: Number(e.target.value) },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <label className="flex items-center gap-2 py-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={backend.encryption.blindIndexEnabled}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          encryption: {
                            ...prev.encryption,
                            blindIndexEnabled: e.target.checked,
                          },
                        }))
                      }
                      className="accent-[#E50914]"
                    />
                    <span>Aranabilir Kör İndeks (HMAC)</span>
                  </label>
                </div>
              </div>

              {/* All 5 Cryptography Categories */}
              {(
                [
                  {
                    title: '01. Simetrik Veri & Sütun Şifreleme Yöntemleri',
                    items: SYMMETRIC_CIPHERS,
                    current: backend.encryption.symmetricCipher,
                    onPick: (id: string) =>
                      onChange((p) => ({
                        ...p,
                        encryption: { ...p.encryption, symmetricCipher: id as BackendBlueprint['encryption']['symmetricCipher'] },
                      })),
                  },
                  {
                    title: '02. Parola Özetleme ve Anahtar Türetme (KDF)',
                    items: PASSWORD_KDFS,
                    current: backend.encryption.passwordKdf,
                    onPick: (id: string) =>
                      onChange((p) => ({
                        ...p,
                        encryption: { ...p.encryption, passwordKdf: id as BackendBlueprint['encryption']['passwordKdf'] },
                      })),
                  },
                  {
                    title: '03. Asimetrik Şifreleme & Dijital İmza',
                    items: ASYMMETRIC_ALGOS,
                    current: backend.encryption.asymmetricAlgo,
                    onPick: (id: string) =>
                      onChange((p) => ({
                        ...p,
                        encryption: { ...p.encryption, asymmetricAlgo: id as BackendBlueprint['encryption']['asymmetricAlgo'] },
                      })),
                  },
                  {
                    title: '04. Bütünlük Özeti & Doğrulama (Hash / MAC)',
                    items: HASH_INTEGRITIES,
                    current: backend.encryption.integrityHash,
                    onPick: (id: string) =>
                      onChange((p) => ({
                        ...p,
                        encryption: { ...p.encryption, integrityHash: id as BackendBlueprint['encryption']['integrityHash'] },
                      })),
                  },
                  {
                    title: '05. Aktarım, KMS Zarf & Uçtan Uca (E2EE) Mimarisi',
                    items: TRANSPORT_SECURITIES,
                    current: backend.encryption.transportMode,
                    onPick: (id: string) =>
                      onChange((p) => ({
                        ...p,
                        encryption: { ...p.encryption, transportMode: id as BackendBlueprint['encryption']['transportMode'] },
                      })),
                  },
                ] as const
              ).map((group) => (
                <section key={group.title} className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {group.title}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {group.items.map((item) => {
                      const active = group.current === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => group.onPick(item.id)}
                          className={`p-3.5 rounded-lg border text-left transition-colors flex flex-col justify-between gap-2 ${
                            active
                              ? 'bg-red-50/60 dark:bg-[#210B0D] border-[#E50914] text-zinc-900 dark:text-white'
                              : 'bg-white dark:bg-[#101013] border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold">{item.name}</span>
                              {active && <ShieldCheck className="w-4 h-4 text-[#E50914] shrink-0" />}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                              {item.strength}
                            </div>
                            <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed pt-1">
                              {item.useCase}
                            </p>
                          </div>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                            {item.details}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 3: API & ROTALAR                                             */}
          {/* ================================================================ */}
          {subTab === 'api' && (
            <div className={`${cardCls} p-5 space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    REST & WebSocket API Rotaları
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Tablolarınız için otomatik uç noktalar üretin veya hız sınırı, kimlik doğrulama ve yanıt şifreleme ayarlayın.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateCrudFromTables}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 hover:border-[#E50914] text-xs font-medium"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>Tablolardan Otomatik CRUD Üret</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddEndpoint}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Yeni Rota</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {backend.endpoints.map((ep) => (
                  <div
                    key={ep.id}
                    className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#09090B] grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                  >
                    <div className="lg:col-span-2">
                      <select
                        value={ep.method}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            endpoints: prev.endpoints.map((x) =>
                              x.id === ep.id ? { ...x, method: e.target.value as HttpMethod } : x
                            ),
                          }))
                        }
                        className={`${inputCls} font-mono font-semibold`}
                      >
                        {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'WS'] as const).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-3">
                      <input
                        type="text"
                        value={ep.path}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            endpoints: prev.endpoints.map((x) =>
                              x.id === ep.id ? { ...x, path: e.target.value } : x
                            ),
                          }))
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>

                    <div className="lg:col-span-3">
                      <input
                        type="text"
                        value={ep.summary}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            endpoints: prev.endpoints.map((x) =>
                              x.id === ep.id ? { ...x, summary: e.target.value } : x
                            ),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <select
                        value={ep.auth}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            endpoints: prev.endpoints.map((x) =>
                              x.id === ep.id
                                ? { ...x, auth: e.target.value as EndpointAuthGuard }
                                : x
                            ),
                          }))
                        }
                        className={inputCls}
                      >
                        {AUTH_GUARDS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-2 flex items-center justify-between gap-2">
                      <label
                        className="flex items-center gap-1.5 text-[11px] cursor-pointer whitespace-nowrap"
                        title="Yanıt Yükünü Şifrele"
                      >
                        <input
                          type="checkbox"
                          checked={ep.encryptResponse}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              endpoints: prev.endpoints.map((x) =>
                                x.id === ep.id ? { ...x, encryptResponse: e.target.checked } : x
                              ),
                            }))
                          }
                          className="accent-[#E50914]"
                        />
                        <span>E2E Yanıt</span>
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            endpoints: prev.endpoints.filter((x) => x.id !== ep.id),
                          }))
                        }
                        className="p-1.5 text-zinc-400 hover:text-red-500 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 4: KİMLİK DOĞRULAMA, GÜVENLİK POLİTİKASI & CANLI SQL ÇIKTISI */}
          {/* ================================================================ */}
          {subTab === 'security' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Security & Auth Controls */}
              <div className={`lg:col-span-5 ${cardCls} p-5 space-y-4`}>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#E50914]" />
                  <span>Kimlik Doğrulama & Savunma Duvarı</span>
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      JWT İmza Algoritması
                    </label>
                    <select
                      value={backend.security.jwtAlgorithm}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          security: {
                            ...prev.security,
                            jwtAlgorithm: e.target.value as BackendBlueprint['security']['jwtAlgorithm'],
                          },
                        }))
                      }
                      className={inputCls}
                    >
                      <option value="EdDSA">EdDSA (Ed25519 — Önerilen)</option>
                      <option value="RS256">RS256 (RSA 2048/4096)</option>
                      <option value="HS256">HS256 (Simetrik HMAC)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Access Token Süresi (dk)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1440}
                      value={backend.security.accessTokenMinutes}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          security: {
                            ...prev.security,
                            accessTokenMinutes: Number(e.target.value),
                          },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Refresh Token (Gün)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={backend.security.refreshTokenDays}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          security: {
                            ...prev.security,
                            refreshTokenDays: Number(e.target.value),
                          },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Global Rate Limit (istek/dk)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={10000}
                      value={backend.security.globalRateLimitRpm}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          security: {
                            ...prev.security,
                            globalRateLimitRpm: Number(e.target.value),
                          },
                        }))
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    İzin Verilen CORS Kaynakları
                  </label>
                  <input
                    type="text"
                    value={backend.security.corsOrigins}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        security: { ...prev.security, corsOrigins: e.target.value },
                      }))
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>

                <div className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
                  {(
                    [
                      { key: 'oauthPkceEnabled', label: 'OAuth 2.0 + PKCE Akışı' },
                      { key: 'mfaTotpEnabled', label: 'İki Aşamalı Doğrulama (TOTP 2FA)' },
                      { key: 'webAuthnPasskeyEnabled', label: 'WebAuthn / Biyometrik Passkey' },
                      { key: 'rateLimitEnabled', label: 'Otomatik Hız Sınırlama (Token Bucket)' },
                      { key: 'sqlInjectionGuard', label: 'Parametrik Sorgu & SQLi Koruması' },
                      { key: 'auditLogging', label: 'Değiştirilemez Denetim Kaydı (Audit Log)' },
                    ] as const
                  ).map(({ key, label }) => (
                    <label key={key} className="flex items-center justify-between cursor-pointer">
                      <span className="text-zinc-700 dark:text-zinc-300">{label}</span>
                      <input
                        type="checkbox"
                        checked={backend.security[key]}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            security: { ...prev.security, [key]: e.target.checked },
                          }))
                        }
                        className="accent-[#E50914]"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Right Live SQL & Env Output */}
              <div className={`lg:col-span-7 ${cardCls} overflow-hidden flex flex-col`}>
                <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCodeTab('sql')}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${
                        codeTab === 'sql'
                          ? 'bg-[#E50914] text-white'
                          : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>database/schema.sql</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeTab('env')}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium ${
                        codeTab === 'env'
                          ? 'bg-[#E50914] text-white'
                          : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5" />
                      <span>.env.example</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopySqlOrEnv}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenExport}
                      className="flex items-center gap-1.5 px-3 py-1 rounded bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      <span>5 Dilde Derle</span>
                    </button>
                  </div>
                </div>

                <div className="bg-[#070709] max-h-[520px] overflow-auto py-3">
                  <CodeHighlighter
                    code={codeTab === 'sql' ? sqlOutput : envOutput}
                    language={codeTab === 'sql' ? 'sql' : 'env'}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
