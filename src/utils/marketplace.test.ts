import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMileage,
  formatPrice,
  formatSecondaryPrice,
  formatUzPhone,
  toUzsEquivalent,
} from './formatters';
import {
  DEFAULT_FILTER_STATE,
  computeMarketplaceStats,
  filterAndSortCars,
  getSimilarCars,
  paginateItems,
} from './carFilters';
import { CAR_CATEGORIES, HOMEPAGE_POPULAR_BRANDS } from '../data/constants';
import { DEMO_CARS, DEMO_USERS } from '../data/demoDataset';
import {
  changePasswordSchema,
  loginSchema,
  resetPasswordSchema,
  sellStep1Schema,
  sellStep2Schema,
  sellStep4Schema,
  strongPasswordSchema,
  verifyOtpSchema,
} from './validation';
import {
  constantTimeEqual,
  evaluatePasswordStrength,
  evaluateRateLimit,
  generateSecureOtpCode,
  generateSecureToken,
  hashPasswordPBKDF2,
  recordRateLimitFailure,
  sha256Hex,
  verifyPasswordPBKDF2,
} from './passwordSecurity';
import { isSupabaseTableUnavailableError, isUuid } from '../services/marketplaceService';
import type { CarListing } from '../types/car';

const makeCar = (overrides: Partial<CarListing>): CarListing => ({
  id: 'car-1',
  user_id: 'user-1',
  seller_name: 'Jasur',
  brand: 'Chevrolet',
  model: 'Cobalt',
  year: 2023,
  price: 150000000,
  currency: 'UZS',
  negotiable: true,
  exchange_possible: false,
  credit_available: false,
  mileage: 25000,
  fuel: 'Benzin',
  transmission: 'Avtomat',
  body_type: 'Sedan',
  engine_volume: '1.5 L',
  drive_type: 'Old',
  color: 'Oq',
  paint_condition: "Toza (bo'yalmagan)",
  owners_count: 1,
  description: 'Yaxshi holatda, toza mashina.',
  city: 'Toshkent',
  phone: '+998901234567',
  telegram: 'jasur_uz',
  status: 'active',
  is_featured: false,
  is_verified: true,
  views_count: 10,
  created_at: '2026-11-20T10:00:00.000Z',
  images: [{ id: 'img-1', car_id: 'car-1', url: '/test.jpg', position: 0, is_cover: true }],
  ...overrides,
});

test('formatPrice formats UZS and USD with space thousand separators', () => {
  assert.equal(formatPrice(185000000, 'UZS'), "185 000 000 so'm");
  assert.equal(formatPrice(14500, 'USD'), '$14 500');
  assert.equal(formatMileage(0), 'Yangi (0 km)');
  assert.equal(formatMileage(42500), '42 500 km');
  assert.equal(formatUzPhone('+998901234567'), '+998 90 123 45 67');
  assert.ok(formatSecondaryPrice(10000, 'USD').includes("so'm"));
});

