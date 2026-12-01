import { SEED_CARS, SEED_REPORTS, SEED_USERS } from '../data/seedCars';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { computeMarketplaceStats, filterAndSortCars } from '../utils/carFilters';
import type {
  CarFilterState,
  CarListing,
  CarReport,
  ListingStatus,
  MarketplaceStats,
  PasswordResetRequestResult,
  RegistrationResult,
  UserProfile,
  UserRole,
} from '../types/car';
import {
  ADMIN_EMAIL,
  AdminSetupRequiredError,
  changeServerAdminPassword,
  getEffectiveBearerToken,
  isAdminSessionActive,
  loginAdminWithServer,
  logoutAdminFromServer,
  verifyInMemoryAdminSession,
} from './adminSession';
import {
  constantTimeEqual,
  evaluateRateLimit,
  generateSecureOtpCode,
  generateSecureToken,
  hashPasswordPBKDF2,
  recordRateLimitFailure,
  sha256Hex,
  verifyPasswordPBKDF2,
  type RateLimitEntry,
} from '../utils/passwordSecurity';

export { ADMIN_EMAIL, AdminSetupRequiredError };

let supabaseTablesMissing = false;

function hasSupabaseDataTables(): boolean {
  return isSupabaseConfigured && Boolean(supabase) && !supabaseTablesMissing;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getEffectiveBearerToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(path, { ...init, credentials: 'same-origin', headers });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const err = new Error(body.error || "Server bilan bog'lanishda xatolik") as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return body;
}

const STORAGE_KEYS = {
  CARS: 'avtora_cars_v1',
  USERS: 'avtora_users_v1',
  SESSION_USER_ID: 'avtora_session_user_id_v1',
  FAVORITES: 'avtora_favorites_v1',
  REPORTS: 'avtora_reports_v1',
  PENDING_VERIFICATIONS: 'avtora_pending_verifications_v1',
  PASSWORD_RESETS: 'avtora_password_resets_v1',
  LOCAL_CREDENTIALS: 'avtora_local_credentials_v1',
  AUTH_RATE_LIMITS: 'avtora_auth_rate_limits_v1',
};

const LOGIN_RATE_LIMIT = {
  maxAttempts: 5,
  windowMs: 10 * 60 * 1000,
  lockoutMs: 60 * 1000,
};

const RESET_REQUEST_COOLDOWN_MS = 60 * 1000;
const RESET_MAX_VERIFY_ATTEMPTS = 5;
const VERIFY_MAX_ATTEMPTS = 5;

interface PendingVerificationRecord {
  email: string;
  code: string;
  token: string;
  expiresAt: number;
  attempts?: number;
}

interface PasswordResetRecord {
  email: string;
  codeHash: string;
  tokenHash: string;
  expiresAt: number;
  attempts: number;
}

export class EmailNotConfirmedError extends Error {
  email: string;
  constructor(email: string, message?: string) {
    super(
      message ||
        "Elektron pochtangiz hali tasdiqlanmagan. Pochtadagi tasdiqlash havolasini bosing yoki kodni kiriting."
    );
    this.name = 'EmailNotConfirmedError';
    this.email = email;
  }
}

