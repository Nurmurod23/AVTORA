import React from 'react';
import { Check } from 'lucide-react';
import {
  CAR_COLORS,
  DRIVE_TYPES,
  FUEL_TYPES,
  PAINT_CONDITIONS,
  TRANSMISSION_TYPES,
} from '../../data/constants';
import {
  CAR_FEATURE_CATEGORIES,
  COLOR_SWATCHES,
  ENGINE_VOLUME_PRESETS,
  GAS_EQUIPMENT_OPTIONS,
  MAINTENANCE_TAGS,
} from '../../data/sellOptions';
import type {
  DriveType,
  FuelType,
  GasEquipmentType,
  PaintCondition,
  SellDraft,
  TransmissionType,
} from '../../types/car';
import { Input, Select } from '../ui/input';
import { BodyPaintInspector } from './BodyPaintInspector';

interface Step2SpecsAndFeaturesProps {
  draft: SellDraft;
  errors: Record<string, string>;
  onUpdateField: <K extends keyof SellDraft>(key: K, value: SellDraft[K]) => void;
}

const MILEAGE_QUICK_STEPS = [
  { label: '0 km (Yangi)', value: 0 },
  { label: '15 ming km', value: 15000 },
  { label: '45 ming km', value: 45000 },
  { label: '80 ming km', value: 80000 },
  { label: '120 ming km', value: 120000 },
];

