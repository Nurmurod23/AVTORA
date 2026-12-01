import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { CarImage } from '../components/CarImage';
import { PasswordInput } from '../components/PasswordInput';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Input, Textarea } from '../components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/overlays';
import { useApp } from '../context/AppContext';
import {
  ADMIN_EMAIL,
  AdminSetupRequiredError,
  fetchAdminStatus,
  type AdminServerStatus,
} from '../services/adminSession';
import { fetchAllUsersForAdmin, toggleUserAdminRole } from '../services/marketplaceService';
import type { ListingStatus, UserProfile } from '../types/car';
import { formatPrice, formatUzDate } from '../utils/formatters';
import { loginSchema, resetPasswordSchema } from '../utils/validation';

const STATUS_BADGE: Record<ListingStatus, { label: string; className: string }> = {
  pending: { label: 'Tekshiruvda', className: 'text-amber-600 dark:text-amber-400' },
  active: { label: 'Faol', className: 'text-emerald-600 dark:text-emerald-400' },
  rejected: { label: 'Rad etilgan', className: 'text-red-600 dark:text-red-400' },
  sold: { label: 'Sotilgan', className: 'text-sky-600 dark:text-sky-400' },
  archived: { label: 'Arxivda', className: 'text-slate-500 dark:text-slate-400' },
};

