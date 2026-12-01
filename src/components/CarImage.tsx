import { useState } from 'react';
import { Car } from 'lucide-react';
import { cn } from '../lib/utils';

interface CarImageProps {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export function CarImage({ src, alt, className, priority = false }: CarImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400 dark:text-slate-500 p-4 text-center',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Car className="h-10 w-10 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium line-clamp-1 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-cover', className)}
    />
  );
}
