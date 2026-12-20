export type StudioViewMode = 'split' | 'canvas' | 'flow' | 'backend' | 'preview';

export type CanvasToolMode = 'select' | 'multi' | 'text' | 'ruler' | 'brush';

export type CanvasBreakpoint = 'desktop' | 'tablet' | 'mobile' | 'unlimited';

export type ComponentType =
  | 'container'
  | 'grid'
  | 'accordion'
  | 'tabs'
  | 'divider'
  | 'spacer'
  | 'heading'
  | 'text'
  | 'metric'
  | 'progress'
  | 'code'
  | 'table'
  | 'button'
  | 'input'
  | 'textarea'
  | 'dropdown'
  | 'checkbox'
  | 'toggle'
  | 'buttonGroup'
  | 'slider'
  | 'date';

export type FlexDirection = 'col' | 'row';
export type AlignItems = 'start' | 'center' | 'end' | 'stretch';
export type JustifyContent = 'start' | 'center' | 'end' | 'between';

export interface LayoutProps {
  direction: FlexDirection;
  gap: number;
  padding: number;
  align: AlignItems;
  justify: JustifyContent;
  surface: 'plain' | 'panel' | 'subtle';
  width: 'full' | 'auto';
  columns?: number;
}

export type AnimationEntrance =
  | 'none'
  | 'fade'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'scale'
  | 'spring'
  | 'blur';

export type AnimationTrigger = 'onMount' | 'onHover' | 'onTap' | 'loop';

export type AnimationEasing = 'easeOut' | 'cubic' | 'spring' | 'linear';

export interface AnimationConfig {
  entrance: AnimationEntrance;
  trigger: AnimationTrigger;
  duration: number;
  delay: number;
  easing: AnimationEasing;
  hoverScale: number;
  tapScale: number;
  loopMode: 'none' | 'float' | 'pulse';
}

export interface AdvancedStyleConfig {
  opacity: number;
  rotation: number;
  blur: number;
  borderWidth: number;
  shadow: 'none' | 'sm' | 'md' | 'lg';
  customBg?: string;
  customText?: string;
  offsetX: number;
  offsetY: number;
  locked?: boolean;
}

export interface UIElement {
  id: string;
  type: ComponentType;
  name: string;
  visible: boolean;
  disabled?: boolean;
  // Content & Value props
  text?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  checked?: boolean;
  numericValue?: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  headingLevel?: 1 | 2 | 3;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  options?: string[];
  isOpen?: boolean;
  tableHeaders?: string[];
  tableRows?: string[][];
  metricSubtitle?: string;
  // Layout, Animation, Advanced Style & Children
  layout: LayoutProps;
  animation?: AnimationConfig;
  style?: AdvancedStyleConfig;
  children: UIElement[];
}

export interface AppTheme {
  id: string;
  name: string;
  background: string;
  surface: string;
  surfaceSubtle: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
  radius: number;
}

export type FlowNodeCategory = 'event' | 'control' | 'action' | 'data';

export type FlowNodeKind =
  | 'onInit'
  | 'onClick'
  | 'onChange'
  | 'branch'
  | 'delay'
  | 'setText'
  | 'setVisible'
  | 'playAnimation'
  | 'counter'
  | 'notify'
  | 'getValue'
  | 'concat'
  | 'math';

export interface FlowPort {
  id: string;
  label: string;
  kind: 'exec' | 'data';
  direction: 'in' | 'out';
}

export interface FlowNode {
  id: string;
  kind: FlowNodeKind;
  category: FlowNodeCategory;
  title: string;
  x: number;
  y: number;
  config: {
    elementId?: string;
    template?: string;
    visibilityMode?: 'show' | 'hide' | 'toggle';
    operator?: 'equals' | 'contains' | 'gt' | 'lt';
    compareValue?: string;
    prefix?: string;
    suffix?: string;
    mathOp?: 'add' | 'sub' | 'mul' | 'div';
    operand?: number;
    message?: string;
    delayMs?: number;
    counterStep?: number;
  };
}

export interface FlowWire {
  id: string;
  fromNodeId: string;
  fromPortId: string;
  toNodeId: string;
  toPortId: string;
}