export class RateLimitError extends Error {
  remainingSeconds: number;
  constructor(remainingSeconds: number, message?: string) {
    super(
      message ||
        `Juda ko'p urinish. Xavfsizlik uchun ${remainingSeconds} soniyadan keyin qayta urinib ko'ring.`
    );
    this.name = 'RateLimitError';
    this.remainingSeconds = remainingSeconds;
  }
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function isSupabaseTableUnavailableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; status?: number; message?: string; details?: string };
  if (err.status === 404) return true;
  if (err.code === 'PGRST205' || err.code === '42P01' || err.code === 'PGRST202' || err.code === 'PGRST204') {
    return true;
  }
  const msg = `${err.message || ''} ${err.details || ''}`.toLowerCase();
  return (
    msg.includes('could not find the table') ||
    msg.includes('could not find the function') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

function ensureLocalSeed(): void {
  if (typeof window === 'undefined') return;
  if (!localStorage.getItem(STORAGE_KEYS.CARS)) {
    writeLocal(STORAGE_KEYS.CARS, SEED_CARS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    writeLocal(STORAGE_KEYS.USERS, SEED_USERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.REPORTS)) {
    writeLocal(STORAGE_KEYS.REPORTS, SEED_REPORTS);
  }
}

export async function fetchAllCars(): Promise<CarListing[]> {
  if (hasSupabaseDataTables() && supabase && !isAdminSessionActive()) {
    const { data, error } = await supabase
      .from('cars')
      .select('*, images:car_images(*), seller:profiles(full_name)')
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data.map((row: Record<string, unknown>) => ({
        ...(row as unknown as CarListing),
        seller_name:
          ((row.seller as { full_name?: string } | null)?.full_name) || 'Sotuvchi',
        images: Array.isArray(row.images)
          ? [...row.images].sort((a, b) => a.position - b.position)
          : [],
      }));
    }
    if (error && isSupabaseTableUnavailableError(error)) {
      supabaseTablesMissing = true;
    }
  }

  try {
    const endpoint = isAdminSessionActive() ? '/api/admin/cars' : '/api/cars';
    const res = await apiRequest<{ cars: CarListing[] }>(endpoint);
    if (Array.isArray(res.cars)) {
      return res.cars;
    }
  } catch {
    // Fall back to local storage only if API server is unreachable (e.g. unit tests)
  }

  ensureLocalSeed();
  return readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
}

export async function fetchFilteredCarsFromSupabase(
  filters: CarFilterState,
  options: { allowPending?: boolean } = {}
): Promise<CarListing[] | null> {
  if (!hasSupabaseDataTables() || !supabase || isAdminSessionActive()) {
    return null;
  }

  let query = supabase
    .from('cars')
    .select('*, images:car_images(*), seller:profiles(full_name)');

  const effectiveStatus =
    filters.status === 'pending' && !options.allowPending ? 'active' : filters.status;
  if (effectiveStatus === 'all_public') {
    query = query.in('status', ['active', 'sold']);
  } else {
    query = query.eq('status', effectiveStatus);
  }

  if (filters.brand) query = query.eq('brand', filters.brand);
  if (filters.model) query = query.ilike('model', `%${filters.model}%`);
  if (filters.city) query = query.eq('city', filters.city);
  if (filters.fuel) query = query.eq('fuel', filters.fuel);
  if (filters.transmission) query = query.eq('transmission', filters.transmission);
  if (filters.color) query = query.eq('color', filters.color);
  if (filters.driveType) query = query.eq('drive_type', filters.driveType);
  if (filters.yearMin) query = query.gte('year', Number(filters.yearMin));
  if (filters.yearMax) query = query.lte('year', Number(filters.yearMax));
  if (filters.mileageMax) query = query.lte('mileage', Number(filters.mileageMax));
  if (filters.isFeatured) query = query.eq('is_featured', true);
  if (filters.isVerified) query = query.eq('is_verified', true);

  switch (filters.sort) {
    case 'cheapest':
      query = query.order('price', { ascending: true });
      break;
    case 'expensive':
      query = query.order('price', { ascending: false });
      break;
    case 'most_viewed':
      query = query.order('views_count', { ascending: false });
      break;
    case 'lowest_mileage':
      query = query.order('mileage', { ascending: true });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, error } = await query;
  if (error) {
    if (isSupabaseTableUnavailableError(error)) {
      supabaseTablesMissing = true;
    }
    return null;
  }

  const mapped: CarListing[] = (data || []).map((row: Record<string, unknown>) => ({
    ...(row as unknown as CarListing),
    seller_name: ((row.seller as { full_name?: string } | null)?.full_name) || 'Sotuvchi',
    images: Array.isArray(row.images)
      ? [...row.images].sort((a, b) => a.position - b.position)
      : [],
  }));

  // Apply client-side normalization for cross-currency UZS/USD bounds, engine capacity ranges, luxury/eco predicates
  return filterAndSortCars(mapped, filters, options);
}

export async function fetchMarketplaceStats(fallbackCars?: CarListing[]): Promise<MarketplaceStats> {
  if (hasSupabaseDataTables() && supabase) {
    const { data, error } = await supabase.rpc('get_marketplace_stats');
    if (!error && data && typeof data === 'object') {
      const stats = data as Partial<MarketplaceStats>;
      if (typeof stats.activeListings === 'number') {
        return {
          totalListings: Number(stats.totalListings ?? stats.activeListings),
          activeListings: Number(stats.activeListings),
          soldListings: Number(stats.soldListings ?? 0),
          registeredUsers: Number(stats.registeredUsers ?? 0),
          verifiedListings: Number(stats.verifiedListings ?? 0),
        };
      }
    }
    if (error && isSupabaseTableUnavailableError(error)) {
      supabaseTablesMissing = true;
    }
  }

  try {
    const res = await apiRequest<MarketplaceStats>('/api/stats');
    if (typeof res.activeListings === 'number') {
      return res;
    }
  } catch {
    // fallback below
  }

  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const cars = fallbackCars || readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
  return computeMarketplaceStats(cars, users.length);
}

type SaveCarInput = Omit<CarListing, 'id' | 'created_at' | 'views_count' | 'images'> & {
  id?: string;
  images: { id: string; url: string; is_cover: boolean; angle_label?: string }[];
};

function stripExtendedCarFields(fields: Record<string, unknown>): Record<string, unknown> {
  const {
    trim: _t,
    vin: _v,
    engine_power: _ep,
    gas_equipment: _ge,
    paint_details: _pd,
    features: _f,
    maintenance_notes: _mn,
    deal_notes: _dn,
    seller_type: _st,
    viewing_hours: _vh,
    ...coreFields
  } = fields;
  return coreFields;
}

function saveCarToLocal(input: SaveCarInput): CarListing {
  ensureLocalSeed();
  const cars = readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
  const carId = input.id || `car-${Date.now()}`;
  const existing = cars.find((c) => c.id === carId);

  const saved: CarListing = {
    ...input,
    id: carId,
    views_count: existing?.views_count ?? 1,
    created_at: existing?.created_at ?? new Date().toISOString(),
    images: input.images.map((img, idx) => ({
      id: img.id,
      car_id: carId,
      url: img.url,
      position: idx,
      is_cover: img.is_cover,
      angle_label: img.angle_label,
    })),
  };

  const nextCars = existing
    ? cars.map((c) => (c.id === carId ? saved : c))
    : [saved, ...cars];
  const ok = writeLocal(STORAGE_KEYS.CARS, nextCars);
  if (!ok) {
    throw new Error("Brauzer xotirasi to'ldi. Kamroq yoki kichikroq suratlar bilan qayta urinib ko'ring.");
  }
  return saved;
}

export async function createOrUpdateCar(input: SaveCarInput): Promise<CarListing> {
  // Always start user-submitted listings as pending so admin approval is required
  const enforcedInput: SaveCarInput = {
    ...input,
    status: 'pending',
    is_featured: false,
    is_verified: false,
  };

  if (hasSupabaseDataTables() && supabase && !isAdminSessionActive()) {
    const {
      images,
      id,
      seller_name: _sn,
      is_verified: _iv,
      rejection_reason: _rr,
      ...carFields
    } = enforcedInput;

    if (!id || isUuid(id)) {
      const { error: profileError } = await supabase.from('profiles').upsert(
        {
          id: enforcedInput.user_id,
          full_name: enforcedInput.seller_name || 'Sotuvchi',
          phone: enforcedInput.phone || '',
          city: enforcedInput.city || 'Toshkent',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );

      if (!profileError || !isSupabaseTableUnavailableError(profileError)) {
        const imagePayload = (targetCarId: string, includeAngle: boolean) =>
          images.map((img, idx) => ({
            car_id: targetCarId,
            url: img.url,
            position: idx,
            is_cover: img.is_cover,
            ...(includeAngle && img.angle_label ? { angle_label: img.angle_label } : {}),
          }));

        if (id) {
          let { data: updated, error } = await supabase
            .from('cars')
            .update(carFields)
            .eq('id', id)
            .select()
            .single();

          if (error && isSupabaseTableUnavailableError(error)) {
            const retry = await supabase
              .from('cars')
              .update(stripExtendedCarFields(carFields))
              .eq('id', id)
              .select()
              .single();
            updated = retry.data;
            error = retry.error;
          }

          if (!error && updated) {
            const { error: delImgError } = await supabase.from('car_images').delete().eq('car_id', id);
            if (delImgError && !isSupabaseTableUnavailableError(delImgError)) {
              throw new Error(delImgError.message || 'Suratlarni yangilashda xatolik');
            }
            if (images.length > 0) {
              let { error: imgError } = await supabase
                .from('car_images')
                .insert(imagePayload(id, true));
              if (imgError && isSupabaseTableUnavailableError(imgError)) {
                const retryImg = await supabase
                  .from('car_images')
                  .insert(imagePayload(id, false));
                imgError = retryImg.error;
              }
              if (imgError && !isSupabaseTableUnavailableError(imgError)) {
                throw new Error(imgError.message || 'Suratlarni saqlashda xatolik');
              }
            }
            return {
              ...(updated as CarListing),
              ...enforcedInput,
              id,
              seller_name: enforcedInput.seller_name,
              images: images.map((img, idx) => ({
                id: img.id,
                car_id: id,
                url: img.url,
                position: idx,
                is_cover: img.is_cover,
                angle_label: img.angle_label,
              })),
            };
          }
          if (error && !isSupabaseTableUnavailableError(error)) {
            throw new Error(error.message || "E'lonni yangilab bo'lmadi");
          }
        } else {
          let { data: inserted, error } = await supabase
            .from('cars')
            .insert(carFields)
            .select()
            .single();

          if (error && isSupabaseTableUnavailableError(error)) {
            const retry = await supabase
              .from('cars')
              .insert(stripExtendedCarFields(carFields))
              .select()
              .single();
            inserted = retry.data;
            error = retry.error;
          }

          if (!error && inserted) {
            const newId = inserted.id as string;
            if (images.length > 0) {
              let { error: imgError } = await supabase
                .from('car_images')
                .insert(imagePayload(newId, true));
              if (imgError && isSupabaseTableUnavailableError(imgError)) {
                const retryImg = await supabase
                  .from('car_images')
                  .insert(imagePayload(newId, false));
                imgError = retryImg.error;
              }
              if (imgError && !isSupabaseTableUnavailableError(imgError)) {
                throw new Error(imgError.message || 'Suratlarni saqlashda xatolik');
              }
            }
            return {
              ...(inserted as CarListing),
              ...enforcedInput,
              id: newId,
              seller_name: enforcedInput.seller_name,
              images: images.map((img, idx) => ({
                id: img.id,
                car_id: newId,
                url: img.url,
                position: idx,
                is_cover: img.is_cover,
                angle_label: img.angle_label,
              })),
            };
          }
          if (error && !isSupabaseTableUnavailableError(error)) {
            throw new Error(error.message || "E'lonni saqlashda xatolik yuz berdi");
          }
        }
      }
    }
  }

  try {
    const endpoint = enforcedInput.id
      ? `/api/cars/${encodeURIComponent(enforcedInput.id)}`
      : '/api/cars';
    const method = enforcedInput.id ? 'PUT' : 'POST';
    const res = await apiRequest<{ car: CarListing }>(endpoint, {
      method,
      body: JSON.stringify(enforcedInput),
    });
    return res.car;
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (status) {
      throw err;
    }
    return saveCarToLocal(enforcedInput);
  }
}

export async function updateCarStatus(
  carId: string,
  status: ListingStatus,
  rejectionReason?: string
): Promise<void> {
  if (hasSupabaseDataTables() && supabase && isUuid(carId) && !isAdminSessionActive()) {
    const { error } = await supabase
      .from('cars')
      .update({
        status,
        rejection_reason: rejectionReason ?? null,
      })
      .eq('id', carId);
    if (!error) return;
    if (!isSupabaseTableUnavailableError(error)) throw error;
    supabaseTablesMissing = true;
  }

  try {
    const isAdminModeration =
      isAdminSessionActive() ||
      status === 'active' ||
      status === 'rejected' ||
      status === 'pending';

    if (isAdminModeration) {
      await apiRequest(`/api/admin/cars/${encodeURIComponent(carId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, rejectionReason: rejectionReason ?? null }),
      });
    } else {
      await apiRequest(`/api/cars/${encodeURIComponent(carId)}/owner-status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    }
    return;
  } catch (err) {
    const httpStatus = (err as { status?: number })?.status;
    if (httpStatus) throw err;
  }

  const cars = readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
  const next = cars.map((c) =>
    c.id === carId
      ? {
          ...c,
          status,
          is_verified: status === 'active' ? true : c.is_verified,
          rejection_reason: rejectionReason ?? null,
        }
      : c
  );
  writeLocal(STORAGE_KEYS.CARS, next);
}

export async function renewCarListing(carId: string): Promise<void> {
  const now = new Date().toISOString();
  if (hasSupabaseDataTables() && supabase && isUuid(carId) && !isAdminSessionActive()) {
    const { error } = await supabase
      .from('cars')
      .update({ created_at: now })
      .eq('id', carId)
      .eq('status', 'active');
    if (!error) return;
    if (!isSupabaseTableUnavailableError(error)) throw error;
    supabaseTablesMissing = true;
  }

  try {
    await apiRequest(`/api/cars/${encodeURIComponent(carId)}/renew`, { method: 'POST' });
    return;
  } catch (err) {
    const httpStatus = (err as { status?: number })?.status;
    if (httpStatus) throw err;
  }

  const cars = readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
  const next = cars.map((c) =>
    c.id === carId && c.status === 'active' ? { ...c, created_at: now } : c
  );
  writeLocal(STORAGE_KEYS.CARS, next);
}

export async function deleteCarListing(carId: string): Promise<void> {
  if (hasSupabaseDataTables() && supabase && isUuid(carId) && !isAdminSessionActive()) {
    const { error } = await supabase.from('cars').delete().eq('id', carId);
    if (!error) return;
    if (!isSupabaseTableUnavailableError(error)) throw error;
    supabaseTablesMissing = true;
  }

  try {
    await apiRequest(`/api/cars/${encodeURIComponent(carId)}`, { method: 'DELETE' });
    return;
  } catch (err) {
    const httpStatus = (err as { status?: number })?.status;
    if (httpStatus) throw err;
  }

  const cars = readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
  writeLocal(
    STORAGE_KEYS.CARS,
    cars.filter((c) => c.id !== carId)
  );
}

export async function incrementCarViews(carId: string): Promise<void> {
  if (isSupabaseConfigured && supabase && isUuid(carId)) {
    const { error } = await supabase.rpc('increment_car_views', { p_car_id: carId });
    if (!error) return;
    if (!isSupabaseTableUnavailableError(error)) return;
  }
  try {
    await fetch(`/api/cars/${encodeURIComponent(carId)}/view`, { method: 'POST' });
    return;
  } catch {
    // fallback below
  }
  const cars = readLocal<CarListing[]>(STORAGE_KEYS.CARS, SEED_CARS);
  const next = cars.map((c) =>
    c.id === carId && c.status === 'active' ? { ...c, views_count: c.views_count + 1 } : c
  );
  writeLocal(STORAGE_KEYS.CARS, next);
}

export async function uploadCarPhoto(
  userId: string,
  blob: Blob,
  dataUrlFallback: string
): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    try {
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await supabase.storage
        .from('car-photos')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: false });

      if (!error) {
        const { data } = supabase.storage.from('car-photos').getPublicUrl(path);
        return data.publicUrl;
      }
    } catch {
      // fall back to compressed local data URL when storage bucket is unavailable
    }
  }
  return dataUrlFallback;
}

