import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Heart,
  Maximize2,
  MessageCircle,
  Phone,
  Send,
  Share2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { CarCard } from '../components/CarCard';
import { CarImage } from '../components/CarImage';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/card';
import { Select, Textarea } from '../components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/overlays';
import { useApp } from '../context/AppContext';
import { REPORT_REASONS } from '../data/constants';
import { getSimilarCars } from '../utils/carFilters';
import {
  formatMileage,
  formatPrice,
  formatSecondaryPrice,
  formatUzDate,
  formatUzPhone,
  getTelegramHref,
  getWhatsAppHref,
  sanitizePhoneDigits,
} from '../utils/formatters';
import { reportSchema } from '../utils/validation';

export function CarDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    cars,
    loadingCars,
    user,
    isAdmin,
    favorites,
    toggleFavorite,
    recordView,
    addReport,
    changeCarStatus,
  } = useApp();

  const car = useMemo(() => cars.find((c) => c.id === id), [cars, id]);
  const canViewCar = Boolean(
    car &&
      (car.status === 'active' ||
        car.status === 'sold' ||
        isAdmin ||
        (user && user.id === car.user_id))
  );
  const similarCars = useMemo(() => (car ? getSimilarCars(car, cars, 3) : []), [car, cars]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const viewedCarIdRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [id]);

  useEffect(() => {
    if (id && car && car.status === 'active' && viewedCarIdRef.current !== id) {
      viewedCarIdRef.current = id;
      void recordView(id);
    }
  }, [id, car, recordView]);

  if (loadingCars) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Skeleton className="lg:col-span-7 aspect-[4/3] w-full rounded-2xl" />
          <Skeleton className="lg:col-span-5 h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!car || !canViewCar) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          E&apos;lon topilmadi
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Ushbu avtomobil e&apos;loni o&apos;chirilgan, hali tasdiqlanmagan yoki havola noto&apos;g&apos;ri bo&apos;lishi mumkin.
        </p>
        <Button asChild variant="amber" className="mt-6">
          <Link to="/mashinalar">Barcha mashinalarga qaytish</Link>
        </Button>
      </div>
    );
  }

  const title = `${car.year} ${car.brand} ${car.model}`;
  const isFav = favorites.includes(car.id);
  const images = car.images.length > 0 ? car.images : [{ id: 'empty', car_id: car.id, url: '', position: 0, is_cover: true }];
  const safeIndex = Math.min(activeIndex, images.length - 1);
  const currentImg = images[safeIndex];

  const prevSlide = () => setActiveIndex((i) => (i - 1 + images.length) % images.length);
  const nextSlide = () => setActiveIndex((i) => (i + 1) % images.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || images.length <= 1) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${title} — ${formatPrice(car.price, car.currency)}`,
          text: `${title}, ${car.city}. Avtora platformasida ko'ring.`,
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(url);
    toast.success('Havola nusxalandi');
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError(null);
    const parsed = reportSchema.safeParse({ reason: reportReason, details: reportDetails });
    if (!parsed.success) {
      setReportError(parsed.error.issues[0]?.message || "Ma'lumotlarni tekshiring");
      return;
    }
    setSubmittingReport(true);
    try {
      await addReport({
        car_id: car.id,
        car_title: title,
        reason: parsed.data.reason,
        details: parsed.data.details,
      });
      toast.success("Shikoyatingiz qabul qilindi. Moderatorlar tekshiradi.");
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Shikoyat yuborishda xatolik yuz berdi');
    } finally {
      setSubmittingReport(false);
    }
  };

  const specRows = [
    { label: 'Ishlab chiqarilgan yili', value: String(car.year) },
    ...(car.trim ? [{ label: 'Pozitsiya / Komplektatsiya', value: car.trim }] : []),
    { label: 'Yurgan masofasi', value: formatMileage(car.mileage) },
    { label: "Yoqilg'i turi", value: car.fuel },
    ...(car.gas_equipment && car.gas_equipment !== "Gaz o'rnatilmagan"
      ? [{ label: 'Gaz uskunasi', value: car.gas_equipment }]
      : []),
    { label: 'Uzatmalar qutisi', value: car.transmission },
    {
      label: 'Dvigatel hajmi',
      value: car.engine_power
        ? `${car.engine_volume} (${car.engine_power} o.k.)`
        : car.engine_volume,
    },
    { label: 'Kuzov turi', value: car.body_type },
    { label: 'Uzatma (privod)', value: car.drive_type },
    { label: 'Rangi', value: car.color },
    { label: "Bo'yoq holati", value: car.paint_condition },
    { label: 'Egalari soni', value: `${car.owners_count} ta` },
    ...(car.vin ? [{ label: 'VIN / Kuzov raqami', value: car.vin }] : []),
  ];

  const paintDetails = car.paint_details ? Object.entries(car.paint_details) : [];
  const affectedPaintCount = paintDetails.filter(([, s]) => s !== 'clean').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <SeoHead
        title={`${title} — ${formatPrice(car.price, car.currency)} | Avtora`}
        description={`${car.city}da ${title}. Yurgan masofasi: ${formatMileage(car.mileage)}, ${car.fuel}, ${car.transmission}. ${car.description.slice(0, 110)}`}
        ogImage={currentImg?.url}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Vehicle',
          name: title,
          brand: { '@type': 'Brand', name: car.brand },
          model: car.model,
          vehicleModelDate: String(car.year),
          mileageFromOdometer: {
            '@type': 'QuantitativeValue',
            value: car.mileage,
            unitCode: 'KMT',
          },
          fuelType: car.fuel,
          vehicleTransmission: car.transmission,
          offers: {
            '@type': 'Offer',
            price: car.price,
            priceCurrency: car.currency,
            availability: car.status === 'active' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
          },
        }}
      />

      {/* Breadcrumb & Back */}
      <div className="mb-5 flex items-center justify-between gap-4">
        <Link
          to="/mashinalar"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Katalogga qaytish
        </Link>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {car.views_count} marta ko&apos;rilgan
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatUzDate(car.created_at)}</span>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Column: Gallery + Description + Specs */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Gallery */}
          <div className="space-y-3">
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
            >
              <CarImage src={currentImg?.url} alt={title} priority />

              {currentImg && 'angle_label' in currentImg && currentImg.angle_label && (
                <span className="absolute left-3 bottom-3 rounded-xl bg-slate-950/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
                  {currentImg.angle_label}
                </span>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Oldingi surat"
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white shadow-md hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Keyingi surat"
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white shadow-md hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Suratni kattalashtirish"
                className="absolute right-3 bottom-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-950/75 px-3 text-xs font-medium text-white backdrop-blur-xs hover:bg-slate-950 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Kattalashtirish ({safeIndex + 1}/{images.length})
              </button>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`${idx + 1}-suratni tanlash`}
                    className={`relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                      idx === safeIndex
                        ? 'border-amber-500 ring-2 ring-amber-500/30'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <CarImage src={img.url} alt={`${title} surat ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Sotuvchi izohi
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {car.description}
            </p>
            {car.deal_notes && (
              <p className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                Savdo shartlari: {car.deal_notes}
              </p>
            )}
          </div>

          {/* Equipment & Maintenance (when provided) */}
          {((car.features && car.features.length > 0) ||
            (car.maintenance_notes && car.maintenance_notes.length > 0)) && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
              {car.features && car.features.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-3">
                    Jihozlar va qulayliklar
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {car.features.map((feat) => (
                      <div
                        key={feat}
                        className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {car.maintenance_notes && car.maintenance_notes.length > 0 && (
                <div
                  className={
                    car.features && car.features.length > 0
                      ? 'border-t border-slate-100 dark:border-slate-800 pt-4'
                      : ''
                  }
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
                    Texnik tayyorlik holati
                  </h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {car.maintenance_notes.map((note) => (
                      <span key={note}>✓ {note}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Specs Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
              Texnik xususiyatlari
            </h2>
            <dl className="divide-y divide-slate-100 dark:divide-slate-800">
              {specRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-500 dark:text-slate-400">{row.label}</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white tabular-nums text-right">
                    {row.value}
                  </dd>
                </div>
              ))}
              {paintDetails.length > 0 && (
                <div className="flex items-center justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-500 dark:text-slate-400">Kuzov qismlari bo&apos;yicha</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white text-right">
                    {affectedPaintCount === 0
                      ? 'Barcha 10 ta qism toza (zavod)'
                      : `${10 - affectedPaintCount}/10 qism toza`}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Right Column: Sticky Purchase & Seller Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
            {car.status === 'pending' && (
              <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200 space-y-2.5">
                <div className="flex items-start gap-2 font-semibold">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    Tekshiruvda — admin tasdiqlaganidan so&apos;ng barcha foydalanuvchilarga ko&apos;rinadi.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {user?.id === car.user_id && (
                    <Link to="/kabinet" className="font-semibold underline hover:no-underline">
                      Kabinetga qaytish
                    </Link>
                  )}
                  {isAdmin && (
                    <>
                      <Button
                        type="button"
                        variant="amber"
                        size="sm"
                        onClick={() => {
                          void changeCarStatus(car.id, 'active')
                            .then(() => toast.success("E'lon tasdiqlandi va saytga chiqarildi"))
                            .catch((err) =>
                              toast.error(err instanceof Error ? err.message : 'Xatolik yuz berdi')
                            );
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Tasdiqlash
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          void changeCarStatus(car.id, 'rejected', "E'lon qoidalariga mos kelmadi")
                            .then(() => toast.info("E'lon rad etildi"))
                            .catch((err) =>
                              toast.error(err instanceof Error ? err.message : 'Xatolik yuz berdi')
                            );
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Rad etish
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}

            {car.status === 'rejected' && (
              <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
                Ushbu e&apos;lon rad etilgan{car.rejection_reason ? `: ${car.rejection_reason}` : ''}
              </div>
            )}

            {car.status === 'archived' && (
              <div className="mb-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Ushbu e&apos;lon arxivlangan
              </div>
            )}

            {car.status === 'sold' && (
              <div className="mb-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                Ushbu avtomobil sotilgan
              </div>
            )}

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {title}{car.trim ? ` ${car.trim}` : ''}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {car.city} <span aria-hidden="true">·</span> {formatMileage(car.mileage)}{' '}
              <span aria-hidden="true">·</span> {car.transmission}
            </p>

            <div className="mt-5 border-y border-slate-100 dark:border-slate-800 py-4">
              <p className="font-display text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {formatPrice(car.price, car.currency)}
              </p>
              <p className="mt-1 text-sm tabular-nums text-slate-500 dark:text-slate-400">
                {formatSecondaryPrice(car.price, car.currency)}
              </p>

              {(car.negotiable || car.exchange_possible || car.credit_available) && (
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                  {car.negotiable && (
                    <span className="text-amber-700 dark:text-amber-400">
                      ✓ Kelishiladi
                    </span>
                  )}
                  {car.exchange_possible && (
                    <span className="text-slate-700 dark:text-slate-300">
                      ✓ Almashtirish mumkin
                    </span>
                  )}
                  {car.credit_available && (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      ✓ Kredit / Lizing mavjud
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Seller Info */}
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {car.seller_type || 'Sotuvchi'}
                  </p>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {car.seller_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {car.city}
                    {car.viewing_hours ? ` · ${car.viewing_hours}` : ''}
                  </p>
                </div>
                {car.is_verified && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-4 w-4" />
                    Tasdiqlangan
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                <Button asChild variant="amber" size="lg" className="w-full">
                  <a href={`tel:${sanitizePhoneDigits(car.phone)}`}>
                    <Phone className="h-4 w-4" />
                    Qo&apos;ng&apos;iroq qilish ({formatUzPhone(car.phone)})
                  </a>
                </Button>

                <div className="grid grid-cols-2 gap-2.5">
                  {car.telegram ? (
                    <Button asChild variant="outline" className="w-full">
                      <a
                        href={getTelegramHref(car.telegram)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Send className="h-4 w-4 text-sky-500" />
                        Telegram
                      </a>
                    </Button>
                  ) : (
                    <Button variant="outline" disabled className="w-full">
                      <Send className="h-4 w-4" />
                      Telegram yo&apos;q
                    </Button>
                  )}

                  <Button asChild variant="outline" className="w-full">
                    <a
                      href={getWhatsAppHref(car.phone, title)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                      WhatsApp
                    </a>
                  </Button>
                </div>
              </div>
            </div>

            {/* Utility Actions */}
            <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => void toggleFavorite(car.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Heart className={`h-4 w-4 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                {isFav ? 'Saqlangan' : 'Saqlash'}
              </button>

              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                Ulashish
              </button>

              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Flag className="h-4 w-4" />
                Shikoyat qilish
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <p className="font-semibold text-slate-900 dark:text-white mb-1">
              Xavfsizlik eslatmasi
            </p>
            Mashinani shaxsan ko&apos;rmasdan va hujjatlarini tekshirmasdan oldindan zaklad yoki pul o&apos;tkazmang.{' '}
            <Link to="/xavfsizlik" className="font-semibold text-amber-600 dark:text-amber-400 hover:underline">
              Batafsil maslahatlar
            </Link>
          </div>
        </aside>
      </div>

      {/* Similar Cars */}
      {similarCars.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-6">
            O&apos;xshash avtomobillar
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similarCars.map((sim) => (
              <CarCard key={sim.id} car={sim} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Zoom Dialog */}
      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-4xl p-2 sm:p-4 bg-slate-950 border-slate-800 text-white">
          <DialogHeader className="sr-only">
            <DialogTitle>{title} suratlari</DialogTitle>
            <DialogDescription>Kattalashtirilgan surat ko&apos;rinishi</DialogDescription>
          </DialogHeader>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-900">
            <CarImage src={currentImg?.url} alt={title} className="object-contain" />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Oldingi surat"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Keyingi surat"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>E&apos;lon bo&apos;yicha shikoyat yuborish</DialogTitle>
            <DialogDescription>
              Agar narx noto&apos;g&apos;ri bo&apos;lsa yoki firibgarlik alomatini sezsangiz, bizga xabar bering.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="space-y-4">
            <div>
              <label htmlFor="report-reason" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Shikoyat sababi
              </label>
              <Select
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="report-details" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Qo&apos;shimcha izoh (ixtiyoriy)
              </label>
              <Textarea
                id="report-details"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Vaziyatni qisqacha tushuntiring..."
              />
            </div>
            {reportError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">{reportError}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                Bekor qilish
              </Button>
              <Button type="submit" variant="destructive" disabled={submittingReport}>
                {submittingReport ? 'Yuborilmoqda...' : 'Shikoyat yuborish'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