test('filterAndSortCars filters by brand, condition, transmission, and normalizes UZS/USD sorting', () => {
  const cars: CarListing[] = [
    makeCar({ id: 'c1', brand: 'Chevrolet', model: 'Cobalt', price: 150000000, currency: 'UZS', mileage: 35000, created_at: '2026-11-10T10:00:00.000Z' }),
    makeCar({ id: 'c2', brand: 'BYD', model: 'Song Plus', price: 30000, currency: 'USD', mileage: 0, transmission: 'Avtomat', created_at: '2026-11-25T10:00:00.000Z' }),
    makeCar({ id: 'c3', brand: 'Kia', model: 'K5', price: 20000, currency: 'USD', mileage: 18000, status: 'pending', created_at: '2026-11-28T10:00:00.000Z' }),
    makeCar({ id: 'c4', brand: 'Chevrolet', model: 'Malibu 2', price: 24000, currency: 'USD', mileage: 45000, created_at: '2026-11-15T10:00:00.000Z' }),
  ];

  // Excludes non-active listings
  const activeOnly = filterAndSortCars(cars, DEFAULT_FILTER_STATE);
  assert.equal(activeOnly.length, 3);
  assert.equal(activeOnly[0].id, 'c2'); // newest first

  // Brand filter
  const chevys = filterAndSortCars(cars, { ...DEFAULT_FILTER_STATE, brand: 'Chevrolet' });
  assert.equal(chevys.length, 2);

  // New cars condition (mileage <= 100)
  const brandNew = filterAndSortCars(cars, { ...DEFAULT_FILTER_STATE, condition: 'new' });
  assert.equal(brandNew.length, 1);
  assert.equal(brandNew[0].id, 'c2');

  // Cross-currency cheapest sorting: 150M UZS < $24,000 (~308M UZS) < $30,000 (~385M UZS)
  const cheapest = filterAndSortCars(cars, { ...DEFAULT_FILTER_STATE, sort: 'cheapest' });
  assert.deepEqual(cheapest.map((c) => c.id), ['c1', 'c4', 'c2']);
  assert.ok(toUzsEquivalent(24000, 'USD') > 150000000);
});

test('paginateItems and getSimilarCars return accurate slices and matches', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  const page2 = paginateItems(items, 2, 3);
  assert.deepEqual(page2.items, [4, 5, 6]);
  assert.equal(page2.totalPages, 3);

  const target = makeCar({ id: 'target', brand: 'Chevrolet', body_type: 'Sedan', city: 'Toshkent' });
  const pool = [
    target,
    makeCar({ id: 's1', brand: 'Chevrolet', body_type: 'Sedan', city: 'Toshkent' }),
    makeCar({ id: 's2', brand: 'BYD', body_type: 'Krossover / SUV', city: 'Samarqand', price: 400000000 }),
  ];
  const similar = getSimilarCars(target, pool, 2);
  assert.equal(similar[0].id, 's1');
});

test('Zod validation schemas enforce Uzbek rules and reject invalid inputs', () => {
  const badStep1 = sellStep1Schema.safeParse({ brand: '', model: '', year: 1960, body_type: '' });
  assert.equal(badStep1.success, false);

  const goodStep1 = sellStep1Schema.safeParse({ brand: 'Chevrolet', model: 'Gentra', year: 2022, body_type: 'Sedan' });
  assert.equal(goodStep1.success, true);

  const badStep2 = sellStep2Schema.safeParse({
    mileage: -10,
    fuel: 'Benzin',
    transmission: 'Avtomat',
    engine_volume: '1.5',
    drive_type: 'Old',
    color: 'Oq',
    paint_condition: "Toza (bo'yalmagan)",
    owners_count: 0,
  });
  assert.equal(badStep2.success, false);

  const badStep4 = sellStep4Schema.safeParse({
    price: 0,
    currency: 'UZS',
    negotiable: true,
    exchange_possible: false,
    credit_available: false,
    description: 'Qisqa',
    city: 'Toshkent',
    phone: '12345',
    telegram: '',
  });
  assert.equal(badStep4.success, false);

  const goodLogin = loginSchema.safeParse({ email: 'user@avtora.uz', password: 'secret123' });
  assert.equal(goodLogin.success, true);
});

test('verifyOtpSchema requires exactly 6 digits', () => {
  assert.equal(verifyOtpSchema.safeParse({ code: '482910' }).success, true);
  assert.equal(verifyOtpSchema.safeParse({ code: '12345' }).success, false);
  assert.equal(verifyOtpSchema.safeParse({ code: 'abcdef' }).success, false);
  assert.equal(verifyOtpSchema.safeParse({ code: '1234567' }).success, false);
});