export async function getCurrentSessionUser(): Promise<UserProfile | null> {
  const adminUser = await verifyInMemoryAdminSession();
  if (adminUser) return adminUser;

  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    if (!data.user || !data.user.email_confirmed_at) return null;

    const [{ data: profile }, { data: rolesData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', data.user.id).single(),
      supabase.from('user_roles').select('role').eq('user_id', data.user.id),
    ]);

    const roles = (rolesData?.map((r) => r.role) as UserRole[]) || ['user'];
    if (data.user.email?.toLowerCase() === ADMIN_EMAIL && !roles.includes('admin')) {
      roles.push('admin');
    }
    return {
      id: data.user.id,
      email: data.user.email,
      full_name: profile?.full_name || data.user.email?.split('@')[0] || 'Foydalanuvchi',
      phone: profile?.phone || '',
      city: profile?.city || 'Toshkent',
      avatar_url: profile?.avatar_url || null,
      email_verified: Boolean(data.user.email_confirmed_at),
      created_at: profile?.created_at || new Date().toISOString(),
      roles,
    };
  }

  ensureLocalSeed();
  const userId = localStorage.getItem(STORAGE_KEYS.SESSION_USER_ID);
  if (!userId) return null;
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const found = users.find((u) => u.id === userId) || null;
  if (found && found.email_verified === false) {
    localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);
    return null;
  }
  return found;
}