export function AdminPage() {
  const {
    user,
    isAdmin,
    cars,
    reports,
    login,
    bootstrapAdmin,
    logout,
    reloadReports,
    changeCarStatus,
    resolveReport,
  } = useApp();

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'active' | 'rejected' | 'all'>('pending');
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Inline Admin Auth / First-run setup state
  const [adminStatus, setAdminStatus] = useState<AdminServerStatus | null>(null);
  const [authEmail, setAuthEmail] = useState(ADMIN_EMAIL);
  const [authPassword, setAuthPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      void reloadReports();
      void fetchAllUsersForAdmin().then(setUsersList);
      return;
    }
    let mounted = true;
    void fetchAdminStatus()
      .then((status) => {
        if (mounted) {
          setAdminStatus(status);
          setAuthEmail(status.adminEmail || ADMIN_EMAIL);
        }
      })
      .catch(() => {
        // ignore network hiccup; login form still works
      });
    return () => {
      mounted = false;
    };
  }, [isAdmin, reloadReports]);

  const pendingCars = useMemo(() => cars.filter((c) => c.status === 'pending'), [cars]);
  const activeCars = useMemo(() => cars.filter((c) => c.status === 'active'), [cars]);
  const rejectedCars = useMemo(() => cars.filter((c) => c.status === 'rejected'), [cars]);
  const openReports = useMemo(() => reports.filter((r) => r.status === 'open'), [reports]);

  const moderationCars = useMemo(() => {
    if (statusFilter === 'all') return cars;
    return cars.filter((c) => c.status === statusFilter);
  }, [cars, statusFilter]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const parsed = loginSchema.safeParse({ email: authEmail, password: authPassword });
    if (!parsed.success) {
      setAuthError(parsed.error.issues[0]?.message || "Email va parolni to'g'ri kiriting");
      return;
    }
    setAuthBusy(true);
    try {
      const logged = await login(parsed.data.email, parsed.data.password);
      if (!logged.roles.includes('admin') && !logged.roles.includes('moderator')) {
        setAuthError('Bu hisobda administrator huquqi mavjud emas');
        return;
      }
      setAuthPassword('');
      toast.success('Admin panelga xush kelibsiz!');
    } catch (err) {
      if (err instanceof AdminSetupRequiredError) {
        setAdminStatus((prev) => ({
          adminEmail: prev?.adminEmail || ADMIN_EMAIL,
          hasEnvPassword: false,
          isClaimed: false,
          bootstrapAvailable: true,
        }));
        setAuthError(null);
      } else {
        setAuthError(err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const parsed = resetPasswordSchema.safeParse({
      password: authPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setAuthError(parsed.error.issues[0]?.message || "Parol talablarini tekshiring");
      return;
    }
    setAuthBusy(true);
    try {
      const targetEmail = adminStatus?.adminEmail || ADMIN_EMAIL;
      await bootstrapAdmin(targetEmail, parsed.data.password, parsed.data.confirmPassword);
      setAuthPassword('');
      setConfirmPassword('');
      toast.success('Admin hisobi faollashtirildi va xavfsiz sessiya ochildi!');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Faollashtirishda xatolik yuz berdi");
    } finally {
      setAuthBusy(false);
    }
  };

  if (!user || !isAdmin) {
    const showBootstrap = !user && Boolean(adminStatus?.bootstrapAvailable);

    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
        <SeoHead title="Admin panel — Avtora" description="Avtora moderatsiya bo'limi." />

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                {user
                  ? 'Ruxsat cheklangan'
                  : showBootstrap
                    ? 'Admin parolini faollashtirish'
                    : 'Admin panelga kirish'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Avtora moderatsiya boshqaruvi
              </p>
            </div>
          </div>

          {user ? (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Siz <span className="font-semibold text-slate-900 dark:text-white">{user.email}</span> sifatida kirgansiz. Ushbu bo&apos;lim faqat administrator (<span className="font-mono text-xs">{ADMIN_EMAIL}</span>) uchun ochiq.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Button asChild variant="amber">
                  <Link to="/kabinet">Kabinetga qaytish</Link>
                </Button>
                <Button type="button" variant="outline" onClick={() => void logout()}>
                  Admin hisobiga o&apos;tish
                </Button>
              </div>
            </div>
          ) : showBootstrap ? (
            <form onSubmit={handleAdminBootstrap} className="space-y-4">
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                Birinchi marta kirish uchun belgilangan administrator emaili (<span className="font-semibold">{adminStatus?.adminEmail || ADMIN_EMAIL}</span>) uchun parol o&apos;rnating.
              </div>

              <div>
                <label htmlFor="admin-boot-email" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Administrator email
                </label>
                <Input
                  id="admin-boot-email"
                  type="email"
                  value={adminStatus?.adminEmail || ADMIN_EMAIL}
                  disabled
                />
              </div>

              <div>
                <label htmlFor="admin-boot-pass" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Admin paroli
                </label>
                <PasswordInput
                  id="admin-boot-pass"
                  autoComplete="new-password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                />
                <PasswordStrengthMeter
                  password={authPassword}
                  email={adminStatus?.adminEmail || ADMIN_EMAIL}
                />
              </div>

              <div>
                <label htmlFor="admin-boot-confirm" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Parolni tasdiqlang
                </label>
                <PasswordInput
                  id="admin-boot-confirm"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {authError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{authError}</p>
              )}

              <Button type="submit" variant="amber" className="w-full" disabled={authBusy}>
                {authBusy ? 'Faollashtirilmoqda...' : 'Admin hisobini faollashtirish'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-login-email" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Administrator email
                </label>
                <Input
                  id="admin-login-email"
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder={ADMIN_EMAIL}
                />
              </div>

              <div>
                <label htmlFor="admin-login-pass" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Parol
                </label>
                <PasswordInput
                  id="admin-login-pass"
                  autoComplete="current-password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {authError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{authError}</p>
              )}

              <Button type="submit" variant="amber" className="w-full" disabled={authBusy}>
                {authBusy ? 'Tekshirilmoqda...' : 'Admin sifatida kirish'}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const handleStatusUpdate = async (carId: string, nextStatus: ListingStatus, reason?: string) => {
    try {
      await changeCarStatus(carId, nextStatus, reason);
      if (nextStatus === 'active') {
        toast.success("E'lon tasdiqlandi va saytga chiqarildi");
      } else if (nextStatus === 'rejected') {
        toast.info("E'lon rad etildi");
      } else if (nextStatus === 'archived') {
        toast.info("E'lon arxivlandi");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Holatni yangilashda xatolik yuz berdi");
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTargetId) return;
    const reason = rejectReason.trim() || "E'lon qoidalariga mos kelmadi";
    await handleStatusUpdate(rejectTargetId, 'rejected', reason);
    setRejectTargetId(null);
    setRejectReason('');
  };

  const handleToggleRole = async (u: UserProfile) => {
    const currentlyAdmin = u.roles.includes('admin');
    try {
      await toggleUserAdminRole(u.id, !currentlyAdmin);
      setUsersList((prev) =>
        prev.map((item) => {
          if (item.id !== u.id) return item;
          const nextRoles = !currentlyAdmin
            ? [...item.roles, 'admin' as const]
            : item.roles.filter((r) => r !== 'admin');
          return { ...item, roles: nextRoles.length ? nextRoles : ['user'] };
        })
      );
      toast.success(`${u.full_name} roli yangilandi`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Rolni yangilab bo‘lmadi');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <SeoHead title="Admin moderatsiya paneli — Avtora" description="E'lonlar, shikoyatlar va foydalanuvchilarni boshqarish." />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Admin moderatsiya paneli
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Foydalanuvchi e&apos;lonlari faqat siz tasdiqlaganingizdan so&apos;ng saytda ko&apos;rinadi ({user.email})
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Faol e&apos;lonlar</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {activeCars.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tekshiruvda</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
            {pendingCars.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ochiq shikoyatlar</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-red-600 dark:text-red-400">
            {openReports.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Foydalanuvchilar</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {usersList.length}
          </p>
        </div>
      </div>

      <Tabs defaultValue="moderation">
        <TabsList className="w-full sm:w-auto overflow-x-auto">
          <TabsTrigger value="moderation">Moderatsiya ({pendingCars.length})</TabsTrigger>
          <TabsTrigger value="reports">Shikoyatlar ({openReports.length})</TabsTrigger>
          <TabsTrigger value="users">Foydalanuvchilar ({usersList.length})</TabsTrigger>
        </TabsList>

        {/* Moderation Tab */}
        <TabsContent value="moderation" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'pending' as const, label: `Tekshiruvda (${pendingCars.length})` },
              { id: 'active' as const, label: `Faol (${activeCars.length})` },
              { id: 'rejected' as const, label: `Rad etilgan (${rejectedCars.length})` },
              { id: 'all' as const, label: `Barchasi (${cars.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`h-9 rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === item.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {moderationCars.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500 mb-3" />
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {statusFilter === 'pending' ? "Tekshiruv navbati bo'sh" : "Bu bo'limda e'lonlar yo'q"}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {statusFilter === 'pending'
                  ? "Hozircha tasdiqlash kutilayotgan yangi e'lonlar yo'q."
                  : "Tanlangan holat bo'yicha e'lon topilmadi."}
              </p>
            </div>
          ) : (
            moderationCars.map((car) => {
              const cover = car.images.find((i) => i.is_cover) || car.images[0];
              const badge = STATUS_BADGE[car.status];
              return (
                <div
                  key={car.id}
                  className="flex flex-col md:flex-row gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                >
                  <div className="aspect-[4/3] w-full md:w-48 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                    <CarImage src={cover?.url} alt={`${car.brand} ${car.model}`} />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          {car.year} {car.brand} {car.model}
                        </h3>
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${badge.className}`}>
                          {car.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                          {car.status === 'active' && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {car.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
                          {badge.label}
                        </span>
                      </div>
                      <span className="font-display text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {formatPrice(car.price, car.currency)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Sotuvchi: {car.seller_name} · {car.city} · {car.phone} · {formatUzDate(car.created_at)}
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 line-clamp-2">
                      {car.description}
                    </p>
                    {car.status === 'rejected' && car.rejection_reason && (
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">
                        Rad etish sababi: {car.rejection_reason}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {car.status !== 'active' && (
                        <Button
                          type="button"
                          variant="amber"
                          size="sm"
                          onClick={() => void handleStatusUpdate(car.id, 'active')}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Tasdiqlash
                        </Button>
                      )}
                      {car.status !== 'rejected' && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setRejectTargetId(car.id)}
                        >
                          <XCircle className="h-4 w-4" />
                          Rad etish
                        </Button>
                      )}
                      {car.status === 'active' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleStatusUpdate(car.id, 'archived')}
                        >
                          <Archive className="h-4 w-4" />
                          Arxivlash
                        </Button>
                      )}
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/mashina/${car.id}`}>
                          <ExternalLink className="h-3.5 w-3.5" />
                          Ko&apos;rish
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
              <Flag className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Shikoyatlar mavjud emas
              </p>
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-slate-900 dark:text-white">
                      {rep.car_title || rep.car_id}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        rep.status === 'open'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      · {rep.status === 'open' ? 'Ochiq' : rep.status === 'resolved' ? 'Hal qilindi' : 'Rad etilgan'}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Sabab: {rep.reason}
                  </p>
                  {rep.details && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{rep.details}</p>
                  )}
                  <p className="text-xs text-slate-400">
                    Yuboruvchi: {rep.reporter_name || 'Mehmon'} · {formatUzDate(rep.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/mashina/${rep.car_id}`}>E&apos;lonni ko&apos;rish</Link>
                  </Button>
                  {rep.status === 'open' && (
                    <>
                      <Button
                        type="button"
                        variant="amber"
                        size="sm"
                        onClick={() => {
                          void resolveReport(rep.id, 'resolved');
                          void handleStatusUpdate(rep.car_id, 'archived', rep.reason);
                        }}
                      >
                        E&apos;lonni arxivlash
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          void resolveReport(rep.id, 'dismissed');
                          toast.info('Shikoyat yopildi');
                        }}
                      >
                        Bekor qilish
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Foydalanuvchi</th>
                  <th className="px-5 py-3.5 font-semibold">Telefon / Shahar</th>
                  <th className="px-5 py-3.5 font-semibold">Rol</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Boshqaruv</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {usersList.map((u) => {
                  const isUserAdmin = u.roles.includes('admin');
                  return (
                    <tr key={u.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{u.full_name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-400">
                        <p className="tabular-nums">{u.phone || '—'}</p>
                        <p className="text-xs">{u.city}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            isUserAdmin ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Users className="h-3.5 w-3.5" />
                          {u.roles.join(', ')}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={u.id === user.id || u.email?.toLowerCase() === ADMIN_EMAIL}
                          onClick={() => void handleToggleRole(u)}
                        >
                          {isUserAdmin ? 'Adminlikni olish' : 'Admin qilish'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Reject Reason Modal */}
      <Dialog open={Boolean(rejectTargetId)} onOpenChange={(open) => !open && setRejectTargetId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>E&apos;lonni rad etish sababi</DialogTitle>
            <DialogDescription>
              Sotuvchiga ko&apos;rinadigan qisqa izoh qoldiring.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Masalan: Suratlar xira yoki narx noto'g'ri ko'rsatilgan..."
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRejectTargetId(null)}>
                Bekor qilish
              </Button>
              <Button type="button" variant="destructive" onClick={() => void handleRejectConfirm()}>
                Rad etish
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
