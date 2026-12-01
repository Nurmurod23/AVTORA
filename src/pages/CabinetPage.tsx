import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  CheckCircle2,
  Clock,
  Edit3,
  Heart,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Shield,
  Sun,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { CarCard } from '../components/CarCard';
import { CarImage } from '../components/CarImage';
import { PasswordInput } from '../components/PasswordInput';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Input, Select } from '../components/ui/input';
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
import { UZBEKISTAN_REGIONS } from '../data/constants';
import type { ListingStatus } from '../types/car';
import { formatMileage, formatPrice, formatUzDate } from '../utils/formatters';
import { changePasswordSchema, profileSchema } from '../utils/validation';

const STATUS_META: Record<ListingStatus, { label: string; color: string }> = {
  active: { label: 'Faol', color: 'text-emerald-700 dark:text-emerald-400' },
  pending: { label: 'Tekshiruvda', color: 'text-amber-700 dark:text-amber-400' },
  sold: { label: 'Sotildi', color: 'text-sky-700 dark:text-sky-400' },
  rejected: { label: 'Rad etilgan', color: 'text-red-600 dark:text-red-400' },
  archived: { label: 'Arxivda', color: 'text-slate-500 dark:text-slate-400' },
};

export function CabinetPage() {
  const {
    user,
    isAdmin,
    cars,
    favorites,
    theme,
    toggleTheme,
    logout,
    saveProfile,
    changePassword,
    changeCarStatus,
    renewListing,
    removeListing,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | ListingStatus>('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '+998');
  const [city, setCity] = useState(user?.city || 'Toshkent');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  React.useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhone(user.phone || '+998');
      setCity(user.city || 'Toshkent');
    }
  }, [user]);

  const myCars = useMemo(() => {
    if (!user) return [];
    return cars.filter((c) => c.user_id === user.id);
  }, [cars, user]);

  const filteredMyCars = useMemo(() => {
    if (statusFilter === 'all') return myCars;
    return myCars.filter((c) => c.status === statusFilter);
  }, [myCars, statusFilter]);

  const favoriteCars = useMemo(
    () => cars.filter((c) => favorites.includes(c.id)),
    [cars, favorites]
  );

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <SeoHead title="Shaxsiy kabinet — Avtora" description="E'lonlar va sevimli mashinalarni boshqaring." />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Shaxsiy kabinetga kirish
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          E&apos;lonlaringiz, sevimli mashinalar va profil sozlamalarini ko&apos;rish uchun hisobingizga kiring.
        </p>
        <Button asChild variant="amber" className="mt-6">
          <Link to="/kirish">Hisobga kirish</Link>
        </Button>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    const parsed = profileSchema.safeParse({ full_name: fullName, phone, city });
    if (!parsed.success) {
      setProfileError(parsed.error.issues[0]?.message || "Ma'lumotlarni tekshiring");
      return;
    }
    setSavingProfile(true);
    try {
      await saveProfile(parsed.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Profilni saqlashda xatolik yuz berdi';
      setProfileError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    const parsed = changePasswordSchema.safeParse({
      currentPassword: currentPw,
      newPassword: newPw,
      confirmPassword: confirmPw,
    });
    if (!parsed.success) {
      setPwError(parsed.error.issues[0]?.message || "Parol ma'lumotlarini tekshiring");
      return;
    }
    setSavingPw(true);
    try {
      await changePassword(parsed.data.currentPassword, parsed.data.newPassword);
      setPasswordDialogOpen(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Parolni o'zgartirishda xatolik");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead title="Shaxsiy kabinet — Avtora" description="Avtora foydalanuvchi kabineti." />

      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Salom, {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user.city} · {user.phone || 'Telefon kiritilmagan'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Button asChild variant="outline">
              <Link to="/admin">
                <Shield className="h-4 w-4 text-amber-600" />
                Admin panel
              </Link>
            </Button>
          )}
          <Button asChild variant="amber">
            <Link to="/sotish">
              <Plus className="h-4 w-4" />
              Yangi e&apos;lon
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="listings">
        <TabsList className="w-full sm:w-auto overflow-x-auto">
          <TabsTrigger value="listings">Mening e&apos;lonlarim ({myCars.length})</TabsTrigger>
          <TabsTrigger value="favorites">Sevimlilar ({favoriteCars.length})</TabsTrigger>
          <TabsTrigger value="settings">Profil sozlamalari</TabsTrigger>
        </TabsList>

        {/* TAB 1: My Listings */}
        <TabsContent value="listings" className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'active', label: 'Faol' },
              { id: 'pending', label: 'Tekshiruvda' },
              { id: 'sold', label: 'Sotilgan' },
              { id: 'archived', label: 'Arxiv' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as 'all' | ListingStatus)}
                className={`h-9 rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredMyCars.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Bu bo&apos;limda e&apos;lonlar yo&apos;q
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Mashinangizni sotish uchun yangi e&apos;lon joylang.
              </p>
              <Button asChild variant="amber" className="mt-5">
                <Link to="/sotish">E&apos;lon joylash</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMyCars.map((car) => {
                const cover = car.images.find((i) => i.is_cover) || car.images[0];
                const meta = STATUS_META[car.status];
                return (
                  <div
                    key={car.id}
                    className="flex flex-col md:flex-row gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                  >
                    <Link
                      to={`/mashina/${car.id}`}
                      className="aspect-[4/3] w-full md:w-52 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
                    >
                      <CarImage src={cover?.url} alt={`${car.brand} ${car.model}`} />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            to={`/mashina/${car.id}`}
                            className="font-display text-lg font-bold text-slate-900 dark:text-white hover:text-amber-600"
                          >
                            {car.year} {car.brand} {car.model}
                          </Link>
                          <span className={`inline-flex items-center gap-1 text-xs font-bold ${meta.color}`}>
                            {car.status === 'active' && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {car.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                            {car.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
                            {meta.label}
                          </span>
                        </div>

                        <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {formatPrice(car.price, car.currency)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {formatMileage(car.mileage)} · {car.city} · {formatUzDate(car.created_at)} · {car.views_count} ko&apos;rish
                        </p>
                        {car.status === 'pending' && (
                          <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                            Admin tasdiqlashi kutilmoqda — tasdiqlangach barcha foydalanuvchilarga ko&apos;rinadi.
                          </p>
                        )}
                        {car.status === 'rejected' && car.rejection_reason && (
                          <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                            Sabab: {car.rejection_reason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/sotish?edit=${car.id}`}>
                            <Edit3 className="h-3.5 w-3.5" />
                            {car.status === 'archived' || car.status === 'rejected'
                              ? 'Qayta tekshiruvga yuborish'
                              : 'Tahrirlash'}
                          </Link>
                        </Button>

                        {car.status === 'active' && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                void changeCarStatus(car.id, 'sold')
                                  .then(() => toast.success("E'lon 'Sotildi' deb belgilandi"))
                                  .catch((err) =>
                                    toast.error(err instanceof Error ? err.message : "Xatolik yuz berdi")
                                  );
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              Sotildi
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                void renewListing(car.id).catch((err) =>
                                  toast.error(err instanceof Error ? err.message : "Yangilashda xatolik")
                                );
                              }}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Yangilash
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                void changeCarStatus(car.id, 'archived')
                                  .then(() => toast.info('Arxivlandi'))
                                  .catch((err) =>
                                    toast.error(err instanceof Error ? err.message : "Arxivlashda xatolik")
                                  );
                              }}
                            >
                              <Archive className="h-3.5 w-3.5" />
                              Arxivlash
                            </Button>
                          </>
                        )}

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                          onClick={() => setDeleteId(car.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          O&apos;chirish
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: Favorites */}
        <TabsContent value="favorites">
          {favoriteCars.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600 mb-3" />
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Sevimli mashinalar hali yo&apos;q
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Yoqqan avtomobillarni yurakcha tugmasi orqali saqlab qo&apos;ying.
              </p>
              <Button asChild variant="amber" className="mt-5">
                <Link to="/mashinalar">Mashinalarni ko&apos;rish</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteCars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: Profile Settings */}
        <TabsContent value="settings">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleProfileSave}
              className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Shaxsiy ma&apos;lumotlar
              </h2>

              <div>
                <label htmlFor="prof-name" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ism va familiya
                </label>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-phone" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Telefon raqami
                  </label>
                  <Input
                    id="prof-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="prof-city" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Shahar / Viloyat
                  </label>
                  <Select
                    id="prof-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    {UZBEKISTAN_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {profileError && (
                <p className="text-xs font-medium text-red-600">{profileError}</p>
              )}

              <Button type="submit" variant="amber" disabled={savingProfile}>
                {savingProfile ? 'Saqlanmoqda...' : 'Saqlash'}
              </Button>
            </form>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Ilova sozlamalari
              </h2>

              <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Ko&apos;rinish rejimi
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {theme === 'dark' ? 'Tungi (Dark) rejim faol' : "Yorug' (Light) rejim faol"}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={toggleTheme}>
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  Almashtirish
                </Button>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Hisob xavfsizligi
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Parolni yangilash yoki tiklash
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPwError(null);
                    setPasswordDialogOpen(true);
                  }}
                >
                  Parolni o&apos;zgartirish
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => void logout()}
                className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <LogOut className="h-4 w-4" />
                Hisobdan chiqish
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Change Password Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Parolni o&apos;zgartirish</DialogTitle>
            <DialogDescription>
              Xavfsizlik uchun joriy parolingizni tasdiqlang va kamida 8 ta belgidan iborat yangi parol kiriting.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label htmlFor="cab-curr-pw" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Joriy parol
              </label>
              <PasswordInput
                id="cab-curr-pw"
                autoComplete="current-password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cab-new-pw" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Yangi parol
              </label>
              <PasswordInput
                id="cab-new-pw"
                autoComplete="new-password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
              />
              <PasswordStrengthMeter password={newPw} email={user.email} />
            </div>
            <div>
              <label htmlFor="cab-confirm-pw" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Yangi parolni tasdiqlang
              </label>
              <PasswordInput
                id="cab-confirm-pw"
                autoComplete="new-password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
              />
            </div>
            {pwError && <p className="text-xs font-medium text-red-600 dark:text-red-400">{pwError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPasswordDialogOpen(false)}>
                Bekor qilish
              </Button>
              <Button type="submit" variant="amber" disabled={savingPw}>
                {savingPw ? 'Saqlanmoqda...' : 'Parolni saqlash'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteId)} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>E&apos;lonni o&apos;chirish</DialogTitle>
            <DialogDescription>
              Haqiqatan ham ushbu e&apos;lonni butunlay o&apos;chirmoqchimisiz? Bu amalni ortga qaytarib bo&apos;lmaydi.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeleteId(null)}>
              Bekor qilish
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (deleteId) {
                  void removeListing(deleteId);
                  setDeleteId(null);
                }
              }}
            >
              Ha, o&apos;chirish
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
