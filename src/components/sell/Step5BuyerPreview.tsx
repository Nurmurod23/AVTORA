import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, Edit3 } from 'lucide-react';
import type { SellDraft, UserProfile } from '../../types/car';
import { formatMileage, formatPrice, formatSecondaryPrice } from '../../utils/formatters';
import { evaluateListingCompleteness, formatPaintSummary } from '../../utils/sellHelpers';
import { CarImage } from '../CarImage';
import { Button } from '../ui/button';

interface Step5BuyerPreviewProps {
  draft: SellDraft;
  user: UserProfile | null;
  submitError: string | null;
  onJumpToStep: (step: number) => void;
}

export function Step5BuyerPreview({
  draft,
  user,
  submitError,
  onJumpToStep,
}: Step5BuyerPreviewProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const orderedImages = draft.images.length > 0 ? draft.images : [];
  const safeIndex = Math.min(activePhotoIndex, Math.max(0, orderedImages.length - 1));
  const activePhoto = orderedImages[safeIndex];

  const paintSummary = formatPaintSummary(draft.paint_condition, draft.paint_details);
  const completeness = evaluateListingCompleteness(draft);
  const title = `${draft.year} ${draft.brand} ${draft.model}${draft.trim ? ` ${draft.trim}` : ''}`;

  const specRows = [
    { label: 'Yili', value: String(draft.year) },
    { label: 'Yurgan masofasi', value: formatMileage(Number(draft.mileage)) },
    { label: "Yoqilg'i", value: draft.fuel },
    { label: 'Gaz uskunasi', value: draft.gas_equipment },
    { label: 'Uzatmalar qutisi', value: draft.transmission },
    {
      label: 'Dvigatel',
      value: draft.engine_power
        ? `${draft.engine_volume} (${draft.engine_power} o.k.)`
        : draft.engine_volume,
    },
    { label: 'Kuzov turi', value: draft.body_type },
    { label: 'Uzatma', value: draft.drive_type },
    { label: 'Rangi', value: draft.color },
    { label: "Bo'yoq holati", value: paintSummary.summaryText },
    { label: 'Egalari soni', value: `${draft.owners_count} ta` },
    ...(draft.vin ? [{ label: 'VIN / Kuzov', value: draft.vin }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            5. Xaridor ko&apos;radigan yakuniy ko&apos;rinish
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Hammasi to&apos;g&apos;ri ekanligini tekshiring. E&apos;loningiz admin tasdiqlaganidan so&apos;ng saytda ko&apos;rinadi.
          </p>
        </div>
        <span className="text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
          Ma&apos;lumotlar to&apos;liqligi: {completeness.completedCount}/{completeness.totalCount}
        </span>
      </div>

      {/* Interactive Buyer Preview */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-4 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-6 min-w-0 space-y-2.5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
              <CarImage src={activePhoto?.url} alt={title} />
              {orderedImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Oldingi surat"
                    onClick={() =>
                      setActivePhotoIndex((i) => (i - 1 + orderedImages.length) % orderedImages.length)
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-sm cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Keyingi surat"
                    onClick={() => setActivePhotoIndex((i) => (i + 1) % orderedImages.length)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-sm cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
              {activePhoto?.angle_label && (
                <span className="absolute left-2.5 bottom-2.5 rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-medium text-white">
                  {activePhoto.angle_label}
                </span>
              )}
            </div>
            {orderedImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {orderedImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    aria-label={`${idx + 1}-suratni ko'rish`}
                    className={`aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                      idx === safeIndex ? 'border-amber-500' : 'border-transparent opacity-70'
                    }`}
                  >
                    <CarImage src={img.url} alt={`${title} ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-6 min-w-0 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white break-words">
                {title}
              </h3>
              <button
                type="button"
                onClick={() => onJumpToStep(1)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline shrink-0 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Tahrirlash
              </button>
            </div>

            <div>
              <p className="font-display text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                {formatPrice(Number(draft.price || 0), draft.currency)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatSecondaryPrice(Number(draft.price || 0), draft.currency)}
              </p>
            </div>

            {(draft.negotiable || draft.exchange_possible || draft.credit_available) && (
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                {draft.negotiable && (
                  <span className="text-amber-700 dark:text-amber-400">✓ Kelishiladi</span>
                )}
                {draft.exchange_possible && (
                  <span className="text-slate-700 dark:text-slate-300">✓ Almashtirish mumkin</span>
                )}
                {draft.credit_available && (
                  <span className="text-emerald-700 dark:text-emerald-400">✓ Kredit / Lizing</span>
                )}
              </div>
            )}

            {draft.deal_notes && (
              <p className="text-xs text-slate-600 dark:text-slate-400">{draft.deal_notes}</p>
            )}

            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                {user?.full_name || 'Sotuvchi'} · {draft.seller_type}
              </p>
              <p className="break-words">
                {draft.city} · {draft.phone}
                {draft.telegram ? ` · @${draft.telegram.replace(/^@/, '')}` : ''}
              </p>
              {draft.viewing_hours && (
                <p className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  {draft.viewing_hours}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Description & Specs Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 border-t border-slate-200 dark:border-slate-700 pt-5">
          <div className="md:col-span-6 min-w-0 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Sotuvchi izohi</h4>
              <button
                type="button"
                onClick={() => onJumpToStep(4)}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                O&apos;zgartirish
              </button>
            </div>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {draft.description}
            </p>

            {draft.features.length > 0 && (
              <div className="pt-2">
                <p className="mb-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  Jihozlar ({draft.features.length})
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {draft.features.join(' · ')}
                </p>
              </div>
            )}

            {draft.maintenance_notes.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  Texnik tayyorlik
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {draft.maintenance_notes.join(' · ')}
                </p>
              </div>
            )}
          </div>

          <div className="md:col-span-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Texnik ko&apos;rsatkichlar</h4>
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                O&apos;zgartirish
              </button>
            </div>
            <dl className="divide-y divide-slate-200/80 dark:divide-slate-700/80 text-xs">
              {specRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-slate-500 dark:text-slate-400">{row.label}</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white text-right tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Completeness Checklist */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
        <p className="text-xs font-bold text-slate-900 dark:text-white">
          E&apos;lon sifatini tekshirish
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {completeness.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpToStep(item.step)}
              className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    item.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
                {item.label}
              </span>
              {!item.done && (
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                  Qo&apos;shish
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {submitError && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 text-sm font-medium text-red-700 dark:text-red-300">
          {submitError}
        </div>
      )}

      {!user && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-slate-800 dark:text-amber-200">
            E&apos;lonni yuborish uchun hisobingizga kiring. Qoralamangiz saqlanib qoladi.
          </p>
          <Button asChild variant="amber" size="sm">
            <Link to="/kirish?next=/sotish">Kirish / Ro&apos;yxatdan o&apos;tish</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
