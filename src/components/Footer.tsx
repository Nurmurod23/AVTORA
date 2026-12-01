import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { theme, toggleTheme } = useApp();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-300 pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo inverted />
            </Link>
            <p className="text-sm leading-relaxed text-slate-400 max-w-xs">
              Mashinangizni oson soting, ishonchli toping. O&apos;zbekiston bo&apos;ylab qulay va shaffof avtomobil bozori.
            </p>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Mavzuni almashtirish"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  Yorug&apos; rejimga o&apos;tish
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-amber-400" />
                  Tungi rejimga o&apos;tish
                </>
              )}
            </button>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-white">Bo&apos;limlar</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/mashinalar" className="hover:text-white transition-colors">
                  Barcha mashinalar
                </Link>
              </li>
              <li>
                <Link to="/sotish" className="hover:text-white transition-colors">
                  E&apos;lon joylash
                </Link>
              </li>
              <li>
                <Link to="/kabinet" className="hover:text-white transition-colors">
                  Shaxsiy kabinet
                </Link>
              </li>
              <li>
                <Link to="/xavfsizlik" className="hover:text-white transition-colors">
                  Xavfsizlik va himoya
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-white">Kompaniya</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/biz-haqimizda" className="hover:text-white transition-colors">
                  Biz haqimizda
                </Link>
              </li>
              <li>
                <Link to="/aloqa" className="hover:text-white transition-colors">
                  Aloqa va yordam
                </Link>
              </li>
              <li>
                <Link to="/shartlar" className="hover:text-white transition-colors">
                  Foydalanish shartlari
                </Link>
              </li>
              <li>
                <Link to="/maxfiylik" className="hover:text-white transition-colors">
                  Maxfiylik siyosati
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-white">Qo&apos;llab-quvvatlash</h4>
            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <p>Toshkent sh., Amir Temur shoh ko&apos;chasi, 107B</p>
              <p className="tabular-nums text-slate-200 font-medium">+998 71 200 45 45</p>
              <p>salom@avtora.uz</p>
              <p className="text-xs text-slate-500 pt-1">Dushanba–Shanba, 09:00–20:00</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Avtora. Barcha huquqlar himoyalangan.</p>
          <p>O&apos;zbekiston bo&apos;ylab xavfsiz avtomobil savdosi</p>
        </div>
      </div>
    </footer>
  );
}
