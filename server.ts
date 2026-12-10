import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  UPLOADS_DIR,
  constantTimeEquals,
  getDb,
  getPublicPaymentConfig,
  hashPassword,
  mutateDb,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type SessionTokenPayload,
} from './server/db.ts';
import type {
  Category,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
} from './src/types.ts';

dotenv.config();

const PORT = 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

interface AuthenticatedRequest extends Request {
  auth?: SessionTokenPayload;
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending Verification',
  'Confirmed',
  'Stitching & Finishing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  'cod_pending',
  'awaiting_verification',
  'gateway_pending',
  'verified_paid',
  'failed',
];

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return undefined;
  if (!header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const payload = verifySessionToken(extractBearer(req));
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Unauthorized: Valid admin session required.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireCustomer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const payload = verifySessionToken(extractBearer(req));
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Unauthorized: Customer sign-in required.' });
    return;
  }
  req.auth = payload;
  next();
}

function optionalCustomer(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const payload = verifySessionToken(extractBearer(req));
  if (payload && payload.role === 'customer') {
    req.auth = payload;
  }
  next();
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function normalizePkPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (/^03\d{9}$/.test(cleaned)) return cleaned;
  if (/^\+923\d{9}$/.test(cleaned)) return `0${cleaned.slice(3)}`;
  if (/^923\d{9}$/.test(cleaned)) return `0${cleaned.slice(2)}`;
  return '';
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// Serve uploaded images safely with path confinement & nosniff
app.get('/uploads/:filename', async (req: Request, res: Response) => {
  const filename = req.params.filename;
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).end();
    return;
  }
  try {
    await fs.access(resolved);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.sendFile(resolved);
  } catch {
    res.status(404).end();
  }
});

// Public Storefront Bootstrap
app.get('/api/store/bootstrap', async (_req: Request, res: Response) => {
  const db = await getDb();
  res.json({
    categories: [...db.categories]
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    products: db.products,
    paymentConfig: getPublicPaymentConfig(db.paymentConfig),
    reviews: db.reviews,
  });
});

app.get('/api/products/:slug', async (req: Request, res: Response) => {
  const db = await getDb();
  const product = db.products.find((p) => p.slug === req.params.slug);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product });
});

// Track Order securely by Order Number + Phone Number
app.get('/api/orders/track', async (req: Request, res: Response) => {
  const orderNumber = cleanStr(req.query.orderNumber, 40).toUpperCase();
  const phone = normalizePkPhone(cleanStr(req.query.phone, 24));
  if (!orderNumber || !phone) {
    res.status(400).json({
      error: 'Please enter both your Order Number and Pakistani mobile number (03XXXXXXXXX).',
    });
    return;
  }
  const db = await getDb();
  const order = db.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === orderNumber &&
      normalizePkPhone(o.customerPhone) === phone
  );
  if (!order) {
    res.status(404).json({
      error: 'No order matched that Order Number and phone number.',
    });
    return;
  }
  res.json({ order });
});

