import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CarFront,
  CheckCircle2,
  MapPin,
  PhoneCall,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { MarketplaceStats } from '../../types/car';
import { formatNumberWithSpaces } from '../../utils/formatters';
import { Button } from '../ui/button';

export function WhyChooseUsSection() {
  return (
    <section
      id="section-why-us"
      className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1.5">
            Platforma afzalliklari
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Nega aynan Avtora?
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Avtora O&apos;zbekiston avtomobil bozorini yanada shaffof, tez va xavfsiz qilish uchun yaratilgan.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Majburiy moderatsiya
              </div>
              <h3 className="mt-3 font-display text-xl sm:text-2xl font-bold leading-snug">
                Har bir e&apos;lon chop etilishidan avval tekshiriladi
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 max-w-xl">
                Soxta suratlar, shubhali narxlar va vositachilarning takroriy e&apos;lonlari moderatorlar nazorati orqali filtrlanadi. Tasdiqlangan e&apos;lonlar maxsus belgi bilan ajratiladi.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-6">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Tasdiqlangan telefon raqami
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Shaffof bo&apos;yoq va yurgan masofa tarixi
                </span>
              </div>
              <Link
                to="/xavfsizlik"
                className="inline-flex items-center gap-1.5 font-semibold text-amber-400 hover:text-amber-300 transition-colors"
              >
                Xavfsizlik tizimi haqida batafsil
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-5 flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Vositasiz to&apos;g&apos;ridan-to&apos;g&apos;ri savdo
                </h3>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Avtomobil egasi bilan qo&apos;ng&apos;iroq, Telegram yoki WhatsApp orqali bevosita bog&apos;laning.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-5 flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Barcha viloyatlar va aqlli filtrlar
                </h3>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Toshkentdan Nukusgacha — narx, dvigatel hajmi, yoqilg&apos;i va kuzov bo&apos;yicha aniq qidiruv.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  return (
    <section id="section-how-it-works" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1.5">
          Oddiy jarayon
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Qanday ishlaydi?
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Mashina sotish yoki topish uchun ortiqcha ovoragarchiliksiz 3 ta oddiy qadam
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 font-display font-bold">
            01
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Mos mashinani toping yoki e&apos;lon bering
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Narx, yil, hudud va texnik holat bo&apos;yicha saralang. Sotuvchi bo&apos;lsangiz, 5 daqiqada suratlar bilan e&apos;lon joylang.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 font-display font-bold">
            02
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Egasi bilan bevosita bog&apos;laning
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Telefon, Telegram yoki WhatsApp orqali narx va uchrashuv vaqtini to&apos;g&apos;ridan-to&apos;g&apos;ri kelishing.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-display font-bold">
            03
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Tekshirib, xavfsiz xarid qiling
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Uchrashuvda VIN raqam, bo&apos;yoq holati va notarial hujjatlarni xavfsizlik qo&apos;llanmamiz asosida tekshiring.
          </p>
        </div>
      </div>
    </section>
  );
}

export function SellYourCarCtaSection() {
  return (
    <section id="section-sell-cta" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-10 lg:p-12 text-white">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-amber-400">
              <CarFront className="h-5 w-5" aria-hidden="true" />
              Sotuvchilar uchun qulay imkoniyat
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight">
              Mashinangizni tez va foydali soting
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              5 qadamli sodda usta yordamida avtomobilingizni 15 tagacha surat bilan joylang. Qoralama avtomatik saqlanadi, minglab haqiqiy xaridorlar esa sizning taklifingizni ko&apos;radi.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="amber" size="lg">
                <Link to="/sotish">
                  E&apos;lon joylash
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <Link to="/xavfsizlik">Xavfsizlik maslahatlari</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 gap-3">
            <div className="flex items-start gap-3 rounded-xl bg-slate-800/75 p-4 border border-slate-700/70">
              <BadgeCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">Bepul e&apos;lon joylash</p>
                <p className="text-xs text-slate-400 mt-0.5">Yashirin to&apos;lovlarsiz tez nashr qilish</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-slate-800/75 p-4 border border-slate-700/70">
              <TrendingUp className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">Avtomatik surat siqish</p>
                <p className="text-xs text-slate-400 mt-0.5">Telefondan yuklangan suratlar ham tez ochiladi</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MarketplaceStatsSection({ stats }: { stats: MarketplaceStats }) {
  const items = [
    {
      label: "Jami e'lonlar (faol va sotilgan)",
      value: formatNumberWithSpaces(stats.totalListings),
      icon: CarFront,
      accent: 'text-amber-400',
    },
    {
      label: "Ro'yxatdan o'tgan foydalanuvchilar",
      value: formatNumberWithSpaces(stats.registeredUsers),
      icon: Users,
      accent: 'text-sky-400',
    },
    {
      label: 'Muvaffaqiyatli savdolar',
      value: formatNumberWithSpaces(stats.soldListings),
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'Tekshirilgan faol avtomobillar',
      value: formatNumberWithSpaces(stats.verifiedListings),
      icon: ShieldCheck,
      accent: 'text-amber-300',
    },
  ];

  return (
    <section
      id="section-stats"
      className="border-t border-slate-800 bg-slate-950 text-white py-12 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
              Jonli ko&apos;rsatkichlar
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Avtora raqamlarda
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Barcha ko&apos;rsatkichlar haqiqiy ma&apos;lumotlar bazasidan olinadi
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6"
              >
                <Icon className={`h-6 w-6 ${item.accent} mb-3`} aria-hidden="true" />
                <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-white">
                  {item.value}
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-400">{item.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
