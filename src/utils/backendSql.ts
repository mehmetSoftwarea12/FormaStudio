import {
  AsymmetricAlgoId,
  BackendBlueprint,
  DbEngineId,
  DbFieldType,
  HashIntegrityId,
  PasswordKdfId,
  SymmetricCipherId,
  TransportSecurityId,
} from '../types/studio';

export interface CryptoMethodMeta<T extends string> {
  id: T;
  name: string;
  strength: string;
  useCase: string;
  details: string;
}

export const DB_ENGINES: { id: DbEngineId; name: string; subtitle: string }[] = [
  { id: 'postgresql', name: 'PostgreSQL 16', subtitle: 'İlişkisel · RLS · JSONB · ACID' },
  { id: 'sqlite', name: 'SQLite 3 (WAL)', subtitle: 'Gömülü Masaüstü · Tek Dosya · Hızlı' },
  { id: 'mysql', name: 'MySQL 8.4', subtitle: 'İlişkisel · InnoDB · Replikasyon' },
  { id: 'mongodb', name: 'MongoDB 7', subtitle: 'Belge Tabanlı · Esnek Şema · BSON' },
  { id: 'redis', name: 'Redis 7 Stack', subtitle: 'Bellek İçi · Oturum & Önbellek' },
];

export const SYMMETRIC_CIPHERS: CryptoMethodMeta<SymmetricCipherId>[] = [
  {
    id: 'aes-256-gcm',
    name: 'AES-256-GCM (AEAD)',
    strength: '256-bit Anahtar · 96-bit IV',
    useCase: 'Veritabanı sütunları, API yükleri ve dosya şifreleme için endüstri standardı.',
    details: 'Hem gizlilik hem bütünlük (Auth Tag) sağlar; donanım hızlandırmalı AES-NI kullanır.',
  },
  {
    id: 'aes-256-cbc-hmac',
    name: 'AES-256-CBC + HMAC-SHA256',
    strength: '256-bit AES + 256-bit MAC',
    useCase: 'Eski uyumluluk gerektiren kurumsal sistemler (Encrypt-then-MAC).',
    details: 'PKCS#7 dolgu ile blok şifreleme ve ardından HMAC doğrulaması uygular.',
  },
  {
    id: 'chacha20-poly1305',
    name: 'ChaCha20-Poly1305',
    strength: '256-bit · 96-bit Nonce',
    useCase: 'AES donanımı olmayan ARM cihazlar ve yüksek hızlı akış şifrelemesi.',
    details: 'Sabit zamanlı yazılım hızıyla yan kanal saldırılarına karşı dirençlidir.',
  },
  {
    id: 'xchacha20-poly1305',
    name: 'XChaCha20-Poly1305',
    strength: '256-bit · 192-bit Nonce',
    useCase: 'Rastgele nonce çakışma riskini sıfıra indiren dağıtık sistemler.',
    details: 'Genişletilmiş 24 bayt nonce sayesinde anahtar başına sınırsız şifreleme sunar.',
  },
];

export const ASYMMETRIC_ALGOS: CryptoMethodMeta<AsymmetricAlgoId>[] = [
  {
    id: 'rsa-oaep-4096',
    name: 'RSA-OAEP (4096-bit, SHA-256)',
    strength: '4096-bit Açık/Gizli Anahtar',
    useCase: 'Anahtar sarma (Key Wrapping), lisans doğrulama ve hibrit şifreleme.',
    details: 'OAEP dolgulama ile seçilmiş şifreli metin saldırılarına karşı korumalıdır.',
  },
  {
    id: 'ecdh-x25519',
    name: 'ECDH X25519',
    strength: 'Curve25519 · 128-bit Güvenlik',
    useCase: 'İki taraf arasında güvenli oturum anahtarı türetme (Anahtar Değişimi).',
    details: 'Kısa anahtarlarla yüksek hız ve ileri gizlilik (Forward Secrecy) sunar.',
  },
  {
    id: 'ed25519-sign',
    name: 'Ed25519 Dijital İmza',
    strength: 'Edwards-curve EdDSA',
    useCase: 'JWT EdDSA imzalama, yazılım güncellemesi ve veri kaynağı doğrulama.',
    details: 'Deterministik imza üretimi ile zayıf rastgele sayı üreticilerinden etkilenmez.',
  },
  {
    id: 'ecdsa-p256',
    name: 'ECDSA P-256 (NIST)',
    strength: 'secp256r1 · FIPS Uyumlu',
    useCase: 'WebAuthn Passkey, TLS sertifikaları ve donanım güvenlik modülleri (HSM).',
    details: 'Tarayıcı Web Crypto ve kurumsal sertifika otoriteleriyle tam uyumludur.',
  },
];

