import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_CARS } from '../data/demoDataset';
import type { SellDraft } from '../types/car';
import {
  buildAutoDescription,
  computeMarketPriceGuide,
  evaluateListingCompleteness,
  formatPaintSummary,
} from './sellHelpers';
import { sellStep1Schema, sellStep2Schema, sellStep4Schema } from './validation';

const makeDraft = (overrides: Partial<SellDraft> = {}): SellDraft => ({
  step: 1,
  brand: 'Chevrolet',
  model: 'Cobalt',
  trim: 'LTZ',
  year: 2023,
  body_type: 'Sedan',
  vin: 'XWBJA69VEP0123456',
  mileage: 28000,
  fuel: 'Gaz/Metan',
  transmission: 'Avtomat',
  engine_volume: '1.5 L',
  engine_power: '106',
  gas_equipment: 'Metan (4-avlod)',
  drive_type: 'Old',
  color: 'Oq',
  paint_condition: "Toza (bo'yalmagan)",
  paint_details: {},
  owners_count: 1,
  features: ['ABS tormoz', 'Konditsioner', 'Orqa kamera'],
  maintenance_notes: ['Moy va filtrlar almashtirilgan', 'Yangi shinalar'],
  images: [
    { id: '1', url: '/1.jpg', is_cover: true },
    { id: '2', url: '/2.jpg', is_cover: false },
    { id: '3', url: '/3.jpg', is_cover: false },
    { id: '4', url: '/4.jpg', is_cover: false },
  ],
  price: '160000000',
  currency: 'UZS',
  negotiable: true,
  exchange_possible: true,
  credit_available: false,
  deal_notes: 'Cobalt yoki Gentra bilan kelishiladi',
  description:
    '2023 Chevrolet Cobalt LTZ sotiladi, holati a’lo, metan 4-avlod o‘rnatilgan.',
  city: 'Toshkent',
  phone: '+998901234567',
  telegram: 'avtora_seller',
  seller_type: 'Jismoniy shaxs',
  viewing_hours: 'Har kuni 09:00 – 21:00',
  ...overrides,
});

test('computeMarketPriceGuide aggregates comparable UZS prices and positions seller price', () => {
  const guide = computeMarketPriceGuide(DEMO_CARS, 'Chevrolet', 'Cobalt', 100_000_000, 'UZS');
  assert.ok(guide);
  assert.equal(guide.scope, 'model');
  assert.ok(guide.sampleCount >= 2);
  assert.ok(guide.minUzs <= guide.avgUzs && guide.avgUzs <= guide.maxUzs);
  assert.equal(guide.sellerPosition, 'below');

  const highGuide = computeMarketPriceGuide(DEMO_CARS, 'Chevrolet', 'Cobalt', 500_000_000, 'UZS');
  assert.equal(highGuide?.sellerPosition, 'above');

  const unknownBrand = computeMarketPriceGuide(DEMO_CARS, 'NonExistentBrand', 'ModelX', 0, 'UZS');
  assert.equal(unknownBrand, null);
});

test('formatPaintSummary reports clean zones vs painted/replaced panels', () => {
  const clean = formatPaintSummary("Toza (bo'yalmagan)", {});
  assert.equal(clean.cleanCount, 10);
  assert.equal(clean.paintedZones.length, 0);

  const partial = formatPaintSummary("Qisman bo'yalgan (kosmetik)", {
    hood: 'painted',
    front_bumper: 'replaced',
  });
  assert.equal(partial.cleanCount, 8);
  assert.deepEqual(partial.paintedZones, ['Kapot']);
  assert.deepEqual(partial.replacedZones, ['Old bamper']);
  assert.ok(partial.summaryText.includes('Kapot'));
  assert.ok(partial.summaryText.includes('Old bamper'));
});

test('buildAutoDescription generates coherent Uzbek summary including trim, gas, and features', () => {
  const draft = makeDraft();
  const text = buildAutoDescription(draft);
  assert.ok(text.includes('2023 Chevrolet Cobalt LTZ'));
  assert.ok(text.includes('28 000 km'));
  assert.ok(text.includes('Metan (4-avlod)'));
  assert.ok(text.includes('ABS tormoz'));
  assert.ok(text.includes('kelishiladi'));
});

test('evaluateListingCompleteness accurately scores complete vs sparse drafts', () => {
  const full = evaluateListingCompleteness(makeDraft());
  assert.equal(full.completedCount, 8);
  assert.equal(full.totalCount, 8);

  const sparse = evaluateListingCompleteness(
    makeDraft({
      trim: '',
      vin: '',
      features: [],
      maintenance_notes: [],
      images: [{ id: '1', url: '/1.jpg', is_cover: true }],
      price: '',
      description: 'Qisqa',
    })
  );
  assert.ok(sparse.completedCount < full.completedCount);
});

test('extended sell Zod schemas validate VIN, engine power, and deal notes', () => {
  assert.equal(
    sellStep1Schema.safeParse({
      brand: 'Chevrolet',
      model: 'Cobalt',
      trim: 'LTZ',
      year: 2023,
      body_type: 'Sedan',
      vin: 'BAD VIN!',
    }).success,
    false
  );

  assert.equal(
    sellStep1Schema.safeParse({
      brand: 'Chevrolet',
      model: 'Cobalt',
      trim: 'LTZ',
      year: 2023,
      body_type: 'Sedan',
      vin: 'XWBJA69VEP0123456',
    }).success,
    true
  );

  assert.equal(
    sellStep2Schema.safeParse({
      mileage: 12000,
      fuel: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '1.5 L',
      engine_power: '5',
      drive_type: 'Old',
      color: 'Oq',
      paint_condition: "Toza (bo'yalmagan)",
      owners_count: 1,
    }).success,
    false
  );

  assert.equal(
    sellStep4Schema.safeParse({
      price: 15000,
      currency: 'USD',
      negotiable: true,
      exchange_possible: true,
      credit_available: false,
      deal_notes: 'Boshlangich 30%',
      description: 'Mashina ideal holatda, birinchi qol, texnik korikdan otgan.',
      city: 'Toshkent',
      phone: '+998901234567',
      telegram: '@avtora_uz',
      seller_type: 'Jismoniy shaxs',
      viewing_hours: 'Har kuni 09:00 – 21:00',
    }).success,
    true
  );
});