// Place Order (Strict server-side price, stock & payment gateway verification)
app.post(
  '/api/orders',
  optionalCustomer,
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const customerName = cleanStr(body.customerName, 100);
    const customerPhone = normalizePkPhone(cleanStr(body.customerPhone, 24));
    const customerEmail = cleanStr(body.customerEmail, 160).toLowerCase();
    const deliveryAddress = cleanStr(body.deliveryAddress, 300);
    const city = cleanStr(body.city, 80);
    const postalCode = cleanStr(body.postalCode, 20);
    const notes = cleanStr(body.notes, 400);
    const paymentMethod = cleanStr(body.paymentMethod, 32) as PaymentMethod;
    const paymentReference = cleanStr(body.paymentReference, 100);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!customerPhone) {
      res.status(400).json({
        error: 'Please enter a valid Pakistani mobile number (e.g., 03427491618).',
      });
      return;
    }
    if (!isValidEmail(customerEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (deliveryAddress.length < 8 || city.length < 2) {
      res.status(400).json({
        error: 'Please provide your complete street address and city.',
      });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 30) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }
    if (
      ![
        'cod',
        'bank_transfer',
        'jazzcash',
        'easypaisa',
        'card_gateway',
      ].includes(paymentMethod)
    ) {
      res.status(400).json({ error: 'Unsupported payment method selected.' });
      return;
    }

    try {
      const createdOrder = await mutateDb((state) => {
        const publicConfig = getPublicPaymentConfig(state.paymentConfig);

        // Enforce real payment gateway checks (never fake success!)
        if (paymentMethod === 'cod' && !publicConfig.codEnabled) {
          throw new Error('Cash on Delivery is currently disabled.');
        }
        if (
          paymentMethod === 'bank_transfer' &&
          !publicConfig.bankTransferEnabled
        ) {
          throw new Error('Bank Transfer is currently unavailable.');
        }
        if (
          paymentMethod === 'bank_transfer' &&
          paymentReference.length < 4
        ) {
          throw new Error(
            'Please enter your Bank or Raast Transaction Reference ID (TID) for verification.'
          );
        }
        if (
          paymentMethod === 'jazzcash' &&
          !publicConfig.jazzcashMerchantConfigured
        ) {
          throw new Error(
            'JazzCash online merchant gateway credentials are not configured on the server yet. Please choose Cash on Delivery, Bank/Raast Transfer, or Order via WhatsApp.'
          );
        }
        if (
          paymentMethod === 'easypaisa' &&
          !publicConfig.easypaisaMerchantConfigured
        ) {
          throw new Error(
            'Easypaisa online merchant gateway credentials are not configured on the server yet. Please choose Cash on Delivery, Bank/Raast Transfer, or Order via WhatsApp.'
          );
        }
        if (
          paymentMethod === 'card_gateway' &&
          !publicConfig.cardGatewayConfigured
        ) {
          throw new Error(
            'Online Card Gateway (Safepay/PayFast) API keys are not configured on the server yet. Please choose Cash on Delivery, Bank/Raast Transfer, or Order via WhatsApp.'
          );
        }

        const orderItems: OrderItem[] = [];
        let subtotal = 0;

        for (const raw of rawItems) {
          if (!raw || typeof raw !== 'object') {
            throw new Error('Invalid cart item payload.');
          }
          const itemObj = raw as Record<string, unknown>;
          const productId = cleanStr(itemObj.productId, 80);
          const size = cleanStr(itemObj.size, 32);
          const color = cleanStr(itemObj.color, 48);
          const quantity = Number(itemObj.quantity);

          if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
            throw new Error('Invalid item quantity.');
          }

          const product = state.products.find((p) => p.id === productId);
          if (!product) {
            throw new Error(`One of the selected items is no longer available.`);
          }
          if (product.stock < quantity) {
            throw new Error(
              `Insufficient stock for ${product.name} (${product.stock} left).`
            );
          }
          if (!product.sizes.includes(size)) {
            throw new Error(`Invalid size selected for ${product.name}.`);
          }
          const validColor = product.colors.find((c) => c.name === color);
          if (!validColor) {
            throw new Error(`Invalid colour selected for ${product.name}.`);
          }

          orderItems.push({
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            price: product.price,
            quantity,
            size,
            color,
            imageUrl: product.images[0]?.url || '',
          });
          subtotal += product.price * quantity;
        }

        // Decrement stock only after all validations pass
        for (const item of orderItems) {
          const product = state.products.find((p) => p.id === item.productId);
          if (product) {
            product.stock -= item.quantity;
          }
        }

        const shippingFee =
          subtotal >= state.paymentConfig.freeShippingThreshold
            ? 0
            : state.paymentConfig.standardShippingFee;
        const totalAmount = subtotal + shippingFee;

        state.orderCounter += 1;
        const now = new Date().toISOString();

        let paymentStatus: PaymentStatus = 'cod_pending';
        if (paymentMethod === 'bank_transfer') {
          paymentStatus = 'awaiting_verification';
        } else if (
          paymentMethod === 'jazzcash' ||
          paymentMethod === 'easypaisa' ||
          paymentMethod === 'card_gateway'
        ) {
          paymentStatus = 'gateway_pending';
        }

        const newOrder: Order = {
          id: `ord-${crypto.randomUUID()}`,
          orderNumber: `SBM-2026-${state.orderCounter}`,
          customerId: req.auth?.sub,
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress,
          city,
          postalCode: postalCode || undefined,
          notes: notes || undefined,
          items: orderItems,
          subtotal,
          shippingFee,
          totalAmount,
          paymentMethod,
          paymentStatus,
          paymentReference: paymentReference || undefined,
          status: 'Pending Verification',
          createdAt: now,
          updatedAt: now,
        };

        state.orders.unshift(newOrder);
        return newOrder;
      });

      res.status(201).json({ order: createdOrder });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to process order.';
      res.status(400).json({ error: message });
    }
  }
);

