import React, { useMemo } from 'react';
import { BODY_TYPES, CAR_YEARS, CURRENT_YEAR, POPULAR_BRANDS } from '../../data/constants';
import { TRIM_PRESETS } from '../../data/sellOptions';
import type { BodyType, SellDraft } from '../../types/car';
import { Input, Select } from '../ui/input';

interface Step1IdentityProps {
  draft: SellDraft;
  errors: Record<string, string>;
  onUpdateField: <K extends keyof SellDraft>(key: K, value: SellDraft[K]) => void;
}

const FEATURED_BRAND_NAMES = [
  'Chevrolet',
  'BYD',
  'Kia',
  'Hyundai',
  'Toyota',
  'Daewoo',
  'Lada',
  'Chery',
  'Mercedes-Benz',
  'BMW',
];

export function Step1Identity({ draft, errors, onUpdateField }: Step1IdentityProps) {
  const modelSuggestions = useMemo(() => {
    return POPULAR_BRANDS.find((b) => b.name === draft.brand)?.popularModels || [];
  }, [draft.brand]);

  const isBrandNew = draft.mileage === 0 && draft.year >= CURRENT_YEAR - 1;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          1. Avtomobil haqida asosiy ma&apos;lumot
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Brend, model, pozitsiya va kuzov turini aniqlang — xaridorlar birinchi bo&apos;lib shularni qidiradi.
        </p>
      </div>

      {/* New vs Used Quick Condition */}
      <div>
        <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          Avtomobil holati
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            aria-pressed={!isBrandNew}
            onClick={() => {
              if (draft.mileage === 0) onUpdateField('mileage', 25000);
            }}
            className={`h-11 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer ${
              !isBrandNew
                ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Haydalgan (probegli)
          </button>
          <button
            type="button"
            aria-pressed={isBrandNew}
            onClick={() => {
              onUpdateField('mileage', 0);
              onUpdateField('year', CURRENT_YEAR);
              onUpdateField('owners_count', 1);
              onUpdateField('paint_condition', "Toza (bo'yalmagan)");
              onUpdateField('paint_details', {});
            }}
            className={`h-11 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer ${
              isBrandNew
                ? 'border-amber-500 bg-amber-500 text-slate-950 font-bold'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Yangi (salondan, 0 km)
          </button>
        </div>
      </div>

      {/* Quick Brand Selector */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="sell-brand" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Brend *
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400">Tezkor tanlov yoki ro&apos;yxat</span>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {FEATURED_BRAND_NAMES.map((brandName) => (
            <button
              key={brandName}
              type="button"
              aria-pressed={draft.brand === brandName}
              onClick={() => {
                onUpdateField('brand', brandName);
                if (draft.brand !== brandName) onUpdateField('model', '');
              }}
              className={`h-9 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                draft.brand === brandName
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {brandName}
            </button>
          ))}
        </div>
        <Select
          id="sell-brand"
          value={draft.brand}
          onChange={(e) => {
            onUpdateField('brand', e.target.value);
            onUpdateField('model', '');
          }}
        >
          <option value="">Brendni tanlang</option>
          {POPULAR_BRANDS.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
            </option>
          ))}
          <option value="Boshqa">Boshqa brend</option>
        </Select>
        {errors.brand && <p className="mt-1 text-xs text-red-600">{errors.brand}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sell-model" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Model *
          </label>
          <Input
            id="sell-model"
            list="sell-model-suggestions"
            value={draft.model}
            onChange={(e) => onUpdateField('model', e.target.value)}
            placeholder="Masalan: Cobalt"
          />
          <datalist id="sell-model-suggestions">
            {modelSuggestions.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          {modelSuggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {modelSuggestions.slice(0, 6).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateField('model', m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    draft.model === m
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
          {errors.model && <p className="mt-1 text-xs text-red-600">{errors.model}</p>}
        </div>

        <div>
          <label htmlFor="sell-trim" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Pozitsiya / Komplektatsiya
          </label>
          <Input
            id="sell-trim"
            value={draft.trim}
            onChange={(e) => onUpdateField('trim', e.target.value)}
            placeholder="Masalan: LTZ / 4-pozitsiya / Flagship"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {TRIM_PRESETS.slice(0, 6).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onUpdateField('trim', preset)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  draft.trim === preset
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          {errors.trim && <p className="mt-1 text-xs text-red-600">{errors.trim}</p>}
        </div>

        <div>
          <label htmlFor="sell-year" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Ishlab chiqarilgan yili *
          </label>
          <Select
            id="sell-year"
            value={draft.year}
            onChange={(e) => onUpdateField('year', Number(e.target.value))}
          >
            {CAR_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
          {errors.year && <p className="mt-1 text-xs text-red-600">{errors.year}</p>}
        </div>

        <div>
          <label htmlFor="sell-vin" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            VIN / Kuzov raqami (ixtiyoriy)
          </label>
          <Input
            id="sell-vin"
            value={draft.vin}
            onChange={(e) => onUpdateField('vin', e.target.value.toUpperCase())}
            placeholder="Masalan: XWBJA69VEP0123456"
            maxLength={20}
            className="font-mono uppercase"
          />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            VIN kiritish xaridorlar ishonchini oshiradi (e&apos;londa oxirgi belgilari ko&apos;rsatiladi).
          </p>
          {errors.vin && <p className="mt-1 text-xs text-red-600">{errors.vin}</p>}
        </div>
      </div>

      {/* Body Type Visual Selection */}
      <div>
        <label htmlFor="sell-body" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Kuzov turi *
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {BODY_TYPES.map((bt) => (
            <button
              key={bt}
              type="button"
              aria-pressed={draft.body_type === bt}
              onClick={() => onUpdateField('body_type', bt as BodyType)}
              className={`h-11 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                draft.body_type === bt
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {bt}
            </button>
          ))}
        </div>
        <select
          id="sell-body"
          value={draft.body_type}
          onChange={(e) => onUpdateField('body_type', e.target.value as BodyType)}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        >
          {BODY_TYPES.map((bt) => (
            <option key={bt} value={bt}>
              {bt}
            </option>
          ))}
        </select>
        {errors.body_type && <p className="mt-1 text-xs text-red-600">{errors.body_type}</p>}
      </div>
    </div>
  );
}
