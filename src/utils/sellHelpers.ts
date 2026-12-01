import { USD_TO_UZS_RATE } from '../data/constants';
import { BODY_INSPECTION_ZONES } from '../data/sellOptions';
import type {
  BodyZoneStatus,
  CarListing,
  Currency,
  PaintCondition,
  PaintInspectionMap,
  SellDraft,
} from '../types/car';
import { formatMileage, formatNumberWithSpaces, toUzsEquivalent } from './formatters';

export interface MarketPriceGuide {
  scope: 'model' | 'brand';
  sampleCount: number;
  minUzs: number;
  avgUzs: number;
  maxUzs: number;
  minUsd: number;
  avgUsd: number;
  maxUsd: number;
  sellerPosition: 'below' | 'fair' | 'above' | null;
  diffPercent: number;
}

export function computeMarketPriceGuide(
  cars: CarListing[],
  brand: string,
  model: string,
  enteredPrice: number,
  currency: Currency
): MarketPriceGuide | null {
  const cleanBrand = brand.trim().toLowerCase();
  const cleanModel = model.trim().toLowerCase();
  if (!cleanBrand) return null;

  const comparablePool = cars.filter(
    (c) => (c.status === 'active' || c.status === 'sold') && c.brand.toLowerCase() === cleanBrand
  );
  if (comparablePool.length === 0) return null;

  const modelMatches = cleanModel
    ? comparablePool.filter((c) => {
        const cm = c.model.toLowerCase();
        return cm === cleanModel || cm.includes(cleanModel) || cleanModel.includes(cm);
      })
    : [];

  const useModelScope = modelMatches.length >= 2;
  const targetPool = useModelScope ? modelMatches : comparablePool;
  if (targetPool.length === 0) return null;

  const uzsPrices = targetPool.map((c) => toUzsEquivalent(c.price, c.currency));
  const minUzs = Math.min(...uzsPrices);
  const maxUzs = Math.max(...uzsPrices);
  const avgUzs = Math.round(uzsPrices.reduce((sum, p) => sum + p, 0) / uzsPrices.length);

  let sellerPosition: MarketPriceGuide['sellerPosition'] = null;
  let diffPercent = 0;

  if (enteredPrice > 0 && avgUzs > 0) {
    const sellerUzs = toUzsEquivalent(enteredPrice, currency);
    diffPercent = Math.round(((sellerUzs - avgUzs) / avgUzs) * 100);
    if (diffPercent <= -8) {
      sellerPosition = 'below';
    } else if (diffPercent >= 8) {
      sellerPosition = 'above';
    } else {
      sellerPosition = 'fair';
    }
  }

  return {
    scope: useModelScope ? 'model' : 'brand',
    sampleCount: targetPool.length,
    minUzs,
    avgUzs,
    maxUzs,
    minUsd: Math.round(minUzs / USD_TO_UZS_RATE),
    avgUsd: Math.round(avgUzs / USD_TO_UZS_RATE),
    maxUsd: Math.round(maxUzs / USD_TO_UZS_RATE),
    sellerPosition,
    diffPercent,
  };
}

export function formatPaintSummary(
  paintCondition: PaintCondition,
  paintDetails?: PaintInspectionMap
): {
  cleanCount: number;
  paintedZones: string[];
  replacedZones: string[];
  summaryText: string;
} {
  const entries = paintDetails || {};
  const paintedZones: string[] = [];
  const replacedZones: string[] = [];

  for (const zone of BODY_INSPECTION_ZONES) {
    const status: BodyZoneStatus = entries[zone.id] || 'clean';
    if (status === 'painted') paintedZones.push(zone.label);
    if (status === 'replaced') replacedZones.push(zone.label);
  }

  const cleanCount = BODY_INSPECTION_ZONES.length - paintedZones.length - replacedZones.length;

  if (paintedZones.length === 0 && replacedZones.length === 0) {
    return {
      cleanCount,
      paintedZones,
      replacedZones,
      summaryText: paintCondition,
    };
  }

  const parts: string[] = [];
  if (paintedZones.length > 0) {
    parts.push(`Kraskalangan: ${paintedZones.join(', ')}`);
  }
  if (replacedZones.length > 0) {
    parts.push(`Almashtirilgan: ${replacedZones.join(', ')}`);
  }

  return {
    cleanCount,
    paintedZones,
    replacedZones,
    summaryText: parts.join(' · '),
  };
}