// Newsletter Subscription
app.post('/api/newsletter', async (req: Request, res: Response) => {
  const email = cleanStr(req.body?.email, 160).toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  await mutateDb((state) => {
    const exists = state.newsletterSubscribers.some((s) => s.email === email);
    if (!exists) {
      state.newsletterSubscribers.unshift({
        id: `sub-${crypto.randomUUID()}`,
        email,
        createdAt: new Date().toISOString(),
      });
    }
  });
  res.json({ subscribed: true, email });
});

// Contact Form Submission
app.post('/api/contact', async (req: Request, res: Response) => {
  const name = cleanStr(req.body?.name, 100);
  const email = cleanStr(req.body?.email, 160).toLowerCase();
  const phone = normalizePkPhone(cleanStr(req.body?.phone, 24));
  const subject = cleanStr(req.body?.subject, 140);
  const message = cleanStr(req.body?.message, 1500);

  if (name.length < 2 || !isValidEmail(email) || message.length < 8) {
    res.status(400).json({
      error: 'Please enter your name, valid email, and inquiry message.',
    });
    return;
  }

  await mutateDb((state) => {
    state.contactMessages.unshift({
      id: `msg-${crypto.randomUUID()}`,
      name,
      email,
      phone: phone || cleanStr(req.body?.phone, 24),
      subject: subject || 'Boutique Inquiry',
      message,
      createdAt: new Date().toISOString(),
    });
  });

  res.status(201).json({ received: true });
});

