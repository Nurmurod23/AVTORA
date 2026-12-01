import { NavLink } from 'react-router-dom';
import { Car, Home, PlusCircle, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';

export function MobileBottomNav() {
  const { user } = useApp();

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex flex-col items-center justify-center gap-0.5 h-full text-[11px] font-medium transition-colors',
      isActive
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
    );

  return (
    <nav
      aria-label="Mobil tezkor navigatsiya"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md"
    >
      <div className="grid h-full grid-cols-4 items-center">
        <NavLink to="/" end className={itemClass}>
          <Home className="h-5 w-5" />
          <span>Asosiy</span>
        </NavLink>
        <NavLink to="/mashinalar" className={itemClass}>
          <Car className="h-5 w-5" />
          <span>Mashinalar</span>
        </NavLink>
        <NavLink to="/sotish" className={itemClass}>
          <PlusCircle className="h-5 w-5" />
          <span>Sotish</span>
        </NavLink>
        <NavLink to={user ? '/kabinet' : '/kirish'} className={itemClass}>
          <User className="h-5 w-5" />
          <span>{user ? 'Kabinet' : 'Kirish'}</span>
        </NavLink>
      </div>
    </nav>
  );
}
