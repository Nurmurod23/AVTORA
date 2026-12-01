import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { SellDraft } from '../../types/car';
import { formatMileage, formatPrice, formatSecondaryPrice } from '../../utils/formatters';
import { evaluateListingCompleteness, formatShortCarSummary } from '../../utils/sellHelpers';
import { CarImage } from '../CarImage';

interface SellLiveSidebarProps {
  draft: SellDraft;
  onJumpToStep: (step: number) => void;
}

export function SellLiveSidebar({ draft, onJumpToStep }: SellLiveSidebarProps) {
  const coverUrl = draft.images.find((i) => i.is_cover)?.url || draft.images[0]?.url;
  const completeness = evaluateListingCompleteness(draft);
  const priceNum = Number(draft.price || 0);
  const title = [draft.year, draft.brand, draft.model || 'Model', draft.trim]
    .filter(Boolean)
    .join(' ');

  return (
    <aside className="space-y-5 lg:sticky lg:top-20">
      {/* Live Listing Card Preview (Steps 1-4; Step 5 shows full buyer preview) */}
      {draft.step < 5 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Jonli e&apos;lon ko&apos;rinishi
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {draft.images.length}/15 surat
            </span>
          </div>

          <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800">
            <CarImage src={coverUrl} alt={title} />
          </div>

          <div className="p-4 space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              {title}
            </h3>
            <p className="font-display text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
              {priceNum > 0 ? formatPrice(priceNum, draft.currency) : 'Narx belgilanmagan'}
            </p>
            {priceNum > 0 && (
              <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {formatSecondaryPrice(priceNum, draft.currency)}
              </p>
            )}
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
              {formatShortCarSummary(draft)}
            </p>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{draft.city || 'Shahar'}</span>
              <span>{formatMileage(Number(draft.mileage || 0))}</span>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Completeness Tracker */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            To&apos;liqlik nazorati
          </p>
          <span className="text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {completeness.completedCount}/{completeness.totalCount}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{
              width: `${Math.round((completeness.completedCount / completeness.totalCount) * 100)}%`,
            }}
          />
        </div>

        <ul className="space-y-1">
          {completeness.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onJumpToStep(item.step)}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      item.done
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 shrink-0">
                  {item.step}-qadam
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