test('sellStep4Schema accepts formatted Uzbek phones and Telegram handles/links', () => {
  const valid = sellStep4Schema.safeParse({
    price: 185000000,
    currency: 'UZS',
    negotiable: true,
    exchange_possible: false,
    credit_available: false,
    description: 'Mashina ideal holatda, birinchi qo‘l, texnik ko‘rikdan o‘tgan.',
    city: 'Toshkent',
    phone: '+998 (90) 123-45-67',
    telegram: 'https://t.me/avtora_uz',
  });
  assert.equal(valid.success, true);
});

test('isUuid and isSupabaseTableUnavailableError detect schema errors and IDs accurately', () => {
  assert.equal(isUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isUuid('car-gentra-2023'), false);
  assert.equal(isSupabaseTableUnavailableError({ status: 404 }), true);
  assert.equal(isSupabaseTableUnavailableError({ code: 'PGRST205', message: "Could not find the table 'public.cars'" }), true);
  assert.equal(isSupabaseTableUnavailableError({ code: '42501', message: 'permission denied' }), false);
});

test('passwordSecurity enforces strong passwords, PBKDF2 hashing, and rate limiting', async () => {
  assert.equal(evaluatePasswordStrength('password').isAcceptable, false);
  assert.equal(evaluatePasswordStrength('sardor123', 'sardor@avtora.uz').isAcceptable, false);
  assert.equal(evaluatePasswordStrength('Short1A').isAcceptable, false);
  assert.equal(evaluatePasswordStrength('Avtora2026!').isAcceptable, true);
  assert.equal(evaluatePasswordStrength('Avtora2026!').score, 4);

  assert.equal(strongPasswordSchema.safeParse('weakpass').success, false);
  assert.equal(strongPasswordSchema.safeParse('StrongPass9').success, true);

  assert.equal(
    resetPasswordSchema.safeParse({ password: 'StrongPass9', confirmPassword: 'Different9' }).success,
    false
  );
  assert.equal(
    resetPasswordSchema.safeParse({ password: 'StrongPass9', confirmPassword: 'StrongPass9' }).success,
    true
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'StrongPass9',
      newPassword: 'StrongPass9',
      confirmPassword: 'StrongPass9',
    }).success,
    false
  );

  const hash = await hashPasswordPBKDF2('Avtora2026!');
  assert.ok(hash.startsWith('pbkdf2_sha256$100000$'));
  assert.equal(await verifyPasswordPBKDF2('Avtora2026!', hash), true);
  assert.equal(await verifyPasswordPBKDF2('WrongPass1!', hash), false);

  const otp = generateSecureOtpCode();
  assert.match(otp, /^\d{6}$/);
  assert.equal(generateSecureToken(16).length, 32);
  assert.equal(constantTimeEqual(await sha256Hex('abc'), await sha256Hex('abc')), true);

  const opts = { maxAttempts: 3, windowMs: 60000, lockoutMs: 30000 };
  let entry = recordRateLimitFailure(undefined, { ...opts, now: 1000 });
  assert.equal(evaluateRateLimit(entry, { ...opts, now: 2000 }).allowed, true);
  entry = recordRateLimitFailure(entry, { ...opts, now: 2000 });
  entry = recordRateLimitFailure(entry, { ...opts, now: 3000 });
  const blocked = evaluateRateLimit(entry, { ...opts, now: 4000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.remainingSeconds > 0);
  assert.equal(evaluateRateLimit(entry, { ...opts, now: 35000 }).allowed, true);
});