export type DbEngineId =
  | 'postgresql'
  | 'sqlite'
  | 'mysql'
  | 'mongodb'
  | 'redis';

export type DbFieldType =
  | 'uuid'
  | 'string'
  | 'text'
  | 'int'
  | 'float'
  | 'boolean'
  | 'datetime'
  | 'json'
  | 'encrypted_text'
  | 'hashed_secret';

export interface DbField {
  id: string;
  name: string;
  type: DbFieldType;
  primaryKey: boolean;
  nullable: boolean;
  unique: boolean;
  indexed: boolean;
  encrypted: boolean;
  defaultValue?: string;
}

export interface DbTable {
  id: string;
  name: string;
  description: string;
  softDelete: boolean;
  timestamps: boolean;
  rowLevelSecurity: boolean;
  fields: DbField[];
}

export interface DbRelation {
  id: string;
  fromTable: string;
  fromField: string;
  toTable: string;
  toField: string;
  cardinality: '1:1' | '1:N' | 'N:M';
  onDelete: 'CASCADE' | 'SET NULL' | 'RESTRICT';
}

export type SymmetricCipherId =
  | 'aes-256-gcm'
  | 'aes-256-cbc-hmac'
  | 'chacha20-poly1305'
  | 'xchacha20-poly1305';

export type AsymmetricAlgoId =
  | 'rsa-oaep-4096'
  | 'ecdh-x25519'
  | 'ed25519-sign'
  | 'ecdsa-p256';

export type PasswordKdfId =
  | 'argon2id'
  | 'bcrypt'
  | 'scrypt'
  | 'pbkdf2-sha512';

export type HashIntegrityId =
  | 'sha-256'
  | 'sha-512'
  | 'blake3'
  | 'hmac-sha256';

export type TransportSecurityId =
  | 'tls-1.3'
  | 'mtls'
  | 'envelope-kms'
  | 'e2ee-double-ratchet';

export interface EncryptionConfig {
  symmetricCipher: SymmetricCipherId;
  asymmetricAlgo: AsymmetricAlgoId;
  passwordKdf: PasswordKdfId;
  integrityHash: HashIntegrityId;
  transportMode: TransportSecurityId;
  kdfMemoryMb: number;
  kdfIterations: number;
  keyRotationDays: number;
  blindIndexEnabled: boolean;
  fieldLevelEncryption: boolean;
  saltBytes: number;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'WS';

export type EndpointAuthGuard =
  | 'public'
  | 'jwt-bearer'
  | 'api-key'
  | 'session-cookie'
  | 'rbac-admin'
  | 'mtls-cert';

export interface ApiEndpoint {
  id: string;
  method: HttpMethod;
  path: string;
  summary: string;
  tableId?: string;
  auth: EndpointAuthGuard;
  rateLimitPerMin: number;
  encryptResponse: boolean;
  cacheSeconds: number;
}

export interface AuthSecurityPolicy {
  jwtAlgorithm: 'EdDSA' | 'RS256' | 'HS256';
  accessTokenMinutes: number;
  refreshTokenDays: number;
  oauthPkceEnabled: boolean;
  mfaTotpEnabled: boolean;
  webAuthnPasskeyEnabled: boolean;
  corsOrigins: string;
  rateLimitEnabled: boolean;
  globalRateLimitRpm: number;
  auditLogging: boolean;
  sqlInjectionGuard: boolean;
}

export interface BackendBlueprint {
  dbEngine: DbEngineId;
  tables: DbTable[];
  relations: DbRelation[];
  encryption: EncryptionConfig;
  endpoints: ApiEndpoint[];
  security: AuthSecurityPolicy;
}

export interface StudioProject {
  id: string;
  name: string;
  appTitle: string;
  elements: UIElement[];
  theme: AppTheme;
  nodes: FlowNode[];
  wires: FlowWire[];
  backend?: BackendBlueprint;
}

export interface PaletteItemDef {
  type: ComponentType;
  label: string;
  category: 'layout' | 'display' | 'input';
  description: string;
}