function readRateLimitMap(): Record<string, RateLimitEntry> {
  return readLocal<Record<string, RateLimitEntry>>(STORAGE_KEYS.AUTH_RATE_LIMITS, {});
}

function writeRateLimitMap(map: Record<string, RateLimitEntry>): void {
  writeLocal(STORAGE_KEYS.AUTH_RATE_LIMITS, map);
}

export function getLoginLockoutSeconds(email: string): number {
  const key = `login:${email.trim().toLowerCase()}`;
  const map = readRateLimitMap();
  const check = evaluateRateLimit(map[key], LOGIN_RATE_LIMIT);
  return check.allowed ? 0 : check.remainingSeconds;
}

export function getPasswordResetCooldownSeconds(email: string): number {
  const key = `reset_req:${email.trim().toLowerCase()}`;
  const map = readRateLimitMap();
  const entry = map[key];
  if (!entry) return 0;
  const remainingMs = entry.lockedUntil - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export async function signInWithEmail(email: string, password: string): Promise<UserProfile> {
  const normalizedEmail = email.trim().toLowerCase();
  const rateKey = `login:${normalizedEmail}`;
  const rateMap = readRateLimitMap();
  const rateCheck = evaluateRateLimit(rateMap[rateKey], LOGIN_RATE_LIMIT);
  if (!rateCheck.allowed) {
    throw new RateLimitError(
      rateCheck.remainingSeconds,
      `Juda ko'p muvaffaqiyatsiz urinish. Xavfsizlik uchun ${rateCheck.remainingSeconds} soniyadan keyin qayta urinib ko'ring.`
    );
  }

  if (normalizedEmail === ADMIN_EMAIL) {
    try {
      const adminUser = await loginAdminWithServer(normalizedEmail, password);
      delete rateMap[rateKey];
      writeRateLimitMap(rateMap);
      return adminUser;
    } catch (err) {
      if (err instanceof AdminSetupRequiredError) {
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          });
          if (!error && data.user?.email_confirmed_at) {
            delete rateMap[rateKey];
            writeRateLimitMap(rateMap);
            const user = await getCurrentSessionUser();
            if (user) return user;
          }
        }
        throw err;
      }
      if (err instanceof RateLimitError) throw err;
      throw err;
    }
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        throw new EmailNotConfirmedError(normalizedEmail);
      }
      rateMap[rateKey] = recordRateLimitFailure(rateMap[rateKey], LOGIN_RATE_LIMIT);
      writeRateLimitMap(rateMap);
      const afterCheck = evaluateRateLimit(rateMap[rateKey], LOGIN_RATE_LIMIT);
      if (!afterCheck.allowed) {
        throw new RateLimitError(afterCheck.remainingSeconds);
      }
      throw new Error("Email yoki parol noto'g'ri");
    }
    if (!data.user?.email_confirmed_at) {
      await supabase.auth.signOut();
      throw new EmailNotConfirmedError(normalizedEmail);
    }
    delete rateMap[rateKey];
    writeRateLimitMap(rateMap);
    const user = await getCurrentSessionUser();
    if (!user || !data.user) throw new Error('Profil topilmadi');
    return user;
  }

  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const found = users.find((u) => u.email?.toLowerCase() === normalizedEmail);
  const credentials = readLocal<Record<string, string>>(STORAGE_KEYS.LOCAL_CREDENTIALS, {});
  const storedHash = credentials[normalizedEmail];

  if (!found || (storedHash && !(await verifyPasswordPBKDF2(password, storedHash)))) {
    rateMap[rateKey] = recordRateLimitFailure(rateMap[rateKey], LOGIN_RATE_LIMIT);
    writeRateLimitMap(rateMap);
    const afterCheck = evaluateRateLimit(rateMap[rateKey], LOGIN_RATE_LIMIT);
    if (!afterCheck.allowed) {
      throw new RateLimitError(afterCheck.remainingSeconds);
    }
    throw new Error("Email yoki parol noto'g'ri");
  }

  if (found.email_verified === false) {
    throw new EmailNotConfirmedError(found.email || normalizedEmail);
  }

  delete rateMap[rateKey];
  writeRateLimitMap(rateMap);
  localStorage.setItem(STORAGE_KEYS.SESSION_USER_ID, found.id);
  return found;
}

