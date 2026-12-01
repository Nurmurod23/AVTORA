import { useMemo, useState } from 'react';
import { MapPin, Wallet, Zap } from 'lucide-react';
import { NEARBY_REGIONS_QUICK } from '../../data/constants';
import { useApp } from '../../context/AppContext';
import type { CarListing } from '../../types/car';
import { isEcoListing } from '../../utils/carFilters';
import { toUzsEquivalent } from '../../utils/formatters';
import { Select } from '../ui/input';
import { CarShowcaseSection } from './CarShowcaseSection';

const BUDGET_TIERS = [
  { id: '150', label: "150 mln gacha", maxUzs: 150_000_000 },
  { id: '250', label: "250 mln gacha", maxUzs: 250_000_000 },
  { id: '380', label: "380 mln gacha", maxUzs: 380_000_000 },
] as const;

const REGION_STORAGE_KEY = 'avtora_selected_region_v1';

interface SectionCarsProps {
  activeCars: CarListing[];
  loading: boolean;
}

export function BudgetFriendlySection({ activeCars, loading }: SectionCarsProps) {
  const [selectedTier, setSelectedTier] = useState<(typeof BUDGET_TIERS)[number]['id']>('250');

  const tier = BUDGET_TIERS.find((t) => t.id === selectedTier) || BUDGET_TIERS[1];

  const budgetCars = useMemo(() => {
    return activeCars
      .filter((car) => toUzsEquivalent(car.price, car.currency) <= tier.maxUzs)
      .sort((a, b) => toUzsEquivalent(a.price, a.currency) - toUzsEquivalent(b.price, b.currency))
      .slice(0, 3);
  }, [activeCars, tier.maxUzs]);

  const actions = (
    <div className="flex flex-wrap sm:inline-flex items-center gap-1 max-w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
      {BUDGET_TIERS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setSelectedTier(item.id)}
          className={`h-8 rounded-lg px-2.5 sm:px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            selectedTier === item.id
              ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Wallet className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          {item.label}
        </button>
      ))}
    </div>
  );

  return (
    <CarShowcaseSection
      id="section-budget"
      eyebrow="Qulay byudjet"
      title="Hamyonbop avtomobillar"
      subtitle={`${tier.label} bo'lgan ishonchli va tejamkor takliflar`}
      cars={budgetCars}
      loading={loading}
      surface="subtle"
      viewAllTo={`/mashinalar?priceMax=${tier.maxUzs}&sort=cheapest`}
      viewAllLabel={`${tier.label} barchasi`}
      headerActions={actions}
    />
  );
}

export function ElectricHybridSection({ activeCars, loading }: SectionCarsProps) {
  const [ecoMode, setEcoMode] = useState<'all' | 'Elektr' | 'Gibrid'>('all');

  const ecoCars = useMemo(() => {
    return activeCars
      .filter((car) => {
        if (ecoMode === 'all') return isEcoListing(car);
        return car.fuel === ecoMode;
      })
      .sort((a, b) => b.views_count - a.views_count)
      .slice(0, 3);
  }, [activeCars, ecoMode]);

  const viewAllTo =
    ecoMode === 'all'
      ? '/mashinalar?eco=1'
      : `/mashinalar?fuel=${encodeURIComponent(ecoMode)}`;

  const actions = (
    <div className="flex flex-wrap sm:inline-flex items-center gap-1 max-w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
      {[
        { id: 'all' as const, label: 'Barcha Eco' },
        { id: 'Elektr' as const, label: 'Elektr (EV)' },
        { id: 'Gibrid' as const, label: 'Gibrid' },
      ].map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setEcoMode(tab.id)}
          className={`h-8 rounded-lg px-2.5 sm:px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            ecoMode === tab.id
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Zap className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          {tab.label}
        </button>
      ))}
    </div>
  );

  return (
    <CarShowcaseSection
      id="section-eco"
      eyebrow="Kelajak harakati"
      title="Elektromobil va gibridlar"
      subtitle="BYD, Tesla, Hyundai va Toyota kabi tejamkor ekologik modellar"
      cars={ecoCars}
      loading={loading}
      viewAllTo={viewAllTo}
      viewAllLabel="Eco katalog"
      headerActions={actions}
    />
  );
}

export function NearbyCarsSection({ activeCars, loading }: SectionCarsProps) {
  const { user } = useApp();

  const [selectedRegion, setSelectedRegion] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(REGION_STORAGE_KEY);
      if (saved && (NEARBY_REGIONS_QUICK as readonly string[]).includes(saved)) {
        return saved;
      }
    }
    if (user?.city && (NEARBY_REGIONS_QUICK as readonly string[]).includes(user.city)) {
      return user.city;
    }
    return 'Toshkent';
  });

  const handleRegionChange = (region: string) => {
    setSelectedRegion(region);
    if (typeof window !== 'undefined') {
      localStorage.setItem(REGION_STORAGE_KEY, region);
    }
  };

  const nearbyCars = useMemo(() => {
    return activeCars
      .filter((car) => car.city === selectedRegion)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 3);
  }, [activeCars, selectedRegion]);

  const actions = (
    <div className="flex items-center gap-2">
      <MapPin className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
      <Select
        aria-label="Hududni tanlang"
        value={selectedRegion}
        onChange={(e) => handleRegionChange(e.target.value)}
        className="h-9 w-40 text-xs font-semibold"
      >
        {NEARBY_REGIONS_QUICK.map((region) => (
          <option key={region} value={region}>
            {region}
          </option>
        ))}
      </Select>
    </div>
  );

  return (
    <CarShowcaseSection
      id="section-nearby"
      eyebrow="Yaqin atrofdagi takliflar"
      title={`Sizning hududingizda: ${selectedRegion}`}
      subtitle={`${selectedRegion} hududida sotuvda turgan eng sara avtomobillar`}
      cars={nearbyCars}
      loading={loading}
      surface="subtle"
      viewAllTo={`/mashinalar?city=${encodeURIComponent(selectedRegion)}`}
      viewAllLabel={`${selectedRegion} e'lonlari`}
      headerActions={actions}
      emptyMessage={`${selectedRegion} hududida hozircha faol e'lonlar mavjud emas. Boshqa shaharni tanlab ko'ring.`}
    />
  );
}
