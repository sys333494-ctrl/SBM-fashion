import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  Category,
  ContactMessage,
  CustomerProfile,
  CustomerReview,
  NewsletterSubscriber,
  Order,
  PaymentGatewayConfig,
  Product,
} from '../src/types.ts';
import {
  SEED_CATEGORIES,
  SEED_PAYMENT_CONFIG,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from './seedData.ts';

export interface StoredCustomer extends CustomerProfile {
  passwordHash: string;
}

export interface StoredPaymentConfig {
  codEnabled: boolean;
  freeShippingThreshold: number;
  standardShippingFee: number;
  bankTransferEnabled: boolean;
  bankName: string;
  accountTitle: string;
  iban: string;
  raastId: string;
  jazzcashTillNumber: string;
  easypaisaNumber: string;
}

export interface DatabaseState {
  adminCredentialHash: string | null;
  orderCounter: number;
  categories: Category[];
  products: Product[];
  orders: Order[];
  customers: StoredCustomer[];
  reviews: CustomerReview[];
  contactMessages: ContactMessage[];
  newsletterSubscribers: NewsletterSubscriber[];
  paymentConfig: StoredPaymentConfig;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'sbm_database.json');

let dbCache: DatabaseState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function createInitialState(): DatabaseState {
  return {
    adminCredentialHash: null,
    orderCounter: 1040,
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    orders: [],
    customers: [],
    reviews: SEED_REVIEWS,
    contactMessages: [],
    newsletterSubscribers: [],
    paymentConfig: { ...SEED_PAYMENT_CONFIG },
  };
}

async function ensureDirs(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export async function getDb(): Promise<DatabaseState> {
  if (dbCache) {
    return dbCache;
  }
  await ensureDirs();
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    const base = createInitialState();
    dbCache = {
      ...base,
      ...parsed,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : base.categories,
      products:
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products
          : base.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      reviews:
        Array.isArray(parsed.reviews) && parsed.reviews.length > 0
          ? parsed.reviews
          : base.reviews,
      contactMessages: Array.isArray(parsed.contactMessages)
        ? parsed.contactMessages
        : [],
      newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers)
        ? parsed.newsletterSubscribers
        : [],
      paymentConfig: {
        ...base.paymentConfig,
        ...(parsed.paymentConfig ?? {}),
      },
    };
    return dbCache;
  } catch {
    dbCache = createInitialState();
    await persistDb(dbCache);
    return dbCache;
  }
}

async function persistDb(state: DatabaseState): Promise<void> {
  await ensureDirs();
  const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tmpFile, DB_FILE);
}

export async function mutateDb<T>(
  mutator: (state: DatabaseState) => Promise<T> | T
): Promise<T> {
  let result!: T;
  let caughtError: unknown = null;

  const task = writeQueue.then(async () => {
    try {
      const state = await getDb();
      result = await mutator(state);
      await persistDb(state);
    } catch (err) {
      caughtError = err;
    }
  });

  writeQueue = task.then(
    () => undefined,
    () => undefined
  );

  await task;
  if (caughtError !== null) {
    throw caughtError;
  }
  return result;
}

export function getPublicPaymentConfig(
  stored: StoredPaymentConfig
): PaymentGatewayConfig {
  const jazzcashConfigured = Boolean(
    process.env.JAZZCASH_MERCHANT_ID &&
      process.env.JAZZCASH_PASSWORD &&
      process.env.JAZZCASH_INTEGRITY_SALT
  );
  const easypaisaConfigured = Boolean(
    process.env.EASYPAISA_STORE_ID && process.env.EASYPAISA_HASH_KEY
  );
  const cardConfigured = Boolean(process.env.SAFEPAY_API_KEY);

  return {
    ...stored,
    jazzcashMerchantConfigured: jazzcashConfigured,
    easypaisaMerchantConfigured: easypaisaConfigured,
    cardGatewayConfigured: cardConfigured,
  };
}

// Password & Token Security Helpers
const RUNTIME_SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export interface SessionTokenPayload {
  sub: string;
  role: 'admin' | 'customer';
  email?: string;
  exp: number;
}

export function signSessionToken(
  payload: Omit<SessionTokenPayload, 'exp'>,
  ttlSeconds = 60 * 60 * 12
): string {
  const fullPayload: SessionTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (parsed.role !== 'admin' && parsed.role !== 'customer') return null;
    return parsed;
  } catch {
    return null;
  }
}
