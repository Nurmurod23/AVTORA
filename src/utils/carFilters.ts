import {
  LUXURY_BRANDS,
  LUXURY_PRICE_THRESHOLD_UZS,
  USD_TO_UZS_RATE,
} from '../data/constants.ts';
import type { CarFilterState, CarListing, MarketplaceStats } from '../types/car.ts';
import { toUzsEquivalent } from './formatters.ts';

export const DEFAULT_FILTER_STATE: CarFilterState = {
  query: '',
  brand: '',
  model: '',
  yearMin: '',
  yearMax: '',
  priceMin: '',
  priceMax: '',
  currency: 'ALL',
  mileageMax: '',
  fuel: '',
  transmission: '',
  bodyType: '',
  engineVolume: '',
  color: '',
  driveType: '',
  city: '',
  status: 'active',
  condition: 'all',
  isFeatured: false,
  isVerified: false,
  luxuryOnly: false,
  ecoOnly: false,
  sort: 'newest',
};

export function isLuxuryListing(car: CarListing): boolean {
  const uzsPrice = toUzsEquivalent(car.price, car.currency);
  return (
    uzsPrice >= LUXURY_PRICE_THRESHOLD_UZS ||
    ((LUXURY_BRANDS as readonly string[]).includes(car.brand) && uzsPrice >= 450_000_000)
  );
}

export function isEcoListing(car: CarListing): boolean {
  return car.fuel === 'Elektr' || car.fuel === 'Gibrid';
}

export function matchesEngineVolumeFilter(car: CarListing, filterValue: string): boolean {
  if (!filterValue) return true;
  const vol = (car.engine_volume || '').toLowerCase();
  if (filterValue === 'Elektr') {
    return car.fuel === 'Elektr' || vol.includes('elektr') || vol.includes('kwh');
  }

  const numMatch = vol.match(/(\d+(?:\.\d+)?)/);
  const liters = numMatch ? Number(numMatch[1]) : null;
  if (filterValue === '1.0-1.5') {
    return liters !== null && liters >= 0.8 && liters <= 1.55 && !vol.includes('kwh');
  }
  if (filterValue === '1.6-2.0') {
    return liters !== null && liters > 1.55 && liters <= 2.05 && !vol.includes('kwh');
  }
  if (filterValue === '2.1-3.0') {
    return liters !== null && liters > 2.05 && liters <= 3.05 && !vol.includes('kwh');
  }
  if (filterValue === '3.0+') {
    return liters !== null && liters > 3.05 && !vol.includes('kwh');
  }
  return vol.includes(filterValue.toLowerCase());
}

export function matchesBodyTypeFilter(car: CarListing, selectedBodyType: string): boolean {
  if (!selectedBodyType) return true;
  if (car.body_type === selectedBodyType) return true;
  if (
    (selectedBodyType === 'SUV' || selectedBodyType === 'Krossover') &&
    car.body_type === 'Krossover / SUV'
  ) {
    return true;
  }
  return false;
}