export function Step2SpecsAndFeatures({
  draft,
  errors,
  onUpdateField,
}: Step2SpecsAndFeaturesProps) {
  const toggleFeature = (item: string) => {
    const exists = draft.features.includes(item);
    onUpdateField(
      'features',
      exists ? draft.features.filter((f) => f !== item) : [...draft.features, item]
    );
  };

  const toggleMaintenance = (item: string) => {
    const exists = draft.maintenance_notes.includes(item);
    onUpdateField(
      'maintenance_notes',
      exists
        ? draft.maintenance_notes.filter((m) => m !== item)
        : [...draft.maintenance_notes, item]
    );
  };

  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          2. Texnik holat, bo&apos;yoq va komplektatsiya
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Aniq texnik ko&apos;rsatkichlar va jihozlarni belgilang — bu savdo jarayonini tezlashtiradi.
        </p>
      </div>

      {/* Core Specs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sell-mileage" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Yurgan masofasi (km) *
          </label>
          <Input
            id="sell-mileage"
            type="number"
            min={0}
            value={draft.mileage}
            onChange={(e) => onUpdateField('mileage', Number(e.target.value))}
            className="tabular-nums"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MILEAGE_QUICK_STEPS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => onUpdateField('mileage', preset.value)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                  draft.mileage === preset.value
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {errors.mileage && <p className="mt-1 text-xs text-red-600">{errors.mileage}</p>}
        </div>

        <div>
          <label htmlFor="sell-owners" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Egalari soni (nechanchi qo&apos;l) *
          </label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {[1, 2, 3, 4].map((cnt) => (
              <button
                key={cnt}
                type="button"
                aria-pressed={draft.owners_count === cnt}
                onClick={() => onUpdateField('owners_count', cnt)}
                className={`h-11 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  draft.owners_count === cnt
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cnt === 4 ? '4+' : `${cnt}-qo'l`}
              </button>
            ))}
          </div>
          <Input
            id="sell-owners"
            type="number"
            min={1}
            max={20}
            value={draft.owners_count}
            onChange={(e) => onUpdateField('owners_count', Number(e.target.value))}
            className="sr-only"
          />
          {errors.owners_count && <p className="mt-1 text-xs text-red-600">{errors.owners_count}</p>}
        </div>

        <div>
          <label htmlFor="sell-fuel" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Yoqilg&apos;i turi *
          </label>
          <Select
            id="sell-fuel"
            value={draft.fuel}
            onChange={(e) => {
              const nextFuel = e.target.value as FuelType;
              onUpdateField('fuel', nextFuel);
              if (nextFuel === 'Elektr') {
                onUpdateField('engine_volume', 'Elektr');
                onUpdateField('gas_equipment', "Gaz o'rnatilmagan");
              } else if (nextFuel === 'Gaz/Metan' && draft.gas_equipment === "Gaz o'rnatilmagan") {
                onUpdateField('gas_equipment', 'Metan (4-avlod)');
              }
            }}
          >
            {FUEL_TYPES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </Select>
          {errors.fuel && <p className="mt-1 text-xs text-red-600">{errors.fuel}</p>}
        </div>

        <div>
          <label htmlFor="sell-gas" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Gaz uskunasi (Metan / Propan)
          </label>
          <Select
            id="sell-gas"
            value={draft.gas_equipment}
            onChange={(e) => onUpdateField('gas_equipment', e.target.value as GasEquipmentType)}
            disabled={draft.fuel === 'Elektr'}
          >
            {GAS_EQUIPMENT_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="sell-trans" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Uzatmalar qutisi *
          </label>
          <div className="grid grid-cols-2 gap-2">
            {TRANSMISSION_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={draft.transmission === t}
                onClick={() => onUpdateField('transmission', t as TransmissionType)}
                className={`h-11 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  draft.transmission === t
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <select
            id="sell-trans"
            value={draft.transmission}
            onChange={(e) => onUpdateField('transmission', e.target.value as TransmissionType)}
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
          >
            {TRANSMISSION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {errors.transmission && <p className="mt-1 text-xs text-red-600">{errors.transmission}</p>}
        </div>

        <div>
          <label htmlFor="sell-drive" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Uzatma (privod) *
          </label>
          <div className="grid grid-cols-3 gap-2">
            {DRIVE_TYPES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={draft.drive_type === d}
                onClick={() => onUpdateField('drive_type', d as DriveType)}
                className={`h-11 rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                  draft.drive_type === d
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <select
            id="sell-drive"
            value={draft.drive_type}
            onChange={(e) => onUpdateField('drive_type', e.target.value as DriveType)}
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
          >
            {DRIVE_TYPES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sell-engine" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Dvigatel hajmi *
          </label>
          <Input
            id="sell-engine"
            value={draft.engine_volume}
            onChange={(e) => onUpdateField('engine_volume', e.target.value)}
            placeholder="Masalan: 1.5 L yoki 2.0 L Turbo"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ENGINE_VOLUME_PRESETS.slice(0, 7).map((ev) => (
              <button
                key={ev}
                type="button"
                onClick={() => onUpdateField('engine_volume', ev)}
                className={`rounded-lg px-2 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                  draft.engine_volume === ev
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {ev}
              </button>
            ))}
          </div>
          {errors.engine_volume && <p className="mt-1 text-xs text-red-600">{errors.engine_volume}</p>}
        </div>

        <div>
          <label htmlFor="sell-power" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Dvigatel quvvati (ot kuchi, ixtiyoriy)
          </label>
          <Input
            id="sell-power"
            type="number"
            min={20}
            max={2000}
            value={draft.engine_power}
            onChange={(e) => onUpdateField('engine_power', e.target.value)}
            placeholder="Masalan: 106"
            className="tabular-nums"
          />
          {errors.engine_power && <p className="mt-1 text-xs text-red-600">{errors.engine_power}</p>}
        </div>
      </div>

      {/* Color Swatches */}
      <div>
        <label htmlFor="sell-color" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Kuzov rangi *
        </label>
        <div className="flex flex-wrap gap-2">
          {CAR_COLORS.map((c) => {
            const hex = COLOR_SWATCHES[c] || '#94A3B8';
            return (
              <button
                key={c}
                type="button"
                aria-pressed={draft.color === c}
                onClick={() => onUpdateField('color', c)}
                className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  draft.color === c
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                  style={{ backgroundColor: hex }}
                  aria-hidden="true"
                />
                {c}
              </button>
            );
          })}
        </div>
        <select
          id="sell-color"
          value={draft.color}
          onChange={(e) => onUpdateField('color', e.target.value)}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        >
          {CAR_COLORS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Paint General Condition + Interactive Inspector */}
      <div>
        <label htmlFor="sell-paint" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Umumiy bo&apos;yoq holati *
        </label>
        <Select
          id="sell-paint"
          value={draft.paint_condition}
          onChange={(e) => {
            const next = e.target.value as PaintCondition;
            onUpdateField('paint_condition', next);
            if (next === "Toza (bo'yalmagan)") {
              onUpdateField('paint_details', {});
            }
          }}
        >
          {PAINT_CONDITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </div>

      <BodyPaintInspector
        paintCondition={draft.paint_condition}
        paintDetails={draft.paint_details}
        onChangeCondition={(cond) => onUpdateField('paint_condition', cond)}
        onChangeDetails={(details) => onUpdateField('paint_details', details)}
      />

      {/* Features & Equipment Checklist */}
      <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Qo&apos;shimcha jihozlar va qulayliklar ({draft.features.length} ta tanlandi)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Mashinangizda mavjud qulayliklarni belgilang — ular e&apos;londa tartibli ro&apos;yxat sifatida ko&apos;rinadi.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {CAR_FEATURE_CATEGORIES.map((category) => (
            <div key={category.title}>
              <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {category.title}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {category.items.map((item) => {
                  const selected = draft.features.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFeature(item)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-amber-500 bg-amber-500/15 text-slate-900 dark:text-white font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? 'border-amber-500 bg-amber-500 text-slate-950'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        aria-hidden="true"
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate">{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Maintenance Readiness */}
      <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Texnik xizmat va tayyorlik holati
        </h3>
        <div className="flex flex-wrap gap-2">
          {MAINTENANCE_TAGS.map((tag) => {
            const active = draft.maintenance_notes.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => toggleMaintenance(tag)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" />}
                {tag}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