// Customer Authentication & Account Routes
app.post('/api/auth/register', async (req: Request, res: Response) => {
  const name = cleanStr(req.body?.name, 100);
  const email = cleanStr(req.body?.email, 160).toLowerCase();
  const phone = normalizePkPhone(cleanStr(req.body?.phone, 24));
  const city = cleanStr(req.body?.city, 80) || 'Gujrat';
  const address = cleanStr(req.body?.address, 300);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!phone) {
    res.status(400).json({
      error: 'Please enter a valid Pakistani mobile number (03XXXXXXXXX).',
    });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({
      error: 'Password must be between 6 and 128 characters.',
    });
    return;
  }

  try {
    const customer = await mutateDb((state) => {
      const existing = state.customers.find((c) => c.email === email);
      if (existing) {
        throw new Error('An account with this email already exists.');
      }
      const created = {
        id: `cust-${crypto.randomUUID()}`,
        name,
        email,
        phone,
        city,
        address,
        wishlist: [] as string[],
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      state.customers.unshift(created);
      return created;
    });

    const token = signSessionToken({
      sub: customer.id,
      role: 'customer',
      email: customer.email,
    });
    const { passwordHash: _omit, ...profile } = customer;
    res.status(201).json({ token, customer: profile });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Registration failed.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const email = cleanStr(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = await getDb();
  const customer = db.customers.find((c) => c.email === email);
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signSessionToken({
    sub: customer.id,
    role: 'customer',
    email: customer.email,
  });
  const { passwordHash: _omit, ...profile } = customer;
  res.json({ token, customer: profile });
});

app.get(
  '/api/account/me',
  requireCustomer,
  async (req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { passwordHash: _omit, ...profile } = customer;
    const orders = db.orders.filter(
      (o) =>
        o.customerId === customer.id ||
        o.customerEmail.toLowerCase() === customer.email.toLowerCase()
    );
    res.json({ customer: profile, orders });
  }
);

app.patch(
  '/api/account/profile',
  requireCustomer,
  async (req: AuthenticatedRequest, res: Response) => {
    const name = cleanStr(req.body?.name, 100);
    const phone = normalizePkPhone(cleanStr(req.body?.phone, 24));
    const city = cleanStr(req.body?.city, 80);
    const address = cleanStr(req.body?.address, 300);

    if (name.length < 2 || !phone || city.length < 2) {
      res.status(400).json({
        error: 'Name, valid Pakistani phone number, and city are required.',
      });
      return;
    }

    const updated = await mutateDb((state) => {
      const customer = state.customers.find((c) => c.id === req.auth?.sub);
      if (!customer) throw new Error('Account not found.');
      customer.name = name;
      customer.phone = phone;
      customer.city = city;
      customer.address = address;
      const { passwordHash: _omit, ...profile } = customer;
      return profile;
    });

    res.json({ customer: updated });
  }
);

app.put(
  '/api/account/wishlist',
  requireCustomer,
  async (req: AuthenticatedRequest, res: Response) => {
    const rawList: unknown[] = Array.isArray(req.body?.wishlist)
      ? req.body.wishlist
      : [];
    const sanitized = rawList
      .filter((id: unknown): id is string => typeof id === 'string' && id.length <= 80)
      .slice(0, 60);

    const updated = await mutateDb((state) => {
      const customer = state.customers.find((c) => c.id === req.auth?.sub);
      if (!customer) throw new Error('Account not found.');
      customer.wishlist = Array.from(new Set(sanitized));
      return customer.wishlist;
    });

    res.json({ wishlist: updated });
  }
);

// Admin Authentication (supports env ADMIN_PASSCODE or atomic first-run claim)
app.get('/api/admin/auth-status', async (_req: Request, res: Response) => {
  const db = await getDb();
  const envPass = process.env.ADMIN_PASSCODE?.trim() || '';
  const hasEnv = envPass.length > 0;
  const hasClaimed = Boolean(db.adminCredentialHash);

  res.json({
    configured: hasEnv || hasClaimed,
    requiresFirstRunSetup: !hasEnv && !hasClaimed,
    envOverride: hasEnv,
  });
});

app.post('/api/admin/claim', async (req: Request, res: Response) => {
  const envPass = process.env.ADMIN_PASSCODE?.trim() || '';
  if (envPass.length > 0) {
    res.status(409).json({
      error: 'Admin passcode is already managed via server environment configuration.',
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({
      error: 'Admin password must be between 8 and 128 characters.',
    });
    return;
  }

  try {
    await mutateDb((state) => {
      if (state.adminCredentialHash) {
        throw new Error('Admin password has already been claimed.');
      }
      state.adminCredentialHash = hashPassword(password);
    });

    const token = signSessionToken({ sub: 'admin', role: 'admin' });
    res.status(201).json({ token });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to claim admin.';
    res.status(409).json({ error: msg });
  }
});

app.post('/api/admin/login', async (req: Request, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Passcode is required.' });
    return;
  }

  const envPass = process.env.ADMIN_PASSCODE?.trim() || '';
  if (envPass.length > 0) {
    if (!constantTimeEquals(password, envPass)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    const token = signSessionToken({ sub: 'admin', role: 'admin' });
    res.json({ token });
    return;
  }

  const db = await getDb();
  if (!db.adminCredentialHash) {
    res.status(409).json({
      error: 'No admin password claimed yet. Complete first-run setup first.',
    });
    return;
  }

  if (!verifyPassword(password, db.adminCredentialHash)) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }

  const token = signSessionToken({ sub: 'admin', role: 'admin' });
  res.json({ token });
});

// Protected Admin Dashboard Endpoints
app.get(
  '/api/admin/overview',
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    const safeCustomers = db.customers.map(({ passwordHash: _omit, ...c }) => c);
    res.json({
      products: db.products,
      categories: [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder),
      orders: db.orders,
      customers: safeCustomers,
      contactMessages: db.contactMessages,
      newsletterSubscribers: db.newsletterSubscribers,
      paymentConfig: getPublicPaymentConfig(db.paymentConfig),
    });
  }
);

app.post(
  '/api/admin/upload',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl
    );
    if (!match) {
      res.status(400).json({
        error: 'Only valid JPEG, PNG, or WEBP base64 image payloads are accepted.',
      });
      return;
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length < 32 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({
        error: 'Image size must be under 2 MB.',
      });
      return;
    }

    // Verify file magic bytes
    let ext = '';
    if (
      mime === 'image/jpeg' &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      ext = 'jpg';
    } else if (
      mime === 'image/png' &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      ext = 'png';
    } else if (
      mime === 'image/webp' &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      ext = 'webp';
    } else {
      res.status(400).json({
        error: 'File content did not match the declared image format.',
      });
      return;
    }

    const filename = `sbm-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Invalid upload path.' });
      return;
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    await fs.writeFile(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  }
);

app.post(
  '/api/admin/products',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    const name = cleanStr(b.name, 140);
    const nameUr = cleanStr(b.nameUr, 140) || name;
    const categorySlug = cleanStr(b.categorySlug, 80);
    const description = cleanStr(b.description, 1500);
    const descriptionUr = cleanStr(b.descriptionUr, 1500) || description;
    const fabric = cleanStr(b.fabric, 120) || 'Pure Silk & Organza';
    const embroidery = cleanStr(b.embroidery, 140) || 'Handcrafted Zari & Tilla';
    const pieces = cleanStr(b.pieces, 120) || '3-Piece Ensemble';
    const sku = cleanStr(b.sku, 40) || `SBM-${Date.now().toString().slice(-5)}`;
    const price = Number(b.price);
    const compareAtPrice =
      b.compareAtPrice !== undefined && b.compareAtPrice !== ''
        ? Number(b.compareAtPrice)
        : undefined;
    const stock = Number(b.stock);
    const sizes = Array.isArray(b.sizes)
      ? b.sizes.map((s) => cleanStr(s, 30)).filter(Boolean)
      : ['S', 'M', 'L'];
    const colors = Array.isArray(b.colors)
      ? b.colors
          .filter((c): c is { name: string; hex: string } => Boolean(c && typeof c === 'object'))
          .map((c) => ({
            name: cleanStr(c.name, 40),
            hex: /^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : '#141417',
          }))
          .filter((c) => c.name.length > 0)
      : [{ name: 'Obsidian Black', hex: '#141417' }];
    const images = Array.isArray(b.images)
      ? b.images
          .filter((img): img is { url: string; alt?: string; variantLabel?: string } =>
            Boolean(img && typeof img === 'object')
          )
          .map((img) => ({
            url: cleanStr(img.url, 300),
            alt: cleanStr(img.alt, 160) || name,
            variantLabel: cleanStr(img.variantLabel, 60) || undefined,
          }))
          .filter(
            (img) =>
              img.url.startsWith('/src/assets/images/') ||
              img.url.startsWith('/uploads/') ||
              img.url.startsWith('https://')
          )
      : [];

    if (
      name.length < 3 ||
      !Number.isFinite(price) ||
      price < 500 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      sizes.length === 0 ||
      images.length === 0
    ) {
      res.status(400).json({
        error:
          'Product name, valid price (PKR >= 500), integer stock, at least one size, and at least one image are required.',
      });
      return;
    }

    const created = await mutateDb((state) => {
      const category = state.categories.find((c) => c.slug === categorySlug);
      const product: Product = {
        id: `prod-${crypto.randomUUID().slice(0, 8)}`,
        slug: `${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`,
        sku,
        name,
        nameUr,
        categorySlug: category ? category.slug : 'luxury-pret',
        categoryName: category ? category.name : 'Luxury Pret',
        description,
        descriptionUr,
        fabric,
        embroidery,
        pieces,
        price: Math.round(price),
        compareAtPrice:
          compareAtPrice && Number.isFinite(compareAtPrice) && compareAtPrice > price
            ? Math.round(compareAtPrice)
            : undefined,
        sizes,
        colors: colors.length > 0 ? colors : [{ name: 'Obsidian Black', hex: '#141417' }],
        stock,
        images,
        isNewArrival: Boolean(b.isNewArrival),
        isBestSeller: Boolean(b.isBestSeller),
        isFeatured: Boolean(b.isFeatured),
        isSpecialOffer: Boolean(b.isSpecialOffer),
        createdAt: new Date().toISOString(),
      };
      state.products.unshift(product);
      return product;
    });

    res.status(201).json({ product: created });
  }
);

app.patch(
  '/api/admin/products/:id',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    try {
      const updated = await mutateDb((state) => {
        const product = state.products.find((p) => p.id === req.params.id);
        if (!product) throw new Error('Product not found.');

        if (typeof b.name === 'string' && b.name.trim().length >= 3) {
          product.name = cleanStr(b.name, 140);
        }
        if (typeof b.nameUr === 'string' && b.nameUr.trim()) {
          product.nameUr = cleanStr(b.nameUr, 140);
        }
        if (typeof b.description === 'string' && b.description.trim()) {
          product.description = cleanStr(b.description, 1500);
        }
        if (typeof b.fabric === 'string' && b.fabric.trim()) {
          product.fabric = cleanStr(b.fabric, 120);
        }
        if (typeof b.embroidery === 'string' && b.embroidery.trim()) {
          product.embroidery = cleanStr(b.embroidery, 140);
        }
        if (typeof b.categorySlug === 'string') {
          const cat = state.categories.find((c) => c.slug === b.categorySlug);
          if (cat) {
            product.categorySlug = cat.slug;
            product.categoryName = cat.name;
          }
        }
        if (b.price !== undefined) {
          const price = Number(b.price);
          if (!Number.isFinite(price) || price < 500) {
            throw new Error('Price must be at least PKR 500.');
          }
          product.price = Math.round(price);
        }
        if (b.compareAtPrice !== undefined) {
          if (b.compareAtPrice === null || b.compareAtPrice === '') {
            product.compareAtPrice = undefined;
          } else {
            const cmp = Number(b.compareAtPrice);
            product.compareAtPrice =
              Number.isFinite(cmp) && cmp > product.price ? Math.round(cmp) : undefined;
          }
        }
        if (b.stock !== undefined) {
          const stock = Number(b.stock);
          if (!Number.isInteger(stock) || stock < 0) {
            throw new Error('Stock must be a non-negative integer.');
          }
          product.stock = stock;
        }
        if (Array.isArray(b.sizes)) {
          const sizes = b.sizes.map((s) => cleanStr(s, 30)).filter(Boolean);
          if (sizes.length > 0) product.sizes = sizes;
        }
        if (Array.isArray(b.images)) {
          const imgs = b.images
            .filter((img): img is { url: string; alt?: string; variantLabel?: string } =>
              Boolean(img && typeof img === 'object')
            )
            .map((img) => ({
              url: cleanStr(img.url, 300),
              alt: cleanStr(img.alt, 160) || product.name,
              variantLabel: cleanStr(img.variantLabel, 60) || undefined,
            }))
            .filter(
              (img) =>
                img.url.startsWith('/src/assets/images/') ||
                img.url.startsWith('/uploads/') ||
                img.url.startsWith('https://')
            );
          if (imgs.length > 0) product.images = imgs;
        }
        if (typeof b.isNewArrival === 'boolean') product.isNewArrival = b.isNewArrival;
        if (typeof b.isBestSeller === 'boolean') product.isBestSeller = b.isBestSeller;
        if (typeof b.isFeatured === 'boolean') product.isFeatured = b.isFeatured;
        if (typeof b.isSpecialOffer === 'boolean') product.isSpecialOffer = b.isSpecialOffer;

        return product;
      });
      res.json({ product: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Update failed.';
      res.status(400).json({ error: msg });
    }
  }
);

app.delete(
  '/api/admin/products/:id',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const removed = await mutateDb((state) => {
      const idx = state.products.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return false;
      state.products.splice(idx, 1);
      return true;
    });
    if (!removed) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ deleted: true });
  }
);

app.patch(
  '/api/admin/orders/:id',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const status = req.body?.status as OrderStatus | undefined;
    const paymentStatus = req.body?.paymentStatus as PaymentStatus | undefined;

    if (status && !VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    if (paymentStatus && !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      res.status(400).json({ error: 'Invalid payment status.' });
      return;
    }

    try {
      const updated = await mutateDb((state) => {
        const order = state.orders.find((o) => o.id === req.params.id);
        if (!order) throw new Error('Order not found.');
        if (status) order.status = status;
        if (paymentStatus) order.paymentStatus = paymentStatus;
        order.updatedAt = new Date().toISOString();
        return order;
      });
      res.json({ order: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update order.';
      res.status(404).json({ error: msg });
    }
  }
);

app.post(
  '/api/admin/categories',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const name = cleanStr(req.body?.name, 80);
    const nameUr = cleanStr(req.body?.nameUr, 80) || name;
    const description = cleanStr(req.body?.description, 300);
    const descriptionUr = cleanStr(req.body?.descriptionUr, 300) || description;
    if (name.length < 2) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }

    const category = await mutateDb((state) => {
      const slug = slugify(name);
      if (state.categories.some((c) => c.slug === slug)) {
        throw new Error('A category with this name already exists.');
      }
      const cat: Category = {
        id: `cat-${crypto.randomUUID().slice(0, 8)}`,
        slug,
        name,
        nameUr,
        description,
        descriptionUr,
        active: true,
        sortOrder: state.categories.length + 1,
      };
      state.categories.push(cat);
      return cat;
    });

    res.status(201).json({ category });
  }
);

app.patch(
  '/api/admin/categories/:id',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const updated = await mutateDb((state) => {
        const cat = state.categories.find((c) => c.id === req.params.id);
        if (!cat) throw new Error('Category not found.');
        if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
          cat.name = cleanStr(req.body.name, 80);
        }
        if (typeof req.body?.nameUr === 'string' && req.body.nameUr.trim()) {
          cat.nameUr = cleanStr(req.body.nameUr, 80);
        }
        if (typeof req.body?.description === 'string') {
          cat.description = cleanStr(req.body.description, 300);
        }
        if (typeof req.body?.active === 'boolean') {
          cat.active = req.body.active;
        }
        return cat;
      });
      res.json({ category: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update category.';
      res.status(404).json({ error: msg });
    }
  }
);

app.patch(
  '/api/admin/payment-config',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    const updated = await mutateDb((state) => {
      const cfg = state.paymentConfig;
      if (typeof b.codEnabled === 'boolean') cfg.codEnabled = b.codEnabled;
      if (typeof b.bankTransferEnabled === 'boolean') {
        cfg.bankTransferEnabled = b.bankTransferEnabled;
      }
      if (b.freeShippingThreshold !== undefined) {
        const n = Number(b.freeShippingThreshold);
        if (Number.isFinite(n) && n >= 0) cfg.freeShippingThreshold = Math.round(n);
      }
      if (b.standardShippingFee !== undefined) {
        const n = Number(b.standardShippingFee);
        if (Number.isFinite(n) && n >= 0) cfg.standardShippingFee = Math.round(n);
      }
      if (typeof b.bankName === 'string') cfg.bankName = cleanStr(b.bankName, 120);
      if (typeof b.accountTitle === 'string') {
        cfg.accountTitle = cleanStr(b.accountTitle, 120);
      }
      if (typeof b.iban === 'string') cfg.iban = cleanStr(b.iban, 120);
      if (typeof b.raastId === 'string') cfg.raastId = cleanStr(b.raastId, 60);
      if (typeof b.jazzcashTillNumber === 'string') {
        cfg.jazzcashTillNumber = cleanStr(b.jazzcashTillNumber, 60);
      }
      if (typeof b.easypaisaNumber === 'string') {
        cfg.easypaisaNumber = cleanStr(b.easypaisaNumber, 60);
      }
      return getPublicPaymentConfig(cfg);
    });

    res.json({ paymentConfig: updated });
  }
);

async function startServer(): Promise<void> {
  await getDb();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SBM FASHION server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SBM FASHION server:', err);
  process.exit(1);
});