export function filterAndSortCars(
  cars: CarListing[],
  filters: CarFilterState,
  options: { allowPending?: boolean } = {}
): CarListing[] {
  const q = filters.query.trim().toLowerCase();
  const brand = filters.brand.trim().toLowerCase();
  const model = filters.model.trim().toLowerCase();
  const yearMin = filters.yearMin ? Number(filters.yearMin) : null;
  const yearMax = filters.yearMax ? Number(filters.yearMax) : null;
  const priceMin = filters.priceMin ? Number(filters.priceMin) : null;
  const priceMax = filters.priceMax ? Number(filters.priceMax) : null;
  const mileageMax = filters.mileageMax ? Number(filters.mileageMax) : null;

  const targetCurrency = filters.currency === 'ALL' ? 'UZS' : filters.currency;

  const effectiveStatus =
    filters.status === 'pending' && !options.allowPending ? 'active' : filters.status;

  const filtered = cars.filter((car) => {
    if (effectiveStatus === 'all_public') {
      if (car.status !== 'active' && car.status !== 'sold') return false;
    } else if (car.status !== effectiveStatus) {
      return false;
    }

    if (q) {
      const haystack =
        `${car.brand} ${car.model} ${car.year} ${car.city} ${car.body_type} ${car.fuel} ${car.engine_volume} ${car.description}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (brand && car.brand.toLowerCase() !== brand) return false;
    if (model && !car.model.toLowerCase().includes(model)) return false;

    if (yearMin !== null && !Number.isNaN(yearMin) && car.year < yearMin) return false;
    if (yearMax !== null && !Number.isNaN(yearMax) && car.year > yearMax) return false;

    if (filters.currency !== 'ALL' && car.currency !== filters.currency) {
      if (priceMin === null && priceMax === null) return false;
    }

    const carPriceInTarget =
      targetCurrency === car.currency
        ? car.price
        : targetCurrency === 'UZS'
          ? toUzsEquivalent(car.price, car.currency)
          : Math.round(toUzsEquivalent(car.price, car.currency) / USD_TO_UZS_RATE);

    if (priceMin !== null && !Number.isNaN(priceMin) && carPriceInTarget < priceMin) return false;
    if (priceMax !== null && !Number.isNaN(priceMax) && carPriceInTarget > priceMax) return false;

    if (mileageMax !== null && !Number.isNaN(mileageMax) && car.mileage > mileageMax) return false;

    if (filters.fuel && car.fuel !== filters.fuel) return false;
    if (filters.transmission && car.transmission !== filters.transmission) return false;
    if (!matchesBodyTypeFilter(car, filters.bodyType)) return false;
    if (!matchesEngineVolumeFilter(car, filters.engineVolume)) return false;
    if (filters.color && car.color !== filters.color) return false;
    if (filters.driveType && car.drive_type !== filters.driveType) return false;
    if (filters.city && car.city !== filters.city) return false;

    if (filters.condition === 'new' && car.mileage > 100) return false;
    if (filters.condition === 'used' && car.mileage <= 100) return false;

    if (filters.isFeatured && !car.is_featured) return false;
    if (filters.isVerified && !car.is_verified) return false;
    if (filters.luxuryOnly && !isLuxuryListing(car)) return false;
    if (filters.ecoOnly && !isEcoListing(car)) return false;

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'cheapest':
        return toUzsEquivalent(a.price, a.currency) - toUzsEquivalent(b.price, b.currency);
      case 'expensive':
        return toUzsEquivalent(b.price, b.currency) - toUzsEquivalent(a.price, a.currency);
      case 'most_viewed':
        return b.views_count - a.views_count;
      case 'lowest_mileage':
        return a.mileage - b.mileage;
      case 'newest':
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  return sorted;
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): {
  items: T[];
  totalPages: number;
  currentPage: number;
} {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    totalPages,
    currentPage,
  };
}

export function getSimilarCars(target: CarListing, allCars: CarListing[], limit = 3): CarListing[] {
  const targetUzs = toUzsEquivalent(target.price, target.currency);
  return allCars
    .filter((c) => c.id !== target.id && c.status === 'active')
    .map((c) => {
      let score = 0;
      if (c.brand === target.brand) score += 3;
      if (c.body_type === target.body_type) score += 2;
      const diffRatio =
        Math.abs(toUzsEquivalent(c.price, c.currency) - targetUzs) / Math.max(1, targetUzs);
      if (diffRatio < 0.25) score += 2;
      if (c.city === target.city) score += 1;
      return { car: c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.car);
}

export function computeMarketplaceStats(
  cars: CarListing[],
  registeredUsersCount: number
): MarketplaceStats {
  const activeListings = cars.filter((c) => c.status === 'active').length;
  const soldListings = cars.filter((c) => c.status === 'sold').length;
  const verifiedListings = cars.filter((c) => c.status === 'active' && Boolean(c.is_verified)).length;
  return {
    totalListings: activeListings + soldListings,
    activeListings,
    soldListings,
    registeredUsers: registeredUsersCount,
    verifiedListings,
  };
}
