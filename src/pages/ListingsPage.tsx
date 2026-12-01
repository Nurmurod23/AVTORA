import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  LayoutGrid,
  List,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CarCard } from '../components/CarCard';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/card';
import { Input, Select } from '../components/ui/input';
import { useApp } from '../context/AppContext';
import {
  BODY_TYPES,
  CAR_COLORS,
  CAR_YEARS,
  DRIVE_TYPES,
  ENGINE_CAPACITY_OPTIONS,
  FUEL_TYPES,
  POPULAR_BRANDS,
  TRANSMISSION_TYPES,
  UZBEKISTAN_REGIONS,
} from '../data/constants';
import { fetchFilteredCarsFromSupabase } from '../services/marketplaceService';
import type { CarFilterState, CarListing, PublicStatusFilter, SortOption } from '../types/car';
import {
  DEFAULT_FILTER_STATE,
  filterAndSortCars,
  paginateItems,
} from '../utils/carFilters';

const PAGE_SIZE = 12;

function getPaginationRange(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

function parseSearchParamsToFilters(
  sp: URLSearchParams,
  isAdmin: boolean
): CarFilterState {
  const statusParam = sp.get('status') || 'active';
  const validStatus: PublicStatusFilter =
    statusParam === 'sold' ||
    statusParam === 'all_public' ||
    (statusParam === 'pending' && isAdmin)
      ? statusParam
      : 'active';

  const sortParam = sp.get('sort') || 'newest';
  const validSort: SortOption =
    sortParam === 'cheapest' ||
    sortParam === 'expensive' ||
    sortParam === 'most_viewed' ||
    sortParam === 'lowest_mileage'
      ? sortParam
      : 'newest';

  return {
    ...DEFAULT_FILTER_STATE,
    query: sp.get('q') || '',
    brand: sp.get('brand') || '',
    model: sp.get('model') || '',
    yearMin: sp.get('yearMin') || '',
    yearMax: sp.get('yearMax') || '',
    priceMin: sp.get('priceMin') || '',
    priceMax: sp.get('priceMax') || '',
    currency: (sp.get('currency') as CarFilterState['currency']) || 'ALL',
    mileageMax: sp.get('mileageMax') || '',
    fuel: sp.get('fuel') || '',
    transmission: sp.get('transmission') || '',
    bodyType: sp.get('bodyType') || '',
    engineVolume: sp.get('engineVolume') || '',
    color: sp.get('color') || '',
    driveType: sp.get('driveType') || '',
    city: sp.get('city') || '',
    status: validStatus,
    condition: (sp.get('condition') as CarFilterState['condition']) || 'all',
    isFeatured: sp.get('featured') === '1',
    isVerified: sp.get('verified') === '1',
    luxuryOnly: sp.get('luxury') === '1',
    ecoOnly: sp.get('eco') === '1',
    sort: validSort,
  };
}

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cars, loadingCars, carsError, reloadCars, isAdmin } = useApp();

  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [supabaseCars, setSupabaseCars] = useState<CarListing[] | null>(null);

  const [filters, setFilters] = useState<CarFilterState>(() =>
    parseSearchParamsToFilters(searchParams, isAdmin)
  );

  useEffect(() => {
    setPage(1);
    setFilters(parseSearchParamsToFilters(searchParams, isAdmin));
  }, [searchParams, isAdmin]);

  useEffect(() => {
    if (loadingCars) return;
    let active = true;
    void fetchFilteredCarsFromSupabase(filters, { allowPending: isAdmin }).then((rows) => {
      if (active) setSupabaseCars(rows);
    });
    return () => {
      active = false;
    };
  }, [filters, isAdmin, loadingCars]);

  const updateFilter = <K extends keyof CarFilterState>(key: K, value: CarFilterState[K]) => {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'brand' ? { model: '' } : {}),
    }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters(DEFAULT_FILTER_STATE);
    setSearchParams({});
  };

  const filteredCars = useMemo(() => {
    if (supabaseCars !== null) return supabaseCars;
    return filterAndSortCars(cars, filters, { allowPending: isAdmin });
  }, [supabaseCars, cars, filters, isAdmin]);

  const paginated = useMemo(
    () => paginateItems(filteredCars, page, PAGE_SIZE),
    [filteredCars, page]
  );

  const paginationRange = useMemo(
    () => getPaginationRange(paginated.currentPage, paginated.totalPages),
    [paginated.currentPage, paginated.totalPages]
  );

  const selectedBrandModels = useMemo(() => {
    return POPULAR_BRANDS.find((b) => b.name === filters.brand)?.popularModels || [];
  }, [filters.brand]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query) count++;
    if (filters.brand) count++;
    if (filters.model) count++;
    if (filters.yearMin || filters.yearMax) count++;
    if (filters.priceMin || filters.priceMax) count++;
    if (filters.currency !== 'ALL') count++;
    if (filters.mileageMax) count++;
    if (filters.fuel) count++;
    if (filters.transmission) count++;
    if (filters.bodyType) count++;
    if (filters.engineVolume) count++;
    if (filters.color) count++;
    if (filters.driveType) count++;
    if (filters.city) count++;
    if (filters.status !== 'active') count++;
    if (filters.condition !== 'all') count++;
    if (filters.isFeatured) count++;
    if (filters.isVerified) count++;
    if (filters.luxuryOnly) count++;
    if (filters.ecoOnly) count++;
    return count;
  }, [filters]);

  const renderFilterForm = () => (
    <div className="space-y-4">
      <div>
        <label htmlFor="filter-q" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Kalit so&apos;z
        </label>
        <Input
          id="filter-q"
          value={filters.query}
          onChange={(e) => updateFilter('query', e.target.value)}
          placeholder="Masalan: Malibu, BYD, lyuk..."
        />
      </div>

      {/* Condition segmented control */}
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Holati
        </span>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          {[
            { id: 'all', label: 'Barchasi' },
            { id: 'new', label: 'Yangi' },
            { id: 'used', label: 'Probegli' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateFilter('condition', opt.id as CarFilterState['condition'])}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filters.condition === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Listing Status Filter */}
      <div>
        <label htmlFor="filter-status" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          E&apos;lon holati (status)
        </label>
        <Select
          id="filter-status"
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value as PublicStatusFilter)}
        >
          <option value="active">Faol (sotuvda)</option>
          <option value="sold">Sotilgan</option>
          <option value="all_public">Barchasi (faol va sotilgan)</option>
          {isAdmin && <option value="pending">Tekshiruvda (Admin)</option>}
        </Select>
      </div>

      <div>
        <label htmlFor="filter-brand" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Brend
        </label>
        <Select
          id="filter-brand"
          value={filters.brand}
          onChange={(e) => updateFilter('brand', e.target.value)}
        >
          <option value="">Barchasi</option>
          {POPULAR_BRANDS.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor="filter-model" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Model
        </label>
        {selectedBrandModels.length > 0 ? (
          <Select
            id="filter-model"
            value={filters.model}
            onChange={(e) => updateFilter('model', e.target.value)}
          >
            <option value="">Barcha modellar</option>
            {selectedBrandModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            id="filter-model"
            value={filters.model}
            onChange={(e) => updateFilter('model', e.target.value)}
            placeholder="Model nomi..."
          />
        )}
      </div>

      <div>
        <label htmlFor="filter-city" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Shahar / Viloyat
        </label>
        <Select
          id="filter-city"
          value={filters.city}
          onChange={(e) => updateFilter('city', e.target.value)}
        >
          <option value="">Butun O&apos;zbekiston</option>
          {UZBEKISTAN_REGIONS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </Select>
      </div>

      {/* Price & Currency */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Narx oralig&apos;i
          </label>
          <select
            aria-label="Valyuta"
            value={filters.currency}
            onChange={(e) => updateFilter('currency', e.target.value as CarFilterState['currency'])}
            className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-transparent cursor-pointer focus:outline-none"
          >
            <option value="ALL">UZS / USD</option>
            <option value="UZS">Faqat so&apos;m</option>
            <option value="USD">Faqat USD ($)</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            aria-label="Minimal narx"
            placeholder="Dan"
            value={filters.priceMin}
            onChange={(e) => updateFilter('priceMin', e.target.value)}
          />
          <Input
            type="number"
            min={0}
            aria-label="Maksimal narx"
            placeholder="Gacha"
            value={filters.priceMax}
            onChange={(e) => updateFilter('priceMax', e.target.value)}
          />
        </div>
      </div>

      {/* Year Range */}
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Ishlab chiqarilgan yili
        </span>
        <div className="grid grid-cols-2 gap-2">
          <Select
            aria-label="Yil dan"
            value={filters.yearMin}
            onChange={(e) => updateFilter('yearMin', e.target.value)}
          >
            <option value="">Dan</option>
            {CAR_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Yil gacha"
            value={filters.yearMax}
            onChange={(e) => updateFilter('yearMax', e.target.value)}
          >
            <option value="">Gacha</option>
            {CAR_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <label htmlFor="filter-mileage" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
          Maksimal yurgan masofa (km)
        </label>
        <Input
          id="filter-mileage"
          type="number"
          min={0}
          step={5000}
          placeholder="Masalan: 60000"
          value={filters.mileageMax}
          onChange={(e) => updateFilter('mileageMax', e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filter-fuel" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Yoqilg&apos;i
          </label>
          <Select
            id="filter-fuel"
            value={filters.fuel}
            onChange={(e) => updateFilter('fuel', e.target.value)}
          >
            <option value="">Barchasi</option>
            {FUEL_TYPES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="filter-trans" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Uzatma qutisi
          </label>
          <Select
            id="filter-trans"
            value={filters.transmission}
            onChange={(e) => updateFilter('transmission', e.target.value)}
          >
            <option value="">Barchasi</option>
            {TRANSMISSION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filter-body" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Kuzov turi
          </label>
          <Select
            id="filter-body"
            value={filters.bodyType}
            onChange={(e) => updateFilter('bodyType', e.target.value)}
          >
            <option value="">Barchasi</option>
            {BODY_TYPES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="filter-engine" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Dvigatel hajmi
          </label>
          <Select
            id="filter-engine"
            value={filters.engineVolume}
            onChange={(e) => updateFilter('engineVolume', e.target.value)}
          >
            {ENGINE_CAPACITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filter-drive" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Uzatma
          </label>
          <Select
            id="filter-drive"
            value={filters.driveType}
            onChange={(e) => updateFilter('driveType', e.target.value)}
          >
            <option value="">Barchasi</option>
            {DRIVE_TYPES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="filter-color" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Rangi
          </label>
          <Select
            id="filter-color"
            value={filters.color}
            onChange={(e) => updateFilter('color', e.target.value)}
          >
            <option value="">Barchasi</option>
            {CAR_COLORS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Special Collection Checkboxes */}
      <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="font-medium text-slate-700 dark:text-slate-300">Faqat tekshirilganlar</span>
          <input
            type="checkbox"
            checked={filters.isVerified}
            onChange={(e) => updateFilter('isVerified', e.target.checked)}
            className="h-4 w-4 accent-amber-500 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="font-medium text-slate-700 dark:text-slate-300">Tavsiya etilganlar</span>
          <input
            type="checkbox"
            checked={filters.isFeatured}
            onChange={(e) => updateFilter('isFeatured', e.target.checked)}
            className="h-4 w-4 accent-amber-500 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="font-medium text-slate-700 dark:text-slate-300">Lyuks to&apos;plam</span>
          <input
            type="checkbox"
            checked={filters.luxuryOnly}
            onChange={(e) => updateFilter('luxuryOnly', e.target.checked)}
            className="h-4 w-4 accent-amber-500 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="font-medium text-slate-700 dark:text-slate-300">Elektr va Gibrid</span>
          <input
            type="checkbox"
            checked={filters.ecoOnly}
            onChange={(e) => updateFilter('ecoOnly', e.target.checked)}
            className="h-4 w-4 accent-amber-500 cursor-pointer"
          />
        </label>
      </div>

      {activeFilterCount > 0 && (
        <Button type="button" variant="outline" onClick={resetFilters} className="w-full">
          <RotateCcw className="h-4 w-4" />
          Filtrlarni tozalash ({activeFilterCount})
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title="Avtomobillar katalogi — Avtora"
        description="O'zbekistondagi barcha yangi va probegli avtomobillar e'lonlari. Narx, yil, hudud va texnik ko'rsatkichlar bo'yicha saralang."
      />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Avtomobillar katalogi
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {loadingCars ? "E'lonlar yuklanmoqda..." : `${filteredCars.length} ta e'lon topildi`}
          </p>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filtrlar {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </Button>

          <Select
            aria-label="Saralash"
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value as SortOption)}
            className="w-52 h-11"
          >
            <option value="newest">Eng yangilari</option>
            <option value="cheapest">Avval arzonlari</option>
            <option value="expensive">Avval qimmatlari</option>
            <option value="most_viewed">Eng ko&apos;p ko&apos;rilganlari</option>
            <option value="lowest_mileage">Eng kam yurganlari</option>
          </Select>

          <div className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Katak ko'rinishi"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                layout === 'grid'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="Ro'yxat ko'rinishi"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                layout === 'list'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Desktop Sticky Filter Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 sticky top-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Filtrlar
            </h2>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Tozalash
              </button>
            )}
          </div>
          {renderFilterForm()}
        </aside>

        {/* Results Column */}
        <div className="flex-1 w-full">
          {carsError ? (
            <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-8 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-red-500 mb-3" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Yuklashda xatolik
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{carsError}</p>
              <Button onClick={() => void reloadCars()} className="mt-4">
                Qayta yuklash
              </Button>
            </div>
          ) : loadingCars ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-6 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                So&apos;rovingiz bo&apos;yicha mashina topilmadi
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Narx oralig&apos;ini kengaytiring yoki ayrim filtrlarni olib tashlab qayta qidirib ko&apos;ring.
              </p>
              <Button onClick={resetFilters} variant="amber" className="mt-5">
                <RotateCcw className="h-4 w-4" />
                Filtrlarni tozalash
              </Button>
            </div>
          ) : (
            <>
              <div
                className={
                  layout === 'grid'
                    ? 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-4'
                }
              >
                {paginated.items.map((car) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    layout={layout}
                    showViews={filters.sort === 'most_viewed'}
                  />
                ))}
              </div>

              {/* Pagination */}
              {paginated.totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={paginated.currentPage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Oldingi
                  </Button>
                  {paginationRange.map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="px-2 text-sm text-slate-400">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setPage(item);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`h-9 min-w-[36px] rounded-xl px-3 text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                          item === paginated.currentPage
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={paginated.currentPage >= paginated.totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(paginated.totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Keyingi
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 w-full max-w-sm bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Filtrlar
              </h2>
              <button
                type="button"
                aria-label="Filtrlarni yopish"
                onClick={() => setMobileFilterOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderFilterForm()}</div>
            <div className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-3">
              <Button variant="outline" onClick={resetFilters} className="flex-1">
                Tozalash
              </Button>
              <Button variant="amber" onClick={() => setMobileFilterOpen(false)} className="flex-1">
                Natijalar ({filteredCars.length})
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
