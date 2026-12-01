import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  canOwnerTransitionStatus,
  hashServerPassword,
  isStrongServerPassword,
  isValidImageUrl,
  signAdminToken,
  verifyAdminToken,
  verifyPlaintextTimingSafe,
  verifyServerPassword,
} from './server/auth.ts';
import { readServerStore, writeServerStore } from './server/store.ts';
import type { CarFilterState, CarListing, ListingStatus, SortOption, UserProfile } from './src/types/car.ts';
import { computeMarketplaceStats, DEFAULT_FILTER_STATE, filterAndSortCars } from './src/utils/carFilters.ts';
import {
  evaluateRateLimit,
  recordRateLimitFailure,
  type RateLimitEntry,
} from './src/utils/passwordSecurity.ts';

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'elow9020@gmail.com').trim().toLowerCase();
const ENV_ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();

const LOGIN_RATE_CONFIG = {
  maxAttempts: 5,
  windowMs: 10 * 60 * 1000,
  lockoutMs: 60 * 1000,
};

const rateLimits = new Map<string, RateLimitEntry>();

interface CallerContext {
  id: string;
  email: string;
  full_name: string;
  isAdmin: boolean;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function buildAdminProfile(email = ADMIN_EMAIL): UserProfile {
  const store = readServerStore();
  const existing = store.users.find(
    (u) => u.id === 'user-admin-1' || u.email?.toLowerCase() === email.toLowerCase()
  );
  if (existing) {
    return {
      ...existing,
      email,
      email_verified: true,
      roles: Array.from(new Set([...existing.roles, 'admin'])),
    };
  }
  return {
    id: 'user-admin-1',
    email,
    full_name: 'Avtora Admin',
    phone: '+998909990011',
    city: 'Toshkent',
    email_verified: true,
    created_at: new Date().toISOString(),
    roles: ['user', 'admin'],
  };
}

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function setAdminSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie('avtora_admin_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 12 * 60 * 60 * 1000,
  });
}

async function resolveCaller(req: Request): Promise<CallerContext | null> {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = readCookie(req, 'avtora_admin_session');
  const token = bearerToken || cookieToken;
  if (!token) return null;

  // 1. Server-signed HMAC admin Bearer or HttpOnly cookie token
  const adminPayload = verifyAdminToken(token, SESSION_SECRET);
  if (adminPayload && adminPayload.email.toLowerCase() === ADMIN_EMAIL) {
    return {
      id: adminPayload.sub,
      email: adminPayload.email,
      full_name: 'Avtora Admin',
      isAdmin: true,
    };
  }

  if (!bearerToken) return null;

  // 2. Verified Supabase Auth JWT
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const sbUser = (await res.json()) as {
          id?: string;
          email?: string;
          email_confirmed_at?: string | null;
          user_metadata?: { full_name?: string };
        };
        if (sbUser.id && sbUser.email && sbUser.email_confirmed_at) {
          const emailLower = sbUser.email.toLowerCase();
          const store = readServerStore();
          const storedUser = store.users.find(
            (u) => u.id === sbUser.id || u.email?.toLowerCase() === emailLower
          );
          const isAdmin =
            emailLower === ADMIN_EMAIL ||
            Boolean(storedUser?.roles.includes('admin') || storedUser?.roles.includes('moderator'));
          return {
            id: sbUser.id,
            email: emailLower,
            full_name:
              sbUser.user_metadata?.full_name ||
              storedUser?.full_name ||
              emailLower.split('@')[0] ||
              'Foydalanuvchi',
            isAdmin,
          };
        }
      }
    } catch {
      // ignore network error and fail closed
    }
  }

  return null;
}