export function buildAutoDescription(draft: SellDraft): string {
  const titleParts = [String(draft.year), draft.brand.trim(), draft.model.trim(), draft.trim.trim()].filter(
    Boolean
  );
  const title = titleParts.join(' ');
  const mileageLabel = draft.mileage <= 0 ? 'yangi (0 km)' : `${formatNumberWithSpaces(draft.mileage)} km yurgan`;

  const sentences: string[] = [];
  sentences.push(
    `${title} sotiladi. Avtomobil ${mileageLabel}, ${draft.fuel.toLowerCase()} yoqilg'isida, ${draft.transmission.toLowerCase()} uzatmalar qutisi va ${draft.engine_volume.trim() || 'standart'} dvigatel bilan jihozlangan.`
  );

  if (draft.gas_equipment && draft.gas_equipment !== "Gaz o'rnatilmagan") {
    sentences.push(`${draft.gas_equipment} gaz uskunasi o'rnatilgan.`);
  }

  const paintSummary = formatPaintSummary(draft.paint_condition, draft.paint_details);
  if (paintSummary.paintedZones.length === 0 && paintSummary.replacedZones.length === 0) {
    sentences.push(
      `Kuzov holati: ${draft.paint_condition.toLowerCase()}, ${draft.owners_count}-qo'l (${draft.color.toLowerCase()} rang).`
    );
  } else {
    sentences.push(`Kuzov bo'yicha ma'lumot: ${paintSummary.summaryText}.`);
  }

  if (draft.features.length > 0) {
    sentences.push(`Jihozlar: ${draft.features.slice(0, 8).join(', ')}.`);
  }

  if (draft.maintenance_notes.length > 0) {
    sentences.push(`Texnik holati: ${draft.maintenance_notes.join(', ').toLowerCase()}.`);
  }

  const dealTerms: string[] = [];
  if (draft.negotiable) dealTerms.push('narxi mashina oldida kelishiladi');
  if (draft.exchange_possible) dealTerms.push('almashtirish varianti ko‘rib chiqiladi');
  if (draft.credit_available) dealTerms.push('kredit / lizing imkoniyati bor');
  if (dealTerms.length > 0) {
    sentences.push(`Savdo shartlari: ${dealTerms.join(', ')}.`);
  }
  if (draft.deal_notes.trim()) {
    sentences.push(draft.deal_notes.trim());
  }

  return sentences.join(' ');
}

export interface CompletenessCheckItem {
  id: string;
  label: string;
  done: boolean;
  step: number;
}

export function evaluateListingCompleteness(draft: SellDraft): {
  completedCount: number;
  totalCount: number;
  items: CompletenessCheckItem[];
} {
  const hasIdentity = Boolean(draft.brand.trim() && draft.model.trim() && draft.trim.trim());
  const hasSpecs = Boolean(draft.engine_volume.trim() && draft.mileage >= 0);
  const hasFeatures = draft.features.length >= 2 || draft.maintenance_notes.length >= 1;
  const hasPhotos = draft.images.length >= 4;
  const hasPrice = Number(draft.price) > 0;
  const hasDescription = draft.description.trim().length >= 40;
  const hasContact = Boolean(draft.city.trim() && draft.phone.trim().length >= 9);
  const hasVin = draft.vin.trim().length >= 5;

  const items: CompletenessCheckItem[] = [
    { id: 'identity', label: 'Brend, model va pozitsiya', done: hasIdentity, step: 1 },
    { id: 'specs', label: 'Texnik holat va dvigatel', done: hasSpecs, step: 2 },
    { id: 'features', label: 'Jihozlar va texnik tayyorlik', done: hasFeatures, step: 2 },
    { id: 'photos', label: 'Kamida 4 ta aniq surat', done: hasPhotos, step: 3 },
    { id: 'price', label: 'Narx va savdo shartlari', done: hasPrice, step: 4 },
    { id: 'desc', label: 'Batafsil sotuvchi izohi (40+ belgi)', done: hasDescription, step: 4 },
    { id: 'contact', label: 'Aloqa va hudud', done: hasContact, step: 4 },
    { id: 'vin', label: 'VIN / kuzov raqami (ixtiyoriy)', done: hasVin, step: 1 },
  ];

  return {
    completedCount: items.filter((i) => i.done).length,
    totalCount: items.length,
    items,
  };
}

export function formatShortCarSummary(draft: SellDraft): string {
  return [
    formatMileage(Number(draft.mileage || 0)),
    draft.fuel,
    draft.transmission,
    draft.engine_volume,
    draft.color,
  ]
    .filter(Boolean)
    .join(' · ');
}
