import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { CarListing } from '../../types/car';
import { cn } from '../../lib/utils';
import { CarCard } from '../CarCard';
import { Skeleton } from '../ui/card';

interface CarShowcaseSectionProps {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  cars: CarListing[];
  loading?: boolean;
  viewAllTo: string;
  viewAllLabel?: string;
  showViews?: boolean;
  surface?: 'default' | 'subtle' | 'luxury';
  skeletonCount?: number;
  headerActions?: React.ReactNode;
  emptyMessage?: string;
}

export function CarShowcaseSection({
  id,
  eyebrow,
  title,
  subtitle,
  cars,
  loading = false,
  viewAllTo,
  viewAllLabel = 'Barchasini ko‘rish',
  showViews = false,
  surface = 'default',
  skeletonCount = 3,
  headerActions,
  emptyMessage = "Ushbu bo'limda hozircha e'lonlar topilmadi.",
}: CarShowcaseSectionProps) {
  const isLuxury = surface === 'luxury';

  return (
    <section
      id={id}
      className={cn(
        'py-10 sm:py-12',
        surface === 'subtle' && 'border-y border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/40',
        isLuxury && 'bg-slate-950 text-white border-y border-slate-800'
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            {eyebrow && (
              <p
                className={cn(
                  'text-xs font-semibold uppercase tracking-wider mb-1.5',
                  isLuxury ? 'text-amber-400' : 'text-amber-600 dark:text-amber-400'
                )}
              >
                {eyebrow}
              </p>
            )}
            <h2
              className={cn(
                'font-display text-xl sm:text-2xl font-bold tracking-tight',
                isLuxury ? 'text-white' : 'text-slate-900 dark:text-white'
              )}
            >
              {title}
            </h2>
            <p
              className={cn(
                'mt-1 text-sm',
                isLuxury ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400'
              )}
            >
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {headerActions}
            <Link
              to={viewAllTo}
              className={cn(
                'inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap hover:underline',
                isLuxury ? 'text-amber-400' : 'text-amber-600 dark:text-amber-400'
              )}
            >
              {viewAllLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: skeletonCount }).map((_, idx) => (
              <div
                key={idx}
                className={cn(
                  'rounded-2xl border p-4 space-y-3',
                  isLuxury
                    ? 'border-slate-800 bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                )}
              >
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        ) : cars.length === 0 ? (
          <div
            className={cn(
              'rounded-2xl border p-8 text-center text-sm',
              isLuxury
                ? 'border-slate-800 bg-slate-900 text-slate-400'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
            )}
          >
            {emptyMessage}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((car) => (
              <CarCard key={car.id} car={car} showViews={showViews} darkSurface={isLuxury} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
