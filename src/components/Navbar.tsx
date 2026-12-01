import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import { BrandLogo } from './BrandLogo';
import { Button } from './ui/button';

export function Navbar() {
  const { user, isAdmin, theme, toggleTheme } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'whitespace-nowrap shrink-0 text-sm font-medium transition-colors underline-offset-4 hover:underline',
      isActive
        ? 'text-slate-900 dark:text-white underline decoration-amber-500 decoration-2'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
    );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          aria-label="Avtora bosh sahifa"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
        >
          <BrandLogo />
        </Link>

        {/* Zone 2: 4-5 Concise Single-Line Nav Links */}
        <nav aria-label="Asosiy navigatsiya" className="hidden md:flex items-center gap-7">
          <NavLink to="/mashinalar" className={navLinkClass}>
            Mashinalar
          </NavLink>
          <NavLink to="/sotish" className={navLinkClass}>
            Sotish
          </NavLink>
          <NavLink to="/xavfsizlik" className={navLinkClass}>
            Xavfsizlik
          </NavLink>
          <NavLink to={user ? '/kabinet' : '/kirish'} className={navLinkClass}>
            {user ? 'Kabinet' : 'Kirish'}
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Zone 3: 1 Primary CTA on desktop; menu trigger on mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <Button asChild variant="amber" size="sm" className="hidden md:inline-flex h-10 px-5 text-sm">
            <Link to="/sotish">E&apos;lon joylash</Link>
          </Button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Menyuni yopish' : 'Menyuni ochish'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          <Link
            to="/mashinalar"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Mashinalar katalogi
          </Link>
          <Link
            to="/sotish"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Mashina sotish
          </Link>
          <Link
            to="/xavfsizlik"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Xavfsiz xarid maslahatlari
          </Link>
          <Link
            to={user ? '/kabinet' : '/kirish'}
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {user ? 'Shaxsiy kabinet' : 'Kirish / Ro‘yxatdan o‘tish'}
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center rounded-xl px-3 text-sm font-medium text-amber-700 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Admin panel
            </Link>
          )}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {theme === 'dark' ? 'Yorug‘ rejim' : 'Tungi rejim'}
            </button>
            <Button asChild variant="amber" size="sm" onClick={() => setMobileMenuOpen(false)}>
              <Link to="/sotish">E&apos;lon joylash</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