const carPayloadSchema = z.object({
  brand: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  trim: z.string().trim().max(60).optional().default(''),
  year: z.coerce.number().int().min(1970).max(2030),
  price: z.coerce.number().positive(),
  currency: z.enum(['UZS', 'USD']),
  negotiable: z.boolean(),
  exchange_possible: z.boolean(),
  credit_available: z.boolean(),
  mileage: z.coerce.number().min(0).max(2_000_000),
  fuel: z.enum(['Benzin', 'Dizel', 'Gaz/Metan', 'Gibrid', 'Elektr']),
  transmission: z.enum(['Mexanika', 'Avtomat']),
  body_type: z.enum([
    'Sedan',
    'SUV',
    'Krossover',
    'Krossover / SUV',
    'Xetchbek',
    'Universal',
    'Kupe',
    'Kabriolet',
    'Miniven',
    'Pikap',
  ]),
  engine_volume: z.string().trim().min(1).max(50),
  engine_power: z.coerce.number().int().min(20).max(2000).nullable().optional(),
  gas_equipment: z
    .enum(["Gaz o'rnatilmagan", 'Metan (4-avlod)', 'Metan (3-avlod)', 'Propan'])
    .optional(),
  drive_type: z.enum(['Old', 'Orqa', "To'liq (AWD)"]),
  color: z.string().trim().min(1).max(40),
  paint_condition: z.enum([
    "Toza (bo'yalmagan)",
    "Qisman bo'yalgan (kosmetik)",
    "To'liq bo'yalgan",
  ]),
  paint_details: z.record(z.string().max(40), z.enum(['clean', 'painted', 'replaced'])).optional(),
  owners_count: z.coerce.number().int().min(1).max(20),
  vin: z.string().trim().max(20).optional().default(''),
  features: z.array(z.string().trim().max(60)).max(30).optional().default([]),
  maintenance_notes: z.array(z.string().trim().max(80)).max(15).optional().default([]),
  deal_notes: z.string().trim().max(240).optional().default(''),
  seller_type: z.enum(['Jismoniy shaxs', 'Avtosalon / Diler']).optional(),
  viewing_hours: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().min(15).max(2500),
  city: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(7).max(30),
  telegram: z.string().trim().max(64).default(''),
  seller_name: z.string().trim().max(80).optional(),
  images: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        url: z.string().trim().refine(isValidImageUrl, 'Yaroqsiz surat havolasi'),
        is_cover: z.boolean(),
        angle_label: z.string().trim().max(40).optional(),
      })
    )
    .min(1)
    .max(15),
});

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  // Basic security headers for API responses
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // --- Admin Auth & Bootstrap Routes ---
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const store = readServerStore();
    const hasEnvPassword = Boolean(ENV_ADMIN_PASSWORD);
    const isClaimed = Boolean(store.adminCredentialHash);
    res.json({
      adminEmail: ADMIN_EMAIL,
      hasEnvPassword,
      isClaimed,
      bootstrapAvailable: !hasEnvPassword && !isClaimed,
    });
  });

  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    const ipKey = `bootstrap:${getClientIp(req)}`;
    const rate = evaluateRateLimit(rateLimits.get(ipKey), LOGIN_RATE_CONFIG);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Juda ko'p urinish. ${rate.remainingSeconds} soniyadan keyin qayta urinib ko'ring.`,
      });
      return;
    }

    const store = readServerStore();
    if (ENV_ADMIN_PASSWORD || store.adminCredentialHash) {
      res.status(403).json({
        error: "Admin paroli allaqachon o'rnatilgan. Kirish oynasidan foydalaning.",
      });
      return;
    }

    const schema = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(8).max(128),
        confirmPassword: z.string().min(8).max(128),
      })
      .refine((v) => v.password === v.confirmPassword, {
        message: 'Parollar mos kelmadi',
      });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      rateLimits.set(ipKey, recordRateLimitFailure(rateLimits.get(ipKey), LOGIN_RATE_CONFIG));
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Ma'lumotlarni tekshiring",
      });
      return;
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    if (normalizedEmail !== ADMIN_EMAIL) {
      rateLimits.set(ipKey, recordRateLimitFailure(rateLimits.get(ipKey), LOGIN_RATE_CONFIG));
      res.status(403).json({
        error: 'Faqat belgilangan administrator emaili faollashtirilishi mumkin.',
      });
      return;
    }

    if (!isStrongServerPassword(parsed.data.password, normalizedEmail)) {
      res.status(400).json({
        error: 'Parol kamida 8 ta belgi, katta/kichik harf va raqamdan iborat bo‘lishi kerak.',
      });
      return;
    }

    const hash = await hashServerPassword(parsed.data.password);
    const freshStore = readServerStore();
    if (freshStore.adminCredentialHash) {
      res.status(409).json({ error: "Admin paroli allaqachon o'rnatilgan." });
      return;
    }

    freshStore.adminCredentialHash = hash;
    writeServerStore(freshStore);
    rateLimits.delete(ipKey);

    const token = signAdminToken(ADMIN_EMAIL, SESSION_SECRET);
    setAdminSessionCookie(req, res, token);
    res.status(201).json({
      token,
      user: buildAdminProfile(ADMIN_EMAIL),
    });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const schema = z.object({
      email: z.string().trim().email(),
      password: z.string().min(1).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Email va parolni to'g'ri kiriting" });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const ip = getClientIp(req);
    const rateKey = `admin_login:${ip}:${email}`;
    const rate = evaluateRateLimit(rateLimits.get(rateKey), LOGIN_RATE_CONFIG);
    if (!rate.allowed) {
      res.status(429).json({
        remainingSeconds: rate.remainingSeconds,
        error: `Juda ko'p muvaffaqiyatsiz urinish. ${rate.remainingSeconds} soniyadan keyin qayta urining.`,
      });
      return;
    }

    if (email !== ADMIN_EMAIL) {
      rateLimits.set(rateKey, recordRateLimitFailure(rateLimits.get(rateKey), LOGIN_RATE_CONFIG));
      res.status(401).json({ error: "Email yoki parol noto'g'ri" });
      return;
    }

    const store = readServerStore();
    if (!ENV_ADMIN_PASSWORD && !store.adminCredentialHash) {
      res.status(428).json({
        code: 'ADMIN_NOT_CLAIMED',
        error: "Admin hisobi hali faollashtirilmagan. Birinchi kirish parolini o'rnating.",
      });
      return;
    }

    let valid = false;
    if (ENV_ADMIN_PASSWORD) {
      // Configured process.env password always takes precedence
      valid = verifyPlaintextTimingSafe(parsed.data.password, ENV_ADMIN_PASSWORD);
    } else if (store.adminCredentialHash) {
      valid = await verifyServerPassword(parsed.data.password, store.adminCredentialHash);
    }

    if (!valid) {
      const nextRate = recordRateLimitFailure(rateLimits.get(rateKey), LOGIN_RATE_CONFIG);
      rateLimits.set(rateKey, nextRate);
      const after = evaluateRateLimit(nextRate, LOGIN_RATE_CONFIG);
      if (!after.allowed) {
        res.status(429).json({
          remainingSeconds: after.remainingSeconds,
          error: `Juda ko'p urinish. ${after.remainingSeconds} soniyadan keyin qayta urining.`,
        });
        return;
      }
      res.status(401).json({ error: "Email yoki parol noto'g'ri" });
      return;
    }

    rateLimits.delete(rateKey);
    const token = signAdminToken(ADMIN_EMAIL, SESSION_SECRET);
    setAdminSessionCookie(req, res, token);
    res.json({
      token,
      user: buildAdminProfile(ADMIN_EMAIL),
    });
  });

  app.post('/api/admin/logout', (_req: Request, res: Response) => {
    res.clearCookie('avtora_admin_session', { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/admin/session', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user: buildAdminProfile(caller.email) });
  });

  app.get('/api/admin/me', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(401).json({ error: 'Administrator sessiyasi topilmadi' });
      return;
    }
    res.json({ user: buildAdminProfile(caller.email) });
  });

  app.post('/api/admin/change-password', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Ruxsat rad etildi' });
      return;
    }
    if (ENV_ADMIN_PASSWORD) {
      res.status(400).json({
        error: "Admin paroli server muhiti sozlamalari (Secrets) orqali boshqariladi.",
      });
      return;
    }

    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Parol ma'lumotlarini tekshiring" });
      return;
    }

    const store = readServerStore();
    if (!store.adminCredentialHash) {
      res.status(400).json({ error: 'Admin paroli hali sozlanmagan' });
      return;
    }
    const ok = await verifyServerPassword(parsed.data.currentPassword, store.adminCredentialHash);
    if (!ok) {
      res.status(400).json({ error: "Joriy parol noto'g'ri" });
      return;
    }
    if (!isStrongServerPassword(parsed.data.newPassword, caller.email)) {
      res.status(400).json({
        error: 'Yangi parol kamida 8 ta belgi, katta/kichik harf va raqamdan iborat bo‘lishi kerak.',
      });
      return;
    }

    store.adminCredentialHash = await hashServerPassword(parsed.data.newPassword);
    writeServerStore(store);
    res.json({ ok: true });
  });

  // --- Public Marketplace Statistics ---
  app.get('/api/stats', (_req: Request, res: Response) => {
    const store = readServerStore();
    const stats = computeMarketplaceStats(store.cars, store.users.length);
    res.json(stats);
  });

  // --- Cars Routes ---
  app.get('/api/cars', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    const store = readServerStore();

    const visible = store.cars.filter((c) => {
      if (c.status === 'active' || c.status === 'sold') return true;
      if (!caller) return false;
      return caller.isAdmin || c.user_id === caller.id;
    });

    const hasFilterQuery =
      typeof req.query.status === 'string' ||
      typeof req.query.brand === 'string' ||
      typeof req.query.city === 'string' ||
      typeof req.query.bodyType === 'string' ||
      typeof req.query.fuel === 'string' ||
      typeof req.query.transmission === 'string' ||
      typeof req.query.engineVolume === 'string' ||
      typeof req.query.sort === 'string' ||
      typeof req.query.q === 'string';

    if (hasFilterQuery) {
      const statusParam = typeof req.query.status === 'string' ? req.query.status : 'all_public';
      if (statusParam === 'pending' && !caller?.isAdmin) {
        res.status(403).json({ error: 'Ruxsat rad etildi' });
        return;
      }
      const safeStatus: CarFilterState['status'] =
        statusParam === 'active' ||
        statusParam === 'sold' ||
        statusParam === 'all_public' ||
        (statusParam === 'pending' && caller?.isAdmin)
          ? statusParam
          : 'active';

      const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
      const validSorts: SortOption[] = ['newest', 'cheapest', 'expensive', 'most_viewed', 'lowest_mileage'];
      const safeSort: SortOption = validSorts.includes(sortParam as SortOption)
        ? (sortParam as SortOption)
        : 'newest';

      const filters: CarFilterState = {
        ...DEFAULT_FILTER_STATE,
        query: typeof req.query.q === 'string' ? req.query.q : '',
        brand: typeof req.query.brand === 'string' ? req.query.brand : '',
        model: typeof req.query.model === 'string' ? req.query.model : '',
        yearMin: typeof req.query.yearMin === 'string' ? req.query.yearMin : '',
        yearMax: typeof req.query.yearMax === 'string' ? req.query.yearMax : '',
        priceMin: typeof req.query.priceMin === 'string' ? req.query.priceMin : '',
        priceMax: typeof req.query.priceMax === 'string' ? req.query.priceMax : '',
        mileageMax: typeof req.query.mileageMax === 'string' ? req.query.mileageMax : '',
        fuel: typeof req.query.fuel === 'string' ? req.query.fuel : '',
        transmission: typeof req.query.transmission === 'string' ? req.query.transmission : '',
        bodyType: typeof req.query.bodyType === 'string' ? req.query.bodyType : '',
        engineVolume: typeof req.query.engineVolume === 'string' ? req.query.engineVolume : '',
        city: typeof req.query.city === 'string' ? req.query.city : '',
        status: safeStatus,
        sort: safeSort,
      };
      const filtered = filterAndSortCars(visible, filters, { allowPending: Boolean(caller?.isAdmin) });
      res.json({ cars: filtered, total: filtered.length });
      return;
    }

    visible.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    res.json({ cars: visible, total: visible.length });
  });

  app.get('/api/cars/:id', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    const store = readServerStore();
    const car = store.cars.find((c) => c.id === req.params.id);
    if (!car) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }
    const allowed =
      car.status === 'active' ||
      car.status === 'sold' ||
      Boolean(caller?.isAdmin) ||
      Boolean(caller && caller.id === car.user_id);
    if (!allowed) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }
    res.json({ car });
  });

  app.post('/api/cars', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller) {
      res.status(401).json({ error: "E'lon joylash uchun tizimga kiring" });
      return;
    }

    const parsed = carPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "E'lon ma'lumotlari noto'g'ri",
      });
      return;
    }

    const data = parsed.data;
    const carId = `car-${crypto.randomUUID()}`;
    const newCar: CarListing = {
      id: carId,
      user_id: caller.id,
      seller_name: data.seller_name || caller.full_name || 'Sotuvchi',
      brand: data.brand,
      model: data.model,
      trim: data.trim || undefined,
      year: data.year,
      price: data.price,
      currency: data.currency,
      negotiable: data.negotiable,
      exchange_possible: data.exchange_possible,
      credit_available: data.credit_available,
      mileage: data.mileage,
      fuel: data.fuel,
      transmission: data.transmission,
      body_type: data.body_type,
      engine_volume: data.engine_volume,
      engine_power: data.engine_power ?? null,
      gas_equipment: data.gas_equipment,
      drive_type: data.drive_type,
      color: data.color,
      paint_condition: data.paint_condition,
      paint_details: data.paint_details,
      owners_count: data.owners_count,
      vin: data.vin || undefined,
      features: data.features,
      maintenance_notes: data.maintenance_notes,
      deal_notes: data.deal_notes || undefined,
      seller_type: data.seller_type,
      viewing_hours: data.viewing_hours || undefined,
      description: data.description,
      city: data.city,
      phone: data.phone,
      telegram: data.telegram,
      // Enforce mandatory admin moderation before appearing publicly on the site
      status: 'pending',
      rejection_reason: null,
      is_featured: false,
      is_verified: false,
      views_count: 0,
      created_at: new Date().toISOString(),
      images: data.images.map((img, idx) => ({
        id: img.id,
        car_id: carId,
        url: img.url,
        position: idx,
        is_cover: img.is_cover,
        angle_label: img.angle_label,
      })),
    };

    const store = readServerStore();
    store.cars = [newCar, ...store.cars];
    writeServerStore(store);
    res.status(201).json({ car: newCar });
  });

  app.put('/api/cars/:id', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller) {
      res.status(401).json({ error: 'Avval tizimga kiring' });
      return;
    }

    const store = readServerStore();
    const existing = store.cars.find((c) => c.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }
    if (existing.user_id !== caller.id && !caller.isAdmin) {
      res.status(403).json({ error: "Bu e'lonni tahrirlash huquqingiz yo'q" });
      return;
    }

    const parsed = carPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "E'lon ma'lumotlari noto'g'ri",
      });
      return;
    }

    const data = parsed.data;
    const updated: CarListing = {
      ...existing,
      brand: data.brand,
      model: data.model,
      trim: data.trim || undefined,
      year: data.year,
      price: data.price,
      currency: data.currency,
      negotiable: data.negotiable,
      exchange_possible: data.exchange_possible,
      credit_available: data.credit_available,
      mileage: data.mileage,
      fuel: data.fuel,
      transmission: data.transmission,
      body_type: data.body_type,
      engine_volume: data.engine_volume,
      engine_power: data.engine_power ?? null,
      gas_equipment: data.gas_equipment,
      drive_type: data.drive_type,
      color: data.color,
      paint_condition: data.paint_condition,
      paint_details: data.paint_details,
      owners_count: data.owners_count,
      vin: data.vin || undefined,
      features: data.features,
      maintenance_notes: data.maintenance_notes,
      deal_notes: data.deal_notes || undefined,
      seller_type: data.seller_type,
      viewing_hours: data.viewing_hours || undefined,
      description: data.description,
      city: data.city,
      phone: data.phone,
      telegram: data.telegram,
      // Non-admin edits require admin re-approval before going live
      status: caller.isAdmin ? existing.status : 'pending',
      is_verified: caller.isAdmin ? existing.is_verified : false,
      rejection_reason: null,
      images: data.images.map((img, idx) => ({
        id: img.id,
        car_id: existing.id,
        url: img.url,
        position: idx,
        is_cover: img.is_cover,
        angle_label: img.angle_label,
      })),
    };

    store.cars = store.cars.map((c) => (c.id === existing.id ? updated : c));
    writeServerStore(store);
    res.json({ car: updated });
  });

  app.patch('/api/cars/:id/owner-status', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller) {
      res.status(401).json({ error: 'Avval tizimga kiring' });
      return;
    }

    const schema = z.object({ status: z.enum(['sold', 'archived']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Noto‘g‘ri holat' });
      return;
    }

    const store = readServerStore();
    const existing = store.cars.find((c) => c.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }
    if (existing.user_id !== caller.id && !caller.isAdmin) {
      res.status(403).json({ error: "Bu amalni bajarish huquqingiz yo'q" });
      return;
    }
    if (!caller.isAdmin && !canOwnerTransitionStatus(existing.status, parsed.data.status)) {
      res.status(400).json({
        error: "Faqat tasdiqlangan (faol) e'lon holatini o'zgartirish mumkin",
      });
      return;
    }

    const updated: CarListing = { ...existing, status: parsed.data.status };
    store.cars = store.cars.map((c) => (c.id === existing.id ? updated : c));
    writeServerStore(store);
    res.json({ car: updated });
  });

  app.post('/api/cars/:id/renew', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller) {
      res.status(401).json({ error: 'Avval tizimga kiring' });
      return;
    }
    const store = readServerStore();
    const existing = store.cars.find((c) => c.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }
    if (existing.user_id !== caller.id && !caller.isAdmin) {
      res.status(403).json({ error: "Bu amalni bajarish huquqingiz yo'q" });
      return;
    }
    if (existing.status !== 'active') {
      res.status(400).json({
        error: "Faqat admin tomonidan tasdiqlangan faol e'lonlarni yangilash mumkin",
      });
      return;
    }
    const updated: CarListing = { ...existing, created_at: new Date().toISOString() };
    store.cars = store.cars.map((c) => (c.id === existing.id ? updated : c));
    writeServerStore(store);
    res.json({ car: updated });
  });

  app.delete('/api/cars/:id', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller) {
      res.status(401).json({ error: 'Avval tizimga kiring' });
      return;
    }
    const store = readServerStore();
    const existing = store.cars.find((c) => c.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }
    if (existing.user_id !== caller.id && !caller.isAdmin) {
      res.status(403).json({ error: "Bu e'lonni o'chirish huquqingiz yo'q" });
      return;
    }
    store.cars = store.cars.filter((c) => c.id !== existing.id);
    writeServerStore(store);
    res.json({ ok: true });
  });

  app.post('/api/cars/:id/view', (req: Request, res: Response) => {
    const store = readServerStore();
    const existing = store.cars.find((c) => c.id === req.params.id);
    if (!existing || existing.status !== 'active') {
      res.json({ ok: false });
      return;
    }
    store.cars = store.cars.map((c) =>
      c.id === existing.id ? { ...c, views_count: c.views_count + 1 } : c
    );
    writeServerStore(store);
    res.json({ ok: true });
  });

  // --- Admin Moderation Routes ---
  app.get('/api/admin/cars', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Faqat administrator uchun ruxsat berilgan' });
      return;
    }
    const store = readServerStore();
    const sorted = [...store.cars].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    res.json({ cars: sorted });
  });

  app.patch('/api/admin/cars/:id/status', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Faqat administrator e‘lonlarni tasdiqlashi mumkin' });
      return;
    }

    const schema = z.object({
      status: z.enum(['pending', 'active', 'sold', 'rejected', 'archived']),
      rejectionReason: z.string().trim().max(500).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Noto'g'ri status qiymati" });
      return;
    }

    const store = readServerStore();
    const existing = store.cars.find((c) => c.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: "E'lon topilmadi" });
      return;
    }

    const nextStatus: ListingStatus = parsed.data.status;
    const updated: CarListing = {
      ...existing,
      status: nextStatus,
      is_verified: nextStatus === 'active' ? true : existing.is_verified,
      rejection_reason:
        nextStatus === 'rejected'
          ? parsed.data.rejectionReason || "E'lon qoidalariga mos kelmadi"
          : null,
    };

    store.cars = store.cars.map((c) => (c.id === existing.id ? updated : c));
    writeServerStore(store);
    res.json({ car: updated });
  });

  // --- Reports & Admin Users ---
  app.post('/api/reports', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    const schema = z.object({
      car_id: z.string().trim().min(1).max(80),
      car_title: z.string().trim().min(1).max(160),
      reason: z.string().trim().min(1).max(160),
      details: z.string().trim().max(500).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Shikoyat ma'lumotlari noto'g'ri" });
      return;
    }

    const store = readServerStore();
    const created = {
      id: `rep-${crypto.randomUUID()}`,
      car_id: parsed.data.car_id,
      car_title: parsed.data.car_title,
      reporter_id: caller?.id ?? null,
      reporter_name: caller?.full_name ?? 'Mehmon',
      reason: parsed.data.reason,
      details: parsed.data.details,
      status: 'open' as const,
      created_at: new Date().toISOString(),
    };
    store.reports = [created, ...store.reports];
    writeServerStore(store);
    res.status(201).json({ report: created });
  });

  app.get('/api/admin/reports', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Ruxsat rad etildi' });
      return;
    }
    const store = readServerStore();
    res.json({ reports: store.reports });
  });

  app.patch('/api/admin/reports/:id', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Ruxsat rad etildi' });
      return;
    }
    const schema = z.object({ status: z.enum(['open', 'resolved', 'dismissed']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Noto‘g‘ri holat' });
      return;
    }
    const store = readServerStore();
    store.reports = store.reports.map((r) =>
      r.id === req.params.id ? { ...r, status: parsed.data.status } : r
    );
    writeServerStore(store);
    res.json({ ok: true });
  });

  app.get('/api/admin/users', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Ruxsat rad etildi' });
      return;
    }
    const store = readServerStore();
    res.json({ users: store.users });
  });

  app.patch('/api/admin/users/:id/role', async (req: Request, res: Response) => {
    const caller = await resolveCaller(req);
    if (!caller || !caller.isAdmin) {
      res.status(403).json({ error: 'Ruxsat rad etildi' });
      return;
    }
    const schema = z.object({ makeAdmin: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Noto‘g‘ri so‘rov' });
      return;
    }
    const store = readServerStore();
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
      return;
    }
    if (target.email?.toLowerCase() === ADMIN_EMAIL && !parsed.data.makeAdmin) {
      res.status(400).json({ error: 'Asosiy administrator huquqini olib tashlab bo‘lmaydi' });
      return;
    }
    store.users = store.users.map((u) => {
      if (u.id !== target.id) return u;
      const roles = parsed.data.makeAdmin
        ? Array.from(new Set([...u.roles, 'admin' as const]))
        : u.roles.filter((r) => r !== 'admin');
      return { ...u, roles: (roles.length ? roles : ['user']) as UserProfile['roles'] };
    });
    writeServerStore(store);
    res.json({ ok: true });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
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
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Avtora server listening on http://localhost:${PORT}`);
  });
}

void createApp();