export const PASSWORD_KDFS: CryptoMethodMeta<PasswordKdfId>[] = [
  {
    id: 'argon2id',
    name: 'Argon2id (OWASP Önerilen)',
    strength: 'Bellek + Zaman Zorlamalı',
    useCase: 'Kullanıcı parolası özetleme ve anahtar türetme için en güçlü modern standart.',
    details: 'Hem GPU/ASIC kırma saldırılarına (Argon2d) hem yan kanal saldırılarına (Argon2i) direnir.',
  },
  {
    id: 'bcrypt',
    name: 'bcrypt (Blowfish KDF)',
    strength: 'Maliyet Faktörü 10–14',
    useCase: 'Klasik web ve masaüstü uygulamalarda yaygın parola doğrulaması.',
    details: 'Otomatik 128-bit salt içerir; 72 bayt parola sınırına dikkat edilmelidir.',
  },
  {
    id: 'scrypt',
    name: 'scrypt',
    strength: 'Yüksek Bellek Maliyeti',
    useCase: 'Node.js yerel kripto modülü ve cüzdan anahtar koruması.',
    details: 'Paralel donanım saldırılarını yavaşlatmak için yapılandırılabilir RAM kullanır.',
  },
  {
    id: 'pbkdf2-sha512',
    name: 'PBKDF2-HMAC-SHA512',
    strength: '600.000+ İterasyon',
    useCase: 'FIPS 140-2/3 ve Web Crypto API uyumlu ortamlarda anahtar türetme.',
    details: 'Tarayıcı ve sunucu arasında ek bağımlılık olmadan doğal olarak çalışır.',
  },
];

export const HASH_INTEGRITIES: CryptoMethodMeta<HashIntegrityId>[] = [
  {
    id: 'sha-256',
    name: 'SHA-256',
    strength: '256-bit Özet',
    useCase: 'Dosya bütünlüğü, blok doğrulama ve içerik adresleme.',
    details: 'Çarpışma dirençli evrensel özet fonksiyonu (parola saklamak için tek başına kullanılmaz).',
  },
  {
    id: 'sha-512',
    name: 'SHA-512',
    strength: '512-bit Özet',
    useCase: '64-bit işlemcilerde yüksek hızlı veri bütünlüğü ve sertifika parmak izi.',
    details: '64-bit aritmetiği sayesinde büyük dosyalarda SHA-256’dan daha hızlı olabilir.',
  },
  {
    id: 'blake3',
    name: 'BLAKE3',
    strength: '256-bit Ağaç Özetleme',
    useCase: 'Çok çekirdekli yüksek hacimli dosya ve akış doğrulaması.',
    details: 'SIMD ve paralel Merkle ağacı yapısıyla GB/sn hızlarına ulaşır.',
  },
  {
    id: 'hmac-sha256',
    name: 'HMAC-SHA256',
    strength: 'Anahtarlı MAC',
    useCase: 'Webhook imzaları, API istek doğrulama ve aranabilir kör indeksler (Blind Index).',
    details: 'Gizli anahtar olmadan doğrulama yapılamaz; zamanlama saldırısına karşı sabit zamanlı kıyaslanır.',
  },
];

export const TRANSPORT_SECURITIES: CryptoMethodMeta<TransportSecurityId>[] = [
  {
    id: 'tls-1.3',
    name: 'TLS 1.3 (0-RTT Kapalı)',
    strength: 'İleri Gizlilik (PFS)',
    useCase: 'Tüm istemci-sunucu ve veritabanı bağlantılarında zorunlu aktarım şifrelemesi.',
    details: 'Zayıf eski şifre takımlarını tamamen kaldırır, yalnızca AEAD destekler.',
  },
  {
    id: 'mtls',
    name: 'mTLS (Karşılıklı Sertifika)',
    strength: 'Çift Yönlü X.509 Doğrulama',
    useCase: 'Mikroservisler, masaüstü ajanlar ve iç API ağ geçitleri arası güven.',
    details: 'Hem sunucu hem istemci geçerli imzalı sertifika sunmadan bağlantı kurulmaz.',
  },
  {
    id: 'envelope-kms',
    name: 'Zarf Şifreleme (Envelope / KMS)',
    strength: 'DEK + KEK Ayrımı',
    useCase: 'Büyük ölçekli uygulamalarda anahtar döndürmeyi sıfır kesintiyle yönetme.',
    details: 'Her kayıt benzersiz DEK ile şifrelenir; DEK ise KMS’teki KEK ile sarılarak saklanır.',
  },
  {
    id: 'e2ee-double-ratchet',
    name: 'Uçtan Uca Şifreleme (E2EE)',
    strength: 'İstemci Tarafı Sıfır Bilgi',
    useCase: 'Sunucunun bile okuyamadığı gizli belgeler, notlar ve mesajlaşma.',
    details: 'Anahtarlar cihazdan hiç çıkmaz; sunucu yalnızca şifreli blob depolar.',
  },
];