test('demo dataset contains 100 realistic UZS listings across 20 demo users, 12 brands, and 12 categories', () => {
  assert.equal(DEMO_USERS.length, 20);
  assert.equal(DEMO_CARS.length, 100);

  const userIds = new Set(DEMO_USERS.map((u) => u.id));
  const carIds = new Set(DEMO_CARS.map((c) => c.id));
  assert.equal(userIds.size, 20);
  assert.equal(carIds.size, 100);

  for (const user of DEMO_USERS) {
    assert.equal(user.is_demo, true);
    assert.ok(user.email?.endsWith('@demo.avtora.uz'));
  }

  let activeCount = 0;
  let soldCount = 0;
  let pendingCount = 0;
  let featuredCount = 0;

  for (const car of DEMO_CARS) {
    assert.equal(car.currency, 'UZS');
    assert.equal(car.is_demo, true);
    assert.ok(userIds.has(car.user_id));
    assert.ok(car.images.length >= 2);
    assert.ok(car.description.length >= 20);
    if (car.status === 'active') activeCount++;
    if (car.status === 'sold') soldCount++;
    if (car.status === 'pending') pendingCount++;
    if (car.is_featured) featuredCount++;
  }

  assert.equal(activeCount, 84);
  assert.equal(soldCount, 10);
  assert.equal(pendingCount, 6);
  assert.ok(featuredCount >= 12);

  for (const brand of HOMEPAGE_POPULAR_BRANDS) {
    assert.ok(
      DEMO_CARS.some((c) => c.brand === brand.name && c.status === 'active'),
      `Missing active demo car for brand ${brand.name}`
    );
  }

  for (const cat of CAR_CATEGORIES) {
    const matches = filterAndSortCars(DEMO_CARS, {
      ...DEFAULT_FILTER_STATE,
      bodyType: cat.filterPatch.bodyType || '',
      fuel: cat.filterPatch.fuel || '',
      luxuryOnly: Boolean(cat.filterPatch.luxuryOnly),
    });
    assert.ok(matches.length >= 1, `Missing active demo car for category ${cat.id}`);
  }
});

test('filterAndSortCars supports engine capacity, status gating, luxury/eco flags, and most_viewed sorting', () => {
  const smallEngine = filterAndSortCars(DEMO_CARS, {
    ...DEFAULT_FILTER_STATE,
    engineVolume: '1.0-1.5',
  });
  assert.ok(smallEngine.length > 0);

  const electricOnly = filterAndSortCars(DEMO_CARS, {
    ...DEFAULT_FILTER_STATE,
    engineVolume: 'Elektr',
  });
  assert.ok(electricOnly.length > 0);
  assert.ok(electricOnly.every((c) => c.fuel === 'Elektr'));

  const soldPublic = filterAndSortCars(DEMO_CARS, {
    ...DEFAULT_FILTER_STATE,
    status: 'sold',
  });
  assert.equal(soldPublic.length, 10);
  assert.ok(soldPublic.every((c) => c.status === 'sold'));

  // Non-admin callers requesting pending should fall back to active cars only
  const pendingBlocked = filterAndSortCars(
    DEMO_CARS,
    { ...DEFAULT_FILTER_STATE, status: 'pending' },
    { allowPending: false }
  );
  assert.equal(pendingBlocked.length, 84);

  // Admin callers requesting pending receive pending listings
  const pendingAdmin = filterAndSortCars(
    DEMO_CARS,
    { ...DEFAULT_FILTER_STATE, status: 'pending' },
    { allowPending: true }
  );
  assert.equal(pendingAdmin.length, 6);

  const mostViewed = filterAndSortCars(DEMO_CARS, {
    ...DEFAULT_FILTER_STATE,
    sort: 'most_viewed',
  });
  assert.ok(mostViewed[0].views_count >= mostViewed[1].views_count);

  const luxuryCars = filterAndSortCars(DEMO_CARS, {
    ...DEFAULT_FILTER_STATE,
    luxuryOnly: true,
  });
  assert.ok(luxuryCars.length >= 5);

  const stats = computeMarketplaceStats(DEMO_CARS, DEMO_USERS.length);
  assert.equal(stats.activeListings, 84);
  assert.equal(stats.soldListings, 10);
  assert.equal(stats.totalListings, 94);
  assert.equal(stats.registeredUsers, 20);
  assert.ok(stats.verifiedListings > 0);
});