function createLocalPendingVerification(email: string): PendingVerificationRecord {
  const code = generateSecureOtpCode();
  const token = generateSecureToken(24);
  const record: PendingVerificationRecord = {
    email: email.toLowerCase(),
    code,
    token,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    attempts: 0,
  };
  const existing = readLocal<PendingVerificationRecord[]>(STORAGE_KEYS.PENDING_VERIFICATIONS, []);
  const filtered = existing.filter((r) => r.email !== record.email);
  writeLocal(STORAGE_KEYS.PENDING_VERIFICATIONS, [record, ...filtered]);
  return record;
}

export function getPendingVerificationPreview(email: string): PendingVerificationRecord | null {
  if (isSupabaseConfigured) return null;
  const existing = readLocal<PendingVerificationRecord[]>(STORAGE_KEYS.PENDING_VERIFICATIONS, []);
  return (
    existing.find((r) => r.email === email.toLowerCase() && r.expiresAt > Date.now()) || null
  );
}

export async function signUpWithEmail(payload: {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  city: string;
}): Promise<RegistrationResult> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: payload.password,
      options: {
        emailRedirectTo: `${window.location.origin}/tasdiqlash`,
        data: {
          full_name: payload.full_name,
          phone: payload.phone,
          city: payload.city,
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Ro'yxatdan o'tishda xatolik");

    if (data.session && !data.user.email_confirmed_at) {
      await supabase.auth.signOut();
    }

    return {
      user: null,
      requiresEmailVerification: true,
      email: normalizedEmail,
    };
  }

  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const existingUser = users.find((u) => u.email?.toLowerCase() === normalizedEmail);
  const passwordHash = await hashPasswordPBKDF2(payload.password);

  if (existingUser) {
    if (existingUser.email_verified === false) {
      const credentials = readLocal<Record<string, string>>(STORAGE_KEYS.LOCAL_CREDENTIALS, {});
      credentials[normalizedEmail] = passwordHash;
      writeLocal(STORAGE_KEYS.LOCAL_CREDENTIALS, credentials);

      const pending = createLocalPendingVerification(normalizedEmail);
      return {
        user: null,
        requiresEmailVerification: true,
        email: normalizedEmail,
        verificationCode: pending.code,
        verificationToken: pending.token,
      };
    }
    throw new Error("Bu email allaqachon ro'yxatdan o'tgan");
  }

  const credentials = readLocal<Record<string, string>>(STORAGE_KEYS.LOCAL_CREDENTIALS, {});
  credentials[normalizedEmail] = passwordHash;
  writeLocal(STORAGE_KEYS.LOCAL_CREDENTIALS, credentials);

  const newUser: UserProfile = {
    id: `user-${Date.now()}`,
    email: normalizedEmail,
    full_name: payload.full_name,
    phone: payload.phone,
    city: payload.city,
    email_verified: false,
    created_at: new Date().toISOString(),
    roles: ['user'],
  };
  writeLocal(STORAGE_KEYS.USERS, [newUser, ...users]);
  localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);

  const pending = createLocalPendingVerification(normalizedEmail);
  return {
    user: null,
    requiresEmailVerification: true,
    email: normalizedEmail,
    verificationCode: pending.code,
    verificationToken: pending.token,
  };
}