function mapSqlType(fieldType: DbFieldType, engine: DbEngineId): string {
  const isSqlite = engine === 'sqlite';
  const isMysql = engine === 'mysql';
  switch (fieldType) {
    case 'uuid':
      return isSqlite ? 'TEXT' : isMysql ? 'CHAR(36)' : 'UUID';
    case 'string':
      return isSqlite ? 'TEXT' : 'VARCHAR(255)';
    case 'text':
      return 'TEXT';
    case 'int':
      return isSqlite ? 'INTEGER' : 'INTEGER';
    case 'float':
      return isSqlite ? 'REAL' : 'DOUBLE PRECISION';
    case 'boolean':
      return isSqlite ? 'INTEGER' : 'BOOLEAN';
    case 'datetime':
      return isSqlite ? 'TEXT' : isMysql ? 'DATETIME' : 'TIMESTAMPTZ';
    case 'json':
      return isSqlite ? 'TEXT' : isMysql ? 'JSON' : 'JSONB';
    case 'encrypted_text':
      return isSqlite ? 'TEXT' : 'TEXT';
    case 'hashed_secret':
      return isSqlite ? 'TEXT' : 'VARCHAR(255)';
  }
}

export function generateSqlSchema(backend: BackendBlueprint, appTitle: string): string {
  if (backend.dbEngine === 'mongodb') {
    const collections = backend.tables.map((tbl) => {
      const props = tbl.fields
        .map((f) => {
          const encNote = f.encrypted ? ' // ŞİFRELİ ALAN' : '';
          return `        ${f.name}: { bsonType: "${f.type === 'int' || f.type === 'float' ? 'number' : f.type === 'boolean' ? 'bool' : 'string'}" },${encNote}`;
        })
        .join('\n');
      return `db.createCollection("${tbl.name}", {\n  validator: {\n    $jsonSchema: {\n      bsonType: "object",\n      properties: {\n${props}\n      }\n    }\n  }\n});`;
    });
    return `// ${appTitle} — MongoDB Şema Doğrulama & Kriptografi Politikası\n// Şifreleme: ${backend.encryption.symmetricCipher.toUpperCase()} | KDF: ${backend.encryption.passwordKdf.toUpperCase()}\n\n${collections.join('\n\n')}`;
  }

  const lines: string[] = [
    `-- ${appTitle} — Veritabanı Şeması (${backend.dbEngine.toUpperCase()})`,
    `-- Şifreleme: ${backend.encryption.symmetricCipher.toUpperCase()} · Parola KDF: ${backend.encryption.passwordKdf.toUpperCase()}`,
    `-- Aktarım: ${backend.encryption.transportMode.toUpperCase()} · Anahtar Döngüsü: ${backend.encryption.keyRotationDays} gün`,
    '',
  ];

  for (const tbl of backend.tables) {
    lines.push(`-- ${tbl.description || tbl.name}`);
    lines.push(`CREATE TABLE IF NOT EXISTS ${tbl.name} (`);
    const colLines: string[] = [];

    for (const f of tbl.fields) {
      const sqlType = mapSqlType(f.type, backend.dbEngine);
      const parts = [`  ${f.name} ${sqlType}`];
      if (f.primaryKey) parts.push('PRIMARY KEY');
      if (!f.nullable && !f.primaryKey) parts.push('NOT NULL');
      if (f.unique && !f.primaryKey) parts.push('UNIQUE');
      if (f.defaultValue) {
        parts.push(`DEFAULT ${f.defaultValue}`);
      } else if (f.primaryKey && f.type === 'uuid' && backend.dbEngine === 'postgresql') {
        parts.push('DEFAULT gen_random_uuid()');
      }
      const comment = f.encrypted
        ? ` -- [${backend.encryption.symmetricCipher.toUpperCase()} Şifreli Sütun]`
        : f.type === 'hashed_secret'
        ? ` -- [${backend.encryption.passwordKdf.toUpperCase()} Özet]`
        : '';
      colLines.push(`${parts.join(' ')}${comment}`);

      if (f.encrypted && backend.encryption.blindIndexEnabled) {
        colLines.push(`  ${f.name}_bidx VARCHAR(64) -- [HMAC-SHA256 Kör İndeks]`);
      }
    }

    if (tbl.timestamps) {
      const tsType = backend.dbEngine === 'sqlite' ? 'TEXT' : 'TIMESTAMPTZ';
      const nowExpr = backend.dbEngine === 'sqlite' ? "(datetime('now'))" : 'NOW()';
      colLines.push(`  created_at ${tsType} NOT NULL DEFAULT ${nowExpr}`);
      colLines.push(`  updated_at ${tsType} NOT NULL DEFAULT ${nowExpr}`);
    }
    if (tbl.softDelete) {
      const tsType = backend.dbEngine === 'sqlite' ? 'TEXT' : 'TIMESTAMPTZ';
      colLines.push(`  deleted_at ${tsType} NULL`);
    }

    // Foreign key constraints belonging to this table
    const rels = backend.relations.filter((r) => r.fromTable === tbl.name);
    for (const r of rels) {
      colLines.push(
        `  CONSTRAINT fk_${tbl.name}_${r.fromField} FOREIGN KEY (${r.fromField}) REFERENCES ${r.toTable}(${r.toField}) ON DELETE ${r.onDelete}`
      );
    }

    lines.push(colLines.join(',\n'));
    lines.push(');');

    // Indexes
    for (const f of tbl.fields) {
      if (f.indexed && !f.primaryKey) {
        lines.push(`CREATE INDEX IF NOT EXISTS idx_${tbl.name}_${f.name} ON ${tbl.name}(${f.name});`);
      }
      if (f.encrypted && backend.encryption.blindIndexEnabled) {
        lines.push(`CREATE INDEX IF NOT EXISTS idx_${tbl.name}_${f.name}_bidx ON ${tbl.name}(${f.name}_bidx);`);
      }
    }

    if (tbl.rowLevelSecurity && backend.dbEngine === 'postgresql') {
      lines.push(`ALTER TABLE ${tbl.name} ENABLE ROW LEVEL SECURITY;`);
    }

    lines.push('');
  }

  return lines.join('\n');
}

