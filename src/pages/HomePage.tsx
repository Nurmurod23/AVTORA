import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { CarShowcaseSection } from '../components/home/CarShowcaseSection';
import {
  HomeBrandsSection,
  HomeCategoriesSection,
} from '../components/home/HomeCategoriesAndBrands';
import {
  BudgetFriendlySection,
  ElectricHybridSection,
  NearbyCarsSection,
} from '../components/home/HomeInteractiveSections';
import {
  HowItWorksSection,
  MarketplaceStatsSection,
  SellYourCarCtaSection,
  WhyChooseUsSection,
} from '../components/home/HomeTrustAndStats';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Input, Select } from '../components/ui/input';
import { useApp } from '../context/AppContext';
import { BODY_TYPES, POPULAR_BRANDS, UZBEKISTAN_REGIONS } from '../data/constants';
import { HERO_BANNER_IMAGE } from '../data/seedCars';
import { isLuxuryListing } from '../utils/carFilters';

const PRICE_PRESETS = [
  { label: 'Istalgan narx', value: '' },
  { label: "150 mln so'mgacha", value: '150000000' },
  { label: "250 mln so'mgacha", value: '250000000' },
  { label: "400 mln so'mgacha", value: '400000000' },
  { label: "700 mln so'mgacha", value: '700000000' },
  { label: "1 mlrd so'mgacha", value: '1000000000' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { cars, loadingCars, stats } = useApp();

  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [bodyType, setBodyType] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [city, setCity] = useState('');

  const availableModels = useMemo(() => {
    const found = POPULAR_BRANDS.find((b) => b.name === brand);
    return found ? found.popularModels : [];
  }, [brand]);

  const activeCars = useMemo(() => cars.filter((c) => c.status === 'active'), [cars]);

  const featuredCars = useMemo(
    () => activeCars.filter((c) => c.is_featured).slice(0, 3),
    [activeCars]
  );

  const recentCars = useMemo(
    () =>
      [...activeCars]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6),
    [activeCars]
  );

  const popularCars = useMemo(
    () => [...activeCars].sort((a, b) => b.views_count - a.views_count).slice(0, 3),
    [activeCars]
  );

  const luxuryCars = useMemo(
    () =>
      activeCars
        .filter((c) => isLuxuryListing(c))
        .sort((a, b) => b.views_count - a.views_count)
        .slice(0, 3),
    [activeCars]
  );

  const verifiedCars = useMemo(
    () =>
      activeCars
        .filter((c) => Boolean(c.is_verified))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 3),
    [activeCars]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (brand) params.set('brand', brand);
    if (model) params.set('model', model);
    if (bodyType) params.set('bodyType', bodyType);
    if (priceMax) params.set('priceMax', priceMax);
    if (city) params.set('city', city);
    navigate(`/mashinalar?${params.toString()}`);
  };

  return (
    <div>
      <SeoHead
        title="Avtora — Mashinangizni oson soting, ishonchli toping"
        description="O'zbekistonda yangi va probegli avtomobillarni tez, xavfsiz va ishonchli sotish hamda xarid qilish platformasi."
        ogImage={HERO_BANNER_IMAGE}
      />

      {/* 1. Hero Section */}
      <section id="section-hero" className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Toshkent ko'chalarida zamonaviy avtomobillar"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/65 to-slate-950/95" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <h1
              className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              Mashinangizni oson soting, ishonchli toping.
            </h1>
            <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              O&apos;zbekiston bo&apos;ylab tekshirilgan yangi, gibrid, elektr va lyuks avtomobillar.
              Vositasiz, to&apos;g&apos;ridan-to&apos;g&apos;ri egasi bilan bog&apos;laning.
            </p>
            <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3">
              <Button asChild variant="amber" size="lg">
                <Link to="/sotish">
                  E&apos;lon joylash
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 backdrop-blur-xs"
              >
                <Link to="/mashinalar">Barcha e&apos;lonlar ({activeCars.length})</Link>
              </Button>
            </div>
          </div>

          {/* Advanced Quick Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-6 sm:mt-8 rounded-2xl border border-white/15 bg-white/95 dark:bg-slate-900/95 p-4 sm:p-5 text-slate-900 dark:text-white shadow-xl backdrop-blur-md"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label htmlFor="hero-q" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Qidiruv
                </label>
                <Input
                  id="hero-q"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Model yoki kalit so'z..."
                />
              </div>

              <div>
                <label htmlFor="hero-brand" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Brend
                </label>
                <Select
                  id="hero-brand"
                  value={brand}
                  onChange={(e) => {
                    setBrand(e.target.value);
                    setModel('');
                  }}
                >
                  <option value="">Barcha brendlar</option>
                  {POPULAR_BRANDS.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="hero-model" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Model
                </label>
                <Select
                  id="hero-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  disabled={!brand}
                >
                  <option value="">{brand ? 'Barcha modellar' : 'Avval brend tanlang'}</option>
                  {availableModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="hero-body" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Kuzov turi
                </label>
                <Select
                  id="hero-body"
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                >
                  <option value="">Barcha kuzovlar</option>
                  {BODY_TYPES.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="hero-price" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Narx chegarasi
                </label>
                <Select
                  id="hero-price"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                >
                  {PRICE_PRESETS.map((p) => (
                    <option key={p.label} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 items-end">
                <div className="lg:hidden">
                  <label htmlFor="hero-city-mobile" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Hudud
                  </label>
                  <Select
                    id="hero-city-mobile"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    <option value="">Butun O&apos;zbekiston</option>
                    {UZBEKISTAN_REGIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" variant="default" className="w-full h-11">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Qidirish
                </Button>
              </div>
            </div>

            <div className="mt-3 hidden lg:flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span>Hudud:</span>
                <select
                  aria-label="Shahar yoki viloyat"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="">Butun O&apos;zbekiston</option>
                  {UZBEKISTAN_REGIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-4">
                <Link to="/mashinalar?fuel=Elektr" className="hover:text-amber-600 dark:hover:text-amber-400 font-medium">
                  Elektromobillar
                </Link>
                <Link to="/mashinalar?priceMax=200000000&sort=cheapest" className="hover:text-amber-600 dark:hover:text-amber-400 font-medium">
                  200 mln gacha
                </Link>
                <Link to="/mashinalar?luxury=1" className="hover:text-amber-600 dark:hover:text-amber-400 font-medium">
                  Lyuks to&apos;plam
                </Link>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Car Categories (12 categories) */}
      <HomeCategoriesSection activeCars={activeCars} />

      {/* 3. Popular Brands (12 brands) */}
      <HomeBrandsSection activeCars={activeCars} />

      {/* 4. Featured Cars */}
      <CarShowcaseSection
        id="section-featured"
        eyebrow="Maxsus tanlov"
        title="Tavsiya etilgan avtomobillar"
        subtitle="Saralangan va egasi tasdiqlangan eng yaxshi takliflar"
        cars={featuredCars}
        loading={loadingCars}
        viewAllTo="/mashinalar?featured=1"
        viewAllLabel="Tavsiya etilganlar"
      />

      {/* 5. Recently Added */}
      <CarShowcaseSection
        id="section-recent"
        eyebrow="Yangi kelganlar"
        title="Yangi e'lonlar"
        subtitle="Bugun va so'nggi kunlarda joylangan eng yangi avtomobillar"
        cars={recentCars}
        loading={loadingCars}
        surface="subtle"
        skeletonCount={6}
        viewAllTo="/mashinalar?sort=newest"
        viewAllLabel="Barcha yangilar"
      />

      {/* 6. Popular Cars */}
      <CarShowcaseSection
        id="section-popular"
        eyebrow="Eng ko'p qiziqish"
        title="Ommabop avtomobillar"
        subtitle="Xaridorlar tomonidan eng ko'p ko'rilayotgan mashinalar"
        cars={popularCars}
        loading={loadingCars}
        showViews
        viewAllTo="/mashinalar?sort=most_viewed"
        viewAllLabel="Ko'p ko'rilganlar"
      />

      {/* 7. Budget-Friendly Cars */}
      <BudgetFriendlySection activeCars={activeCars} loading={loadingCars} />

      {/* 8. Luxury Collection */}
      <CarShowcaseSection
        id="section-luxury"
        eyebrow="Premium segment"
        title="Lyuks to'plam"
        subtitle="Mercedes-Benz, BMW, Lexus, Audi va Tesla flagman modellari"
        cars={luxuryCars}
        loading={loadingCars}
        surface="luxury"
        viewAllTo="/mashinalar?luxury=1"
        viewAllLabel="Lyuks katalog"
      />

      {/* 9. Electric & Hybrid Cars */}
      <ElectricHybridSection activeCars={activeCars} loading={loadingCars} />

      {/* 10. Cars Near You */}
      <NearbyCarsSection activeCars={activeCars} loading={loadingCars} />

      {/* 11. Verified Listings */}
      <CarShowcaseSection
        id="section-verified"
        eyebrow="Ishonch kafolati"
        title="Tekshirilgan e'lonlar"
        subtitle="Moderatorlarimiz tomonidan ma'lumotlari tasdiqlangan ishonchli avtomobillar"
        cars={verifiedCars}
        loading={loadingCars}
        viewAllTo="/mashinalar?verified=1"
        viewAllLabel="Barcha tekshirilganlar"
      />

      {/* 12. Why Choose Us */}
      <WhyChooseUsSection />

      {/* 13. How It Works */}
      <HowItWorksSection />

      {/* 14. Sell Your Car CTA */}
      <SellYourCarCtaSection />

      {/* 15. Real Statistics Section */}
      <MarketplaceStatsSection stats={stats} />
    </div>
  );
}
