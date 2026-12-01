import { cn } from '../lib/utils';

interface BrandLogoProps {
  className?: string;
  inverted?: boolean;
}

export function BrandLogo({ className, inverted = false }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          className={inverted ? 'fill-white' : 'fill-slate-900 dark:fill-white'}
        />
        {/* Road-inspired geometric "A" with car silhouette roof line */}
        <path
          d="M9.5 26.5L15.6 10.5C16.2 9 17.1 8.5 18 8.5C18.9 8.5 19.8 9 20.4 10.5L26.5 26.5"
          stroke={inverted ? '#0F172A' : '#F8FAFC'}
          className={inverted ? '' : 'dark:stroke-slate-900'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Dynamic road horizon bar / amber speed accent */}
        <path
          d="M12.5 21H23.5"
          stroke="#F59E0B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={cn(
          'font-display text-xl font-extrabold tracking-tight',
          inverted ? 'text-white' : 'text-slate-900 dark:text-white'
        )}
      >
        Avtora
      </span>
    </span>
  );
}
