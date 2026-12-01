import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BatteryCharging,
  Car,
  CarFront,
  Compass,
  Crown,
  Gauge,
  Leaf,
  Mountain,
  Package,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import { CAR_CATEGORIES, HOMEPAGE_POPULAR_BRANDS } from '../../data/constants';
import type { CarListing } from '../../types/car';
import { isLuxuryListing, matchesBodyTypeFilter } from '../../utils/carFilters';

const CATEGORY_ICONS: Record<string, typeof Car> = {
  sedan: Car,
  suv: Mountain,
  crossover: Compass,
  hatchback: CarFront,
  coupe: Gauge,
  convertible: Sparkles,
  pickup: Truck,
  minivan: Users,
  wagon: Package,
  electric: BatteryCharging,
  hybrid: Leaf,
  luxury: Crown,
};

interface HomeCategoriesAndBrandsProps {
  activeCars: CarListing[];
}

export function HomeCategoriesSection({ activeCars }: HomeCategoriesAndBrandsProps) {
  const getCategoryCount = (catId: string): number => {
    const def = CAR_CATEGORIES.find((c) => c.id === catId);
    if (!def) return 0;
    return activeCars.filter((car) => {
      if (def.filterPatch.bodyType) return matchesBodyTypeFilter(car, def.filterPatch.bodyType);
      if (def.filterPatch.fuel) return car.fuel === def.filterPatch.fuel;
      if (def.filterPatch.luxuryOnly) return isLuxuryListing(car);
      return true;
    }).length;
  };

  return (
    <section id="section-categories" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
            Kuzov va toifa bo&apos;yicha
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Avtomobil toifalari
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ehtiyojingizga mos kuzov turi yoki dvigatel toifasini tanlang
          </p>
        </div>
        <Link
          to="/mashinalar"
          className="inline-flex items-center gap-1 text-sm font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
        >
          To&apos;liq katalog
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {CAR_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.id] || Car;
          const count = getCategoryCount(category.id);

          return (
            <Link
              key={category.id}
              to={`/mashinalar?${category.queryParams}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={category.image}
                  alt={category.label}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/10 to-transparent" />
                <div className="absolute left-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-amber-400 shadow-xs">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors leading-snug">
                    {category.label}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {category.description}
                  </p>
                </div>
                <p className="mt-2 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                  {count} ta e&apos;lon
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function HomeBrandsSection({ activeCars }: HomeCategoriesAndBrandsProps) {
  const brandCounts = activeCars.reduce<Record<string, number>>((acc, car) => {
    acc[car.brand] = (acc[car.brand] || 0) + 1;
    return acc;
  }, {});

  return (
    <section
      id="section-brands"
      className="border-y border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/40 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
              Yetakchi ishlab chiqaruvchilar
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Ommabop brendlar
            </h2>
          </div>
          <Link
            to="/mashinalar"
            className="text-sm font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
          >
            Barchasini ko&apos;rish
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {HOMEPAGE_POPULAR_BRANDS.map((brand) => (
            <Link
              key={brand.name}
              to={`/mashinalar?brand=${encodeURIComponent(brand.name)}`}
              className="group flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-xs"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-800 text-xs font-display font-extrabold tracking-tight text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                {brand.shortMark}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {brand.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {brandCounts[brand.name] || 0} ta e&apos;lon
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
