import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import type { CarListing } from '../types/car';
import { formatMileage, formatNumberWithSpaces, formatPrice, formatSecondaryPrice, formatUzDate } from '../utils/formatters';
import { CarImage } from './CarImage';

interface CarCardProps {
  car: CarListing;
  layout?: 'grid' | 'list';
  showViews?: boolean;
  darkSurface?: boolean;
}

export function CarCard({ car, layout = 'grid', showViews = false, darkSurface = false }: CarCardProps) {
  const { favorites, toggleFavorite } = useApp();
  const isFav = favorites.includes(car.id);
  const coverImage = car.images.find((img) => img.is_cover) || car.images[0];
  const title = `${car.brand} ${car.model}`;
  const isSold = car.status === 'sold';

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void toggleFavorite(car.id);
  };

  if (layout === 'list') {
    return (
      <Link
        to={`/mashina/${car.id}`}
        className="group flex flex-col sm:flex-row overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <div className="relative aspect-[4/3] sm:w-64 sm:shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800">
          <CarImage
            src={coverImage?.url}
            alt={`${car.year} ${title}`}
            className={cn(
              'transition-transform duration-300 group-hover:scale-[1.03]',
              isSold && 'opacity-75 grayscale-[25%]'
            )}
          />
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFav ? `${title}ni sevimlilardan olib tashlash` : `${title}ni sevimlilarga qo'shish`}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 shadow-xs backdrop-blur-xs transition-colors hover:text-red-500 cursor-pointer"
          >
            <Heart className={cn('h-4 w-4', isFav && 'fill-red-500 text-red-500')} />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {title}
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {car.year} <span aria-hidden="true">·</span> {formatMileage(car.mileage)}{' '}
                  <span aria-hidden="true">·</span> {car.fuel} <span aria-hidden="true">·</span>{' '}
                  {car.transmission} <span aria-hidden="true">·</span> {car.engine_volume}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-display text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatPrice(car.price, car.currency)}
                </p>
                <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {formatSecondaryPrice(car.price, car.currency)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
              {car.description}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">{car.city}</span>
              <span aria-hidden="true">·</span>
              <span>{formatUzDate(car.created_at)}</span>
              {isSold && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-red-600 dark:text-red-400">Sotilgan</span>
                </>
              )}
              {!isSold && car.negotiable && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium">Kelishiladi</span>
                </>
              )}
              {showViews && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatNumberWithSpaces(car.views_count)}
                  </span>
                </>
              )}
            </div>
            {car.is_verified && (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tekshirilgan
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/mashina/${car.id}`}
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
        darkSurface
          ? 'border-slate-800 bg-slate-900 text-white hover:border-amber-500/40'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <CarImage
          src={coverImage?.url}
          alt={`${car.year} ${title}`}
          className={cn(
            'transition-transform duration-300 group-hover:scale-[1.03]',
            isSold && 'opacity-75 grayscale-[25%]'
          )}
        />
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFav ? `${title}ni sevimlilardan olib tashlash` : `${title}ni sevimlilarga qo'shish`}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 shadow-xs backdrop-blur-xs transition-colors hover:text-red-500 cursor-pointer"
        >
          <Heart className={cn('h-4 w-4', isFav && 'fill-red-500 text-red-500')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3
              className={cn(
                'font-display text-base font-bold truncate transition-colors',
                darkSurface
                  ? 'text-white group-hover:text-amber-400'
                  : 'text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400'
              )}
            >
              {title}
            </h3>
            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
              {car.year}
            </span>
          </div>

          <div className="mt-1.5 flex items-baseline gap-2">
            <p
              className={cn(
                'font-display text-lg font-extrabold tabular-nums',
                darkSurface ? 'text-white' : 'text-slate-900 dark:text-white'
              )}
            >
              {formatPrice(car.price, car.currency)}
            </p>
            {isSold ? (
              <span className="text-xs font-semibold text-red-500">Sotilgan</span>
            ) : (
              car.negotiable && (
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  Kelishiladi
                </span>
              )
            )}
          </div>

          <p
            className={cn(
              'mt-2 text-xs truncate',
              darkSurface ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400'
            )}
          >
            {formatMileage(car.mileage)} <span aria-hidden="true">·</span> {car.fuel}{' '}
            <span aria-hidden="true">·</span> {car.transmission}
          </p>
        </div>

        <div
          className={cn(
            'mt-3.5 flex items-center justify-between gap-2 border-t pt-2.5 text-xs',
            darkSurface
              ? 'border-slate-800 text-slate-400'
              : 'border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400'
          )}
        >
          <span
            className={cn(
              'truncate font-medium',
              darkSurface ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'
            )}
          >
            {car.city}
          </span>
          {showViews ? (
            <span className="inline-flex items-center gap-1 tabular-nums shrink-0 text-amber-600 dark:text-amber-400 font-medium">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {formatNumberWithSpaces(car.views_count)}
            </span>
          ) : car.is_verified ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Tekshirilgan
            </span>
          ) : (
            <span className="shrink-0">{formatUzDate(car.created_at)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
