import React, { useMemo } from 'react';
import { TrendingDown, TrendingUp, Wand2 } from 'lucide-react';
import { UZBEKISTAN_REGIONS } from '../../data/constants';
import {
  QUICK_DESCRIPTION_SNIPPETS,
  SELLER_TYPES,
  VIEWING_HOURS_OPTIONS,
} from '../../data/sellOptions';
import type { CarListing, Currency, SellDraft, SellerType } from '../../types/car';
import { formatPrice, formatSecondaryPrice } from '../../utils/formatters';
import { buildAutoDescription, computeMarketPriceGuide } from '../../utils/sellHelpers';
import { Button } from '../ui/button';
import { Input, Select, Textarea } from '../ui/input';
import { Switch } from '../ui/overlays';

interface Step4PricingAndContactProps {
  draft: SellDraft;
  cars: CarListing[];
  errors: Record<string, string>;
  onUpdateField: <K extends keyof SellDraft>(key: K, value: SellDraft[K]) => void;
}

export function Step4PricingAndContact({
  draft,
  cars,
  errors,
  onUpdateField,
}: Step4PricingAndContactProps) {
  const numericPrice = Number(draft.price || 0);

  const marketGuide = useMemo(
    () => computeMarketPriceGuide(cars, draft.brand, draft.model, numericPrice, draft.currency),
    [cars, draft.brand, draft.model, numericPrice, draft.currency]
  );

  const handleApplyAveragePrice = () => {
    if (!marketGuide) return;
    if (draft.currency === 'USD') {
      onUpdateField('price', String(marketGuide.avgUsd));
    } else {
      onUpdateField('price', String(Math.round(marketGuide.avgUzs / 1_000_000) * 1_000_000));
    }
  };

  const handleGenerateDescription = () => {
    const generated = buildAutoDescription(draft);
    onUpdateField('description', generated);
  };

  const appendSnippet = (snippet: string) => {
    const current = draft.description.trim();
    if (current.includes(snippet)) return;
    onUpdateField('description', current ? `${current} ${snippet}` : snippet);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          4. Narx, bozor tahlili, tavsif va aloqa
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          O&apos;xshash e&apos;lonlar asosida qulay narx belgilang va xaridorlar uchun aniq izoh yozing.
        </p>
      </div>

      {/* Price & Currency */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        <div className="sm:col-span-7">
          <label htmlFor="sell-price" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Narxi *
          </label>
          <Input
            id="sell-price"
            type="number"
            min={1}
            value={draft.price}
            onChange={(e) => onUpdateField('price', e.target.value)}
            placeholder={draft.currency === 'USD' ? 'Masalan: 15500' : 'Masalan: 185000000'}
            className="text-base font-bold tabular-nums"
          />
          {numericPrice > 0 && (
            <p className="mt-1.5 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {formatPrice(numericPrice, draft.currency)} ({formatSecondaryPrice(numericPrice, draft.currency)})
            </p>
          )}
          {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price}</p>}
        </div>

        <div className="sm:col-span-5">
          <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Valyuta
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(['UZS', 'USD'] as Currency[]).map((cur) => (
              <button
                key={cur}
                type="button"
                aria-pressed={draft.currency === cur}
                onClick={() => onUpdateField('currency', cur)}
                className={`h-11 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  draft.currency === cur
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cur === 'UZS' ? "So'm (UZS)" : 'Dollar (USD)'}
              </button>
            ))}
          </div>
          <select
            id="sell-currency"
            value={draft.currency}
            onChange={(e) => onUpdateField('currency', e.target.value as Currency)}
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
          >
            <option value="UZS">UZS</option>
            <option value="USD">USD</option>
          </select>
        </div>
      </div>

      {/* Live Catalog Market Price Guide */}
      {marketGuide && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Avtora bozor mo&apos;ljali ({marketGuide.scope === 'model' ? `${draft.brand} ${draft.model}` : draft.brand} ·{' '}
                <span className="tabular-nums">{marketGuide.sampleCount}</span> ta e&apos;lon asosida)
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Oraliq:{' '}
                {draft.currency === 'USD'
                  ? `${formatPrice(marketGuide.minUsd, 'USD')} – ${formatPrice(marketGuide.maxUsd, 'USD')}`
                  : `${formatPrice(marketGuide.minUzs, 'UZS')} – ${formatPrice(marketGuide.maxUzs, 'UZS')}`}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleApplyAveragePrice}>
              {`O'rtacha narxni qo'yish (${
                draft.currency === 'USD'
                  ? formatPrice(marketGuide.avgUsd, 'USD')
                  : formatPrice(Math.round(marketGuide.avgUzs / 1_000_000) * 1_000_000, 'UZS')
              })`}
            </Button>
          </div>

          {marketGuide.sellerPosition && (
            <div className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-700 pt-2.5 text-xs font-medium">
              {marketGuide.sellerPosition === 'below' && (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <TrendingDown className="h-3.5 w-3.5" />
                  Bozor o&apos;rtachasidan {Math.abs(marketGuide.diffPercent)}% arzonroq — tez sotilishi mumkin
                </span>
              )}
              {marketGuide.sellerPosition === 'fair' && (
                <span className="text-slate-700 dark:text-slate-300">
                  Bozor o&apos;rtacha narxi atrofida ({marketGuide.diffPercent >= 0 ? `+${marketGuide.diffPercent}%` : `${marketGuide.diffPercent}%`})
                </span>
              )}
              {marketGuide.sellerPosition === 'above' && (
                <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                  O&apos;rtachadan {marketGuide.diffPercent}% yuqori — yaxshi holat va kam probegni izohda ta&apos;kidlang
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Deal Conditions */}
      <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-800/40">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 cursor-pointer">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Kelishiladi</span>
            <Switch
              checked={draft.negotiable}
              onCheckedChange={(v) => onUpdateField('negotiable', v)}
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 cursor-pointer">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Almashtirish mumkin</span>
            <Switch
              checked={draft.exchange_possible}
              onCheckedChange={(v) => onUpdateField('exchange_possible', v)}
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 cursor-pointer">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Kredit / Lizing</span>
            <Switch
              checked={draft.credit_available}
              onCheckedChange={(v) => onUpdateField('credit_available', v)}
            />
          </label>
        </div>

        {(draft.exchange_possible || draft.credit_available) && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
            <label htmlFor="sell-deal-notes" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Almashtirish yoki kredit shartlari haqida qisqa izoh (ixtiyoriy)
            </label>
            <Input
              id="sell-deal-notes"
              value={draft.deal_notes}
              onChange={(e) => onUpdateField('deal_notes', e.target.value)}
              placeholder="Masalan: Boshlang'ich to'lov 30% yoki arzonroq mashinaga ustama bilan barter"
              maxLength={240}
            />
            {errors.deal_notes && <p className="mt-1 text-xs text-red-600">{errors.deal_notes}</p>}
          </div>
        )}
      </div>

      {/* Description + Smart Builder */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="sell-desc" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Batafsil tavsif *
          </label>
          <Button type="button" variant="outline" size="sm" onClick={handleGenerateDescription}>
            <Wand2 className="h-3.5 w-3.5 text-amber-600" />
            Tavsifni avtomatik tuzish
          </Button>
        </div>

        <Textarea
          id="sell-desc"
          rows={4}
          value={draft.description}
          onChange={(e) => onUpdateField('description', e.target.value)}
          placeholder="Avtomobil holati, qo'shimcha jihozlar, gaz/benzin, shinalar va texnik xizmat tarixi haqida yozing..."
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DESCRIPTION_SNIPPETS.map((snippet) => (
              <button
                key={snippet}
                type="button"
                onClick={() => appendSnippet(snippet)}
                className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                + {snippet}
              </button>
            ))}
          </div>
          <span className="text-xs tabular-nums text-slate-400 shrink-0">
            {draft.description.trim().length} / 2500
          </span>
        </div>
        {errors.description && <p className="text-xs text-red-600">{errors.description}</p>}
      </div>

      {/* Contact & Seller Preferences */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
        <div>
          <label htmlFor="sell-city" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Shahar / Viloyat *
          </label>
          <Select
            id="sell-city"
            value={draft.city}
            onChange={(e) => onUpdateField('city', e.target.value)}
          >
            {UZBEKISTAN_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
          {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
        </div>

        <div>
          <label htmlFor="sell-phone" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Telefon raqami *
          </label>
          <Input
            id="sell-phone"
            value={draft.phone}
            onChange={(e) => onUpdateField('phone', e.target.value)}
            placeholder="+998 90 123 45 67"
          />
          {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
        </div>

        <div>
          <label htmlFor="sell-telegram" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Telegram username
          </label>
          <Input
            id="sell-telegram"
            value={draft.telegram}
            onChange={(e) => onUpdateField('telegram', e.target.value)}
            placeholder="@foydalanuvchi"
          />
          {errors.telegram && <p className="mt-1 text-xs text-red-600">{errors.telegram}</p>}
        </div>

        <div>
          <label htmlFor="sell-seller-type" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Sotuvchi maqomi
          </label>
          <Select
            id="sell-seller-type"
            value={draft.seller_type}
            onChange={(e) => onUpdateField('seller_type', e.target.value as SellerType)}
          >
            {SELLER_TYPES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="sell-viewing-hours" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Qo&apos;ng&apos;iroq va ko&apos;rish uchun qulay vaqt
          </label>
          <Select
            id="sell-viewing-hours"
            value={draft.viewing_hours}
            onChange={(e) => onUpdateField('viewing_hours', e.target.value)}
          >
            {VIEWING_HOURS_OPTIONS.map((vh) => (
              <option key={vh} value={vh}>
                {vh}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}