export async function resendVerificationEmail(email: string): Promise<{
  code?: string;
  token?: string;
}> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/tasdiqlash`,
      },
    });
    if (error) throw new Error(error.message);
    return {};
  }

  const pending = createLocalPendingVerification(email);
  return { code: pending.code, token: pending.token };
}

export async function confirmEmailVerification(params: {
  email?: string;
  code?: string;
  token?: string;
  tokenHash?: string;
  authCode?: string;
}): Promise<UserProfile> {
  if (isSupabaseConfigured && supabase) {
    if (params.authCode) {
      const { error } = await supabase.auth.exchangeCodeForSession(params.authCode);
      if (error) throw new Error("Tasdiqlash havolasi muddati tugagan yoki noto'g'ri");
    } else if (params.tokenHash) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: params.tokenHash,
        type: 'signup',
      });
      if (error) throw new Error("Tasdiqlash havolasi muddati tugagan yoki noto'g'ri");
    } else if (params.email && params.code) {
      const { error } = await supabase.auth.verifyOtp({
        email: params.email,
        token: params.code,
        type: 'signup',
      });
      if (error) throw new Error("Tasdiqlash kodi noto'g'ri yoki muddati tugagan");
    }

    const verifiedUser = await getCurrentSessionUser();
    if (!verifiedUser) {
      throw new Error("Elektron pochta tasdiqlanmadi. Havolani qayta tekshiring.");
    }
    return verifiedUser;
  }

  ensureLocalSeed();
  const records = readLocal<PendingVerificationRecord[]>(STORAGE_KEYS.PENDING_VERIFICATIONS, []);
  const targetEmail = params.email?.trim().toLowerCase();
  const existingForEmail = targetEmail
    ? records.find((r) => r.email === targetEmail)
    : records.find((r) => params.token && r.token === params.token);

  if (!existingForEmail || existingForEmail.expiresAt < Date.now()) {
    throw new Error("Tasdiqlash kodi yoki havola noto'g'ri yoxud muddati tugagan.");
  }

  const attempts = existingForEmail.attempts ?? 0;
  if (attempts >= VERIFY_MAX_ATTEMPTS) {
    writeLocal(
      STORAGE_KEYS.PENDING_VERIFICATIONS,
      records.filter((r) => r.email !== existingForEmail.email)
    );
    throw new Error("Juda ko'p noto'g'ri urinish. Yangi tasdiqlash xatini so'rang.");
  }

  const tokenMatches = Boolean(
    params.token && constantTimeEqual(existingForEmail.token, params.token)
  );
  const codeMatches = Boolean(
    params.code && constantTimeEqual(existingForEmail.code, params.code.trim())
  );

  if (!tokenMatches && !codeMatches) {
    const updatedRecords = records.map((r) =>
      r.email === existingForEmail.email ? { ...r, attempts: attempts + 1 } : r
    );
    writeLocal(STORAGE_KEYS.PENDING_VERIFICATIONS, updatedRecords);
    throw new Error("Tasdiqlash kodi yoki havola noto'g'ri yoxud muddati tugagan.");
  }

  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  let verifiedUser: UserProfile | null = null;
  const nextUsers = users.map((u) => {
    if (u.email?.toLowerCase() === existingForEmail.email) {
      verifiedUser = { ...u, email_verified: true };
      return verifiedUser;
    }
    return u;
  });

  if (!verifiedUser) {
    throw new Error("Foydalanuvchi hisobi topilmadi");
  }

  writeLocal(STORAGE_KEYS.USERS, nextUsers);
  writeLocal(
    STORAGE_KEYS.PENDING_VERIFICATIONS,
    records.filter((r) => r.email !== existingForEmail.email)
  );
  localStorage.setItem(STORAGE_KEYS.SESSION_USER_ID, (verifiedUser as UserProfile).id);
  return verifiedUser;
}

export async function requestPasswordReset(
  email: string
): Promise<PasswordResetRequestResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const cooldownLeft = getPasswordResetCooldownSeconds(normalizedEmail);
  if (cooldownLeft > 0) {
    throw new RateLimitError(
      cooldownLeft,
      `Iltimos, qayta yuborish uchun ${cooldownLeft} soniya kuting.`
    );
  }

  const rateMap = readRateLimitMap();
  rateMap[`reset_req:${normalizedEmail}`] = {
    count: 1,
    windowStart: Date.now(),
    lockedUntil: Date.now() + RESET_REQUEST_COOLDOWN_MS,
  };
  writeRateLimitMap(rateMap);

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/parolni-tiklash`,
    });
    if (error && error.status === 429) {
      throw new RateLimitError(60, 'Juda ko‘p so‘rov yuborildi. Birozdan keyin qayta urining.');
    }
    // Never reveal whether the email exists (anti-enumeration)
    return {
      email: normalizedEmail,
      cooldownSeconds: 60,
    };
  }

  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const found = users.find((u) => u.email?.toLowerCase() === normalizedEmail);
  if (!found) {
    // Anti-enumeration: return identical neutral structure without creating a token
    return {
      email: normalizedEmail,
      cooldownSeconds: 60,
    };
  }

  const code = generateSecureOtpCode();
  const token = generateSecureToken(32);
  const [codeHash, tokenHash] = await Promise.all([sha256Hex(code), sha256Hex(token)]);

  const existing = readLocal<PasswordResetRecord[]>(STORAGE_KEYS.PASSWORD_RESETS, []);
  const nextRecord: PasswordResetRecord = {
    email: normalizedEmail,
    codeHash,
    tokenHash,
    expiresAt: Date.now() + 15 * 60 * 1000, // 15-minute expiry
    attempts: 0,
  };
  writeLocal(STORAGE_KEYS.PASSWORD_RESETS, [
    nextRecord,
    ...existing.filter((r) => r.email !== normalizedEmail),
  ]);

  return {
    email: normalizedEmail,
    cooldownSeconds: 60,
    previewCode: code,
    previewToken: token,
  };
}

export async function verifyPasswordResetContext(params: {
  authCode?: string;
  tokenHash?: string;
  email?: string;
  token?: string;
}): Promise<{ email?: string; ready: boolean }> {
  if (isSupabaseConfigured && supabase) {
    if (params.authCode) {
      const { error } = await supabase.auth.exchangeCodeForSession(params.authCode);
      if (error) {
        throw new Error("Parolni tiklash havolasi muddati tugagan yoki noto'g'ri.");
      }
      const { data } = await supabase.auth.getUser();
      return { email: data.user?.email, ready: Boolean(data.user) };
    }
    if (params.tokenHash) {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: params.tokenHash,
        type: 'recovery',
      });
      if (error) {
        throw new Error("Parolni tiklash havolasi muddati tugagan yoki noto'g'ri.");
      }
      return { email: data.user?.email, ready: Boolean(data.user) };
    }
    const { data } = await supabase.auth.getSession();
    return { email: data.session?.user?.email, ready: Boolean(data.session?.user) };
  }

  if (params.token) {
    const tokenHash = await sha256Hex(params.token);
    const records = readLocal<PasswordResetRecord[]>(STORAGE_KEYS.PASSWORD_RESETS, []);
    const matched = records.find(
      (r) =>
        r.expiresAt > Date.now() &&
        r.attempts < RESET_MAX_VERIFY_ATTEMPTS &&
        constantTimeEqual(r.tokenHash, tokenHash) &&
        (!params.email || r.email === params.email.trim().toLowerCase())
    );
    if (!matched) {
      throw new Error("Tiklash havolasi noto'g'ri yoki muddati tugagan.");
    }
    return { email: matched.email, ready: true };
  }

  return { email: params.email, ready: false };
}