export function generateEnvExample(backend: BackendBlueprint): string {
  const dbUrlMap: Record<DbEngineId, string> = {
    postgresql: 'postgres://postgres:MY_DB_PASSWORD@localhost:5432/forma_app?sslmode=require',
    sqlite: 'file:./data/forma_app.db?_journal_mode=WAL',
    mysql: 'mysql://root:MY_DB_PASSWORD@localhost:3306/forma_app',
    mongodb: 'mongodb+srv://user:MY_DB_PASSWORD@cluster.example.net/forma_app',
    redis: 'rediss://:MY_REDIS_PASSWORD@localhost:6379/0',
  };

  return `# Veritabanı ve Şifreleme Ortam Değişkenleri (Üretimde güvenli kasadan enjekte edilir)
DATABASE_URL="${dbUrlMap[backend.dbEngine]}"
CIPHER_ALGORITHM="${backend.encryption.symmetricCipher}"
MASTER_ENCRYPTION_KEY="REPLACE_WITH_32_BYTE_HEX_KEY"
BLIND_INDEX_HMAC_KEY="REPLACE_WITH_HMAC_SECRET"
PASSWORD_KDF="${backend.encryption.passwordKdf}"
KDF_MEMORY_MB="${backend.encryption.kdfMemoryMb}"
KDF_ITERATIONS="${backend.encryption.kdfIterations}"
KEY_ROTATION_DAYS="${backend.encryption.keyRotationDays}"
JWT_ALGORITHM="${backend.security.jwtAlgorithm}"
JWT_PRIVATE_KEY="REPLACE_WITH_SIGNING_KEY"
ACCESS_TOKEN_MINUTES="${backend.security.accessTokenMinutes}"
CORS_ALLOWED_ORIGINS="${backend.security.corsOrigins}"
`;
}