export async function completePasswordReset(params: {
  newPassword: string;
  email?: string;
  code?: string;
  token?: string;
}): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    if (params.email && params.code && !params.token) {
      const { error: otpErr } = await supabase.auth.verifyOtp({
        email: params.email.trim().toLowerCase(),
        token: params.code.trim(),
        type: 'recovery',
      });
      if (otpErr) {
        throw new Error("Tiklash kodi noto'g'ri yoki muddati tugagan.");
      }
    }

    const { error } = await supabase.auth.updateUser({
      password: params.newPassword,
    });
    if (error) {
      const lower = (error.message || '').toLowerCase();
      if (lower.includes('same password') || lower.includes('different from the old')) {
        throw new Error("Yangi parol avvalgi paroldan farq qilishi kerak.");
      }
      if (lower.includes('session missing') || lower.includes('expired')) {
        throw new Error("Tiklash sessiyasi topilmadi yoki muddati tugagan. Qayta tiklash havolasini so'rang.");
      }
      throw new Error(error.message || "Parolni yangilab bo'lmadi. Yangi havola so'rang.");
    }

    // Revoke all other sessions and clear recovery session so user signs in cleanly with the new password
    try {
      await supabase.auth.signOut({ scope: 'others' });
    } catch {
      // ignore if unsupported
    }
    await supabase.auth.signOut();
    return;
  }

  ensureLocalSeed();
  const records = readLocal<PasswordResetRecord[]>(STORAGE_KEYS.PASSWORD_RESETS, []);
  const normalizedEmail = params.email?.trim().toLowerCase();

  let target: PasswordResetRecord | undefined;
  if (params.token) {
    const tHash = await sha256Hex(params.token);
    target = records.find(
      (r) =>
        constantTimeEqual(r.tokenHash, tHash) &&
        (!normalizedEmail || r.email === normalizedEmail)
    );
  } else if (normalizedEmail) {
    target = records.find((r) => r.email === normalizedEmail);
  }

  if (!target || target.expiresAt < Date.now()) {
    throw new Error("Tiklash kodi yoki havola muddati tugagan. Yangidan so'rang.");
  }

  if (target.attempts >= RESET_MAX_VERIFY_ATTEMPTS) {
    writeLocal(
      STORAGE_KEYS.PASSWORD_RESETS,
      records.filter((r) => r.email !== target!.email)
    );
    throw new Error("Juda ko'p noto'g'ri urinish. Yangi tiklash havolasi so'rang.");
  }

  let verified = false;
  if (params.token) {
    const tHash = await sha256Hex(params.token);
    verified = constantTimeEqual(target.tokenHash, tHash);
  } else if (params.code) {
    const cHash = await sha256Hex(params.code.trim());
    verified = constantTimeEqual(target.codeHash, cHash);
  }

  if (!verified) {
    writeLocal(
      STORAGE_KEYS.PASSWORD_RESETS,
      records.map((r) =>
        r.email === target!.email ? { ...r, attempts: r.attempts + 1 } : r
      )
    );
    throw new Error("Tiklash kodi noto'g'ri. Qayta tekshiring.");
  }

  const newHash = await hashPasswordPBKDF2(params.newPassword);
  const credentials = readLocal<Record<string, string>>(STORAGE_KEYS.LOCAL_CREDENTIALS, {});
  credentials[target.email] = newHash;
  writeLocal(STORAGE_KEYS.LOCAL_CREDENTIALS, credentials);

  // Mark email verified on successful recovery proof and consume single-use reset token
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  writeLocal(
    STORAGE_KEYS.USERS,
    users.map((u) => (u.email?.toLowerCase() === target!.email ? { ...u, email_verified: true } : u))
  );
  writeLocal(
    STORAGE_KEYS.PASSWORD_RESETS,
    records.filter((r) => r.email !== target!.email)
  );

  // Invalidate existing sessions and clear login rate-limit lockouts
  localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);
  const rateMap = readRateLimitMap();
  delete rateMap[`login:${target.email}`];
  writeRateLimitMap(rateMap);
}

export async function changeAuthenticatedPassword(
  email: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (isAdminSessionActive()) {
    await changeServerAdminPassword(currentPassword, newPassword);
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { error: reauthErr } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: currentPassword,
    });
    if (reauthErr) {
      throw new Error("Joriy parol noto'g'ri");
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message || "Parolni yangilab bo'lmadi");
    try {
      await supabase.auth.signOut({ scope: 'others' });
    } catch {
      // ignore
    }
    return;
  }

  const credentials = readLocal<Record<string, string>>(STORAGE_KEYS.LOCAL_CREDENTIALS, {});
  const existingHash = credentials[normalizedEmail];
  if (existingHash && !(await verifyPasswordPBKDF2(currentPassword, existingHash))) {
    throw new Error("Joriy parol noto'g'ri");
  }
  credentials[normalizedEmail] = await hashPasswordPBKDF2(newPassword);
  writeLocal(STORAGE_KEYS.LOCAL_CREDENTIALS, credentials);
}

export async function signInWithGoogle(): Promise<UserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/kabinet`,
      },
    });
    if (error) throw error;
    return null;
  }

  // Local demo fallback simulates Google sign in as demo user
  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const demoUser = users.find((u) => !u.roles.includes('admin')) || users[0];
  localStorage.setItem(STORAGE_KEYS.SESSION_USER_ID, demoUser.id);
  return demoUser;
}

export async function signInAsDemoUser(userId: string): Promise<UserProfile> {
  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const found =
    users.find((u) => u.id === userId && !u.roles.includes('admin')) ||
    users.find((u) => !u.roles.includes('admin')) ||
    users[0];
  localStorage.setItem(STORAGE_KEYS.SESSION_USER_ID, found.id);
  return found;
}

export async function signOutUser(): Promise<void> {
  await logoutAdminFromServer();
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
  localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);
}

export async function updateProfile(
  userId: string,
  updates: { full_name: string; phone: string; city: string }
): Promise<UserProfile> {
  if (isSupabaseConfigured && supabase && isUuid(userId)) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...updates }, { onConflict: 'id' })
      .select()
      .single();
    if (!error && data) {
      const current = await getCurrentSessionUser();
      return {
        ...(data as UserProfile),
        email: current?.email,
        email_verified: current?.email_verified ?? true,
        roles: current?.roles || ['user'],
      };
    }
    if (error && !isSupabaseTableUnavailableError(error)) {
      throw error;
    }
  }

  ensureLocalSeed();
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  let updatedUser: UserProfile | null = null;
  const next = users.map((u) => {
    if (u.id === userId) {
      updatedUser = { ...u, ...updates };
      return updatedUser;
    }
    return u;
  });
  if (!updatedUser) {
    updatedUser = {
      id: userId,
      ...updates,
      email_verified: true,
      created_at: new Date().toISOString(),
      roles: ['user'],
    };
    next.unshift(updatedUser);
  }
  writeLocal(STORAGE_KEYS.USERS, next);
  return updatedUser;
}

export async function fetchFavorites(userId?: string | null): Promise<string[]> {
  if (isSupabaseConfigured && supabase && userId && isUuid(userId)) {
    const { data, error } = await supabase
      .from('favorites')
      .select('car_id')
      .eq('user_id', userId);
    if (!error && data) return data.map((row) => row.car_id as string);
  }
  return readLocal<string[]>(STORAGE_KEYS.FAVORITES, [
    SEED_CARS[0]?.id || 'c0000000-0000-4000-8000-000000000001',
    SEED_CARS[1]?.id || 'c0000000-0000-4000-8000-000000000002',
  ]);
}

export async function toggleFavoriteInStore(
  carId: string,
  currentIds: string[],
  userId?: string | null
): Promise<string[]> {
  const exists = currentIds.includes(carId);
  const next = exists ? currentIds.filter((id) => id !== carId) : [...currentIds, carId];

  if (isSupabaseConfigured && supabase && userId && isUuid(userId) && isUuid(carId)) {
    const { error } = exists
      ? await supabase.from('favorites').delete().eq('user_id', userId).eq('car_id', carId)
      : await supabase.from('favorites').insert({ user_id: userId, car_id: carId });
    if (!error) return next;
    if (!isSupabaseTableUnavailableError(error)) {
      writeLocal(STORAGE_KEYS.FAVORITES, next);
    }
    return next;
  }

  writeLocal(STORAGE_KEYS.FAVORITES, next);
  return next;
}

export async function fetchReports(): Promise<CarReport[]> {
  if (hasSupabaseDataTables() && supabase && !isAdminSessionActive()) {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) return data as CarReport[];
    if (error && isSupabaseTableUnavailableError(error)) {
      supabaseTablesMissing = true;
    }
  }
  try {
    const res = await apiRequest<{ reports: CarReport[] }>('/api/admin/reports');
    if (Array.isArray(res.reports)) return res.reports;
  } catch {
    // fallback below
  }
  ensureLocalSeed();
  return readLocal<CarReport[]>(STORAGE_KEYS.REPORTS, SEED_REPORTS);
}

export async function submitCarReport(payload: {
  car_id: string;
  car_title: string;
  reporter_id: string | null;
  reporter_name?: string;
  reason: string;
  details: string;
}): Promise<CarReport> {
  if (hasSupabaseDataTables() && supabase && isUuid(payload.car_id) && !isAdminSessionActive()) {
    const { data, error } = await supabase
      .from('reports')
      .insert({
        car_id: payload.car_id,
        reporter_id: payload.reporter_id,
        reason: payload.reason,
        details: payload.details,
      })
      .select()
      .single();
    if (!error && data) return data as CarReport;
    if (error && !isSupabaseTableUnavailableError(error)) throw error;
    supabaseTablesMissing = true;
  }

  try {
    const res = await apiRequest<{ report: CarReport }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.report;
  } catch {
    // fallback below
  }

  const reports = readLocal<CarReport[]>(STORAGE_KEYS.REPORTS, SEED_REPORTS);
  const created: CarReport = {
    id: `rep-${Date.now()}`,
    car_id: payload.car_id,
    car_title: payload.car_title,
    reporter_id: payload.reporter_id,
    reporter_name: payload.reporter_name || 'Mehmon',
    reason: payload.reason,
    details: payload.details,
    status: 'open',
    created_at: new Date().toISOString(),
  };
  writeLocal(STORAGE_KEYS.REPORTS, [created, ...reports]);
  return created;
}

export async function updateReportStatus(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed'
): Promise<void> {
  if (hasSupabaseDataTables() && supabase && isUuid(reportId) && !isAdminSessionActive()) {
    const { error } = await supabase.from('reports').update({ status }).eq('id', reportId);
    if (!error) return;
    if (!isSupabaseTableUnavailableError(error)) throw error;
    supabaseTablesMissing = true;
  }
  try {
    await apiRequest(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return;
  } catch {
    // fallback below
  }
  const reports = readLocal<CarReport[]>(STORAGE_KEYS.REPORTS, SEED_REPORTS);
  writeLocal(
    STORAGE_KEYS.REPORTS,
    reports.map((r) => (r.id === reportId ? { ...r, status } : r))
  );
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  if (hasSupabaseDataTables() && supabase && !isAdminSessionActive()) {
    const [{ data: profiles, error }, { data: roles }] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('user_roles').select('*'),
    ]);
    if (!error && profiles) {
      return profiles.map((p) => ({
        ...(p as UserProfile),
        roles: (roles || [])
          .filter((r) => r.user_id === p.id)
          .map((r) => r.role as UserRole),
      }));
    }
    if (error && isSupabaseTableUnavailableError(error)) {
      supabaseTablesMissing = true;
    }
  }
  try {
    const res = await apiRequest<{ users: UserProfile[] }>('/api/admin/users');
    if (Array.isArray(res.users)) return res.users;
  } catch {
    // fallback below
  }
  ensureLocalSeed();
  return readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
}

export async function toggleUserAdminRole(userId: string, makeAdmin: boolean): Promise<void> {
  if (hasSupabaseDataTables() && supabase && isUuid(userId) && !isAdminSessionActive()) {
    const { error } = makeAdmin
      ? await supabase.from('user_roles').upsert({ user_id: userId, role: 'admin' })
      : await supabase.from('user_roles').delete().eq('user_id', userId).eq('role', 'admin');
    if (!error) return;
    if (!isSupabaseTableUnavailableError(error)) throw error;
    supabaseTablesMissing = true;
  }
  try {
    await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ makeAdmin }),
    });
    return;
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (status) throw err;
  }

  const users = readLocal<UserProfile[]>(STORAGE_KEYS.USERS, SEED_USERS);
  const next = users.map((u) => {
    if (u.id !== userId) return u;
    const roles: UserRole[] = makeAdmin
      ? Array.from(new Set([...u.roles, 'admin' as const]))
      : u.roles.filter((r) => r !== 'admin');
    return { ...u, roles: roles.length ? roles : (['user'] as UserRole[]) };
  });
  writeLocal(STORAGE_KEYS.USERS, next);
}
