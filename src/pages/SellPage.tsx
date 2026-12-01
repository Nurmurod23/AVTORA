import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { SeoHead } from '../components/SeoHead';
import { SellLiveSidebar } from '../components/sell/SellLiveSidebar';
import { Step1Identity } from '../components/sell/Step1Identity';
import { Step2SpecsAndFeatures } from '../components/sell/Step2SpecsAndFeatures';
import { Step3PhotoStudio } from '../components/sell/Step3PhotoStudio';
import { Step4PricingAndContact } from '../components/sell/Step4PricingAndContact';
import { Step5BuyerPreview } from '../components/sell/Step5BuyerPreview';
import { Button } from '../components/ui/button';
import { useApp } from '../context/AppContext';
import { CURRENT_YEAR } from '../data/constants';
import { VIEWING_HOURS_OPTIONS } from '../data/sellOptions';
import { uploadCarPhoto } from '../services/marketplaceService';
import type { SellDraft } from '../types/car';
import { compressImageFile } from '../utils/imageCompression';
import {
  sellStep1Schema,
  sellStep2Schema,
  sellStep3Schema,
  sellStep4Schema,
} from '../utils/validation';

const DRAFT_KEY = 'avtora_sell_draft_v2';

const STEP_LABELS = [
  'Asosiy ma‘lumot',
  'Texnik holat',
  'Suratlar',
  'Narx va aloqa',
  'Tekshirish',
];

const SAMPLE_LOCAL_PHOTOS = [
  '/src/assets/images/car_sedan_silver_1795957635046.jpg',
  '/src/assets/images/car_sedan_black_1795957632604.jpg',
  '/src/assets/images/car_suv_white_1795957633862.jpg',
];

function getDefaultDraft(userPhone = '', userCity = 'Toshkent'): SellDraft {
  return {
    step: 1,
    brand: 'Chevrolet',
    model: '',
    trim: '',
    year: CURRENT_YEAR - 2,
    body_type: 'Sedan',
    vin: '',
    mileage: 25000,
    fuel: 'Benzin',
    transmission: 'Avtomat',
    engine_volume: '1.5 L',
    engine_power: '',
    gas_equipment: "Gaz o'rnatilmagan",
    drive_type: 'Old',
    color: 'Oq',
    paint_condition: "Toza (bo'yalmagan)",
    paint_details: {},
    owners_count: 1,
    features: [],
    maintenance_notes: [],
    images: [],
    price: '',
    currency: 'UZS',
    negotiable: true,
    exchange_possible: false,
    credit_available: false,
    deal_notes: '',
    description: '',
    city: userCity || 'Toshkent',
    phone: userPhone || '+998',
    telegram: '',
    seller_type: 'Jismoniy shaxs',
    viewing_hours: VIEWING_HOURS_OPTIONS[0],
  };
}

export function SellPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editCarId = searchParams.get('edit');
  const { cars, user, saveCarListing } = useApp();

  const [draft, setDraft] = useState<SellDraft>(() => {
    const fallback = getDefaultDraft(user?.phone, user?.city);
    if (typeof window !== 'undefined' && !editCarId) {
      try {
        const raw = localStorage.getItem(DRAFT_KEY) || localStorage.getItem('avtora_sell_draft_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SellDraft>;
          return {
            ...fallback,
            ...parsed,
            step:
              typeof parsed.step === 'number' && parsed.step >= 1 && parsed.step <= 5
                ? parsed.step
                : 1,
            paint_details:
              parsed.paint_details && typeof parsed.paint_details === 'object'
                ? parsed.paint_details
                : {},
            features: Array.isArray(parsed.features) ? parsed.features : [],
            maintenance_notes: Array.isArray(parsed.maintenance_notes)
              ? parsed.maintenance_notes
              : [],
            images: Array.isArray(parsed.images) ? parsed.images : [],
          };
        }
      } catch {
        // ignore parse errors
      }
    }
    return fallback;
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Load existing car when editing
  useEffect(() => {
    if (!editCarId) return;
    const target = cars.find((c) => c.id === editCarId);
    if (target) {
      setDraft({
        ...getDefaultDraft(user?.phone, user?.city),
        step: 1,
        editingCarId: target.id,
        brand: target.brand,
        model: target.model,
        trim: target.trim || '',
        year: target.year,
        body_type:
          target.body_type === 'Krossover / SUV' ? 'Krossover' : target.body_type,
        vin: target.vin || '',
        mileage: target.mileage,
        fuel: target.fuel,
        transmission: target.transmission,
        engine_volume: target.engine_volume,
        engine_power: target.engine_power ? String(target.engine_power) : '',
        gas_equipment: target.gas_equipment || "Gaz o'rnatilmagan",
        drive_type: target.drive_type,
        color: target.color,
        paint_condition: target.paint_condition,
        paint_details: target.paint_details || {},
        owners_count: target.owners_count,
        features: target.features || [],
        maintenance_notes: target.maintenance_notes || [],
        images: target.images.map((i) => ({
          id: i.id,
          url: i.url,
          is_cover: i.is_cover,
          angle_label: i.angle_label,
        })),
        price: String(target.price),
        currency: target.currency,
        negotiable: target.negotiable,
        exchange_possible: target.exchange_possible,
        credit_available: target.credit_available,
        deal_notes: target.deal_notes || '',
        description: target.description,
        city: target.city,
        phone: target.phone,
        telegram: target.telegram,
        seller_type: target.seller_type || 'Jismoniy shaxs',
        viewing_hours: target.viewing_hours || VIEWING_HOURS_OPTIONS[0],
      });
    }
  }, [editCarId, cars, user?.phone, user?.city]);

  // Pre-fill user phone/city if empty
  useEffect(() => {
    if (user && !editCarId) {
      setDraft((prev) => ({
        ...prev,
        phone: prev.phone === '+998' || !prev.phone ? user.phone || '+998' : prev.phone,
        city: prev.city || user.city || 'Toshkent',
      }));
    }
  }, [user, editCarId]);

  // Auto-save draft
  useEffect(() => {
    if (editCarId) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore quota errors
    }
  }, [draft, editCarId]);

  const updateField = <K extends keyof SellDraft>(key: K, value: SellDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const validateStep = (step: number, showToast = true): boolean => {
    let result;
    if (step === 1) {
      result = sellStep1Schema.safeParse({
        brand: draft.brand,
        model: draft.model,
        trim: draft.trim,
        year: draft.year,
        body_type: draft.body_type,
        vin: draft.vin,
      });
    } else if (step === 2) {
      result = sellStep2Schema.safeParse({
        mileage: draft.mileage,
        fuel: draft.fuel,
        transmission: draft.transmission,
        engine_volume: draft.engine_volume,
        engine_power: draft.engine_power,
        gas_equipment: draft.gas_equipment,
        drive_type: draft.drive_type,
        color: draft.color,
        paint_condition: draft.paint_condition,
        owners_count: draft.owners_count,
      });
    } else if (step === 3) {
      result = sellStep3Schema.safeParse({ images: draft.images });
    } else if (step === 4) {
      result = sellStep4Schema.safeParse({
        price: draft.price,
        currency: draft.currency,
        negotiable: draft.negotiable,
        exchange_possible: draft.exchange_possible,
        credit_available: draft.credit_available,
        deal_notes: draft.deal_notes,
        description: draft.description,
        city: draft.city,
        phone: draft.phone,
        telegram: draft.telegram,
        seller_type: draft.seller_type,
        viewing_hours: draft.viewing_hours,
      });
    } else {
      return true;
    }

    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = String(issue.path[0] || 'form');
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      if (showToast) {
        toast.error(result.error.issues[0]?.message || "Iltimos, maydonlarni to'ldiring");
      }
      return false;
    }
    setErrors({});
    return true;
  };

  const handleNext = () => {
    if (!validateStep(draft.step)) return;
    setDraft((prev) => ({ ...prev, step: Math.min(5, prev.step + 1) }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setDraft((prev) => ({ ...prev, step: Math.max(1, prev.step - 1) }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToStep = (targetStep: number) => {
    if (targetStep === draft.step) return;
    if (targetStep < draft.step) {
      setErrors({});
      setDraft((prev) => ({ ...prev, step: targetStep }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    for (let s = draft.step; s < targetStep; s++) {
      if (!validateStep(s)) {
        setDraft((prev) => ({ ...prev, step: s }));
        return;
      }
    }
    setDraft((prev) => ({ ...prev, step: targetStep }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem('avtora_sell_draft_v1');
    setErrors({});
    setSubmitError(null);
    setDraft(getDefaultDraft(user?.phone, user?.city));
    toast.info('Qoralama tozalandi');
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 15 - draft.images.length;
    if (remainingSlots <= 0) {
      toast.error('Maksimal 15 ta surat yuklash mumkin');
      return;
    }
    const selected = Array.from(files).slice(0, remainingSlots);
    setCompressing(true);
    try {
      const uploaded: SellDraft['images'] = [];
      for (const file of selected) {
        const isImage =
          file.type.startsWith('image/') ||
          /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name);
        if (!isImage) continue;
        const { dataUrl, blob } = await compressImageFile(file);
        const url = await uploadCarPhoto(user?.id || 'guest', blob, dataUrl);
        uploaded.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url,
          is_cover: false,
          size_kb: Math.max(1, Math.round(blob.size / 1024)),
        });
      }
      if (uploaded.length === 0) {
        toast.error('Faqat rasm fayllarini (JPG, PNG, WEBP) yuklash mumkin');
        return;
      }
      setDraft((prev) => {
        const merged = [...prev.images, ...uploaded];
        if (merged.length > 0 && !merged.some((i) => i.is_cover)) {
          merged[0].is_cover = true;
        }
        return { ...prev, images: merged };
      });
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.images;
        return copy;
      });
      toast.success(`${uploaded.length} ta surat siqildi va yuklandi`);
    } catch {
      toast.error('Suratlarni qayta ishlashda xatolik yuz berdi');
    } finally {
      setCompressing(false);
    }
  };

  const addSamplePhoto = () => {
    if (draft.images.length >= 15) return;
    const url = SAMPLE_LOCAL_PHOTOS[draft.images.length % SAMPLE_LOCAL_PHOTOS.length];
    setDraft((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          id: `sample-${Date.now()}-${prev.images.length}`,
          url,
          is_cover: prev.images.length === 0,
        },
      ],
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.images;
      return copy;
    });
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.images.length) return;
    setDraft((prev) => {
      const copy = [...prev.images];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, images: copy };
    });
  };

  const setCoverImage = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.map((img) => ({ ...img, is_cover: img.id === id })),
    }));
  };

  const updateImageAngle = (id: string, angleLabel: string) => {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.map((img) =>
        img.id === id ? { ...img, angle_label: angleLabel || undefined } : img
      ),
    }));
  };

  const removeImage = (id: string) => {
    setDraft((prev) => {
      const filtered = prev.images.filter((img) => img.id !== id);
      if (filtered.length > 0 && !filtered.some((i) => i.is_cover)) {
        filtered[0].is_cover = true;
      }
      return { ...prev, images: filtered };
    });
  };

  const handlePublish = async () => {
    setSubmitError(null);
    if (!user) {
      toast.info("E'lonni joylash uchun avval hisobingizga kiring");
      navigate('/kirish?next=/sotish');
      return;
    }

    for (const s of [1, 2, 3, 4]) {
      if (!validateStep(s)) {
        setDraft((prev) => ({ ...prev, step: s }));
        return;
      }
    }

    setSubmitting(true);
    try {
      const normalizedTelegram = draft.telegram
        .trim()
        .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
        .replace(/^t\.me\//i, '')
        .replace(/^@/, '');

      const parsedPower = draft.engine_power.trim() ? Number(draft.engine_power.trim()) : null;

      const saved = await saveCarListing({
        id: draft.editingCarId,
        user_id: user.id,
        seller_name: user.full_name || user.email?.split('@')[0] || 'Sotuvchi',
        brand: draft.brand.trim(),
        model: draft.model.trim(),
        trim: draft.trim.trim() || undefined,
        year: Number(draft.year),
        price: Number(draft.price),
        currency: draft.currency,
        negotiable: draft.negotiable,
        exchange_possible: draft.exchange_possible,
        credit_available: draft.credit_available,
        mileage: Number(draft.mileage),
        fuel: draft.fuel,
        transmission: draft.transmission,
        body_type: draft.body_type,
        engine_volume: draft.engine_volume.trim(),
        engine_power: parsedPower,
        gas_equipment: draft.gas_equipment,
        drive_type: draft.drive_type,
        color: draft.color,
        paint_condition: draft.paint_condition,
        paint_details: draft.paint_details,
        owners_count: Number(draft.owners_count),
        vin: draft.vin.trim() || undefined,
        features: draft.features,
        maintenance_notes: draft.maintenance_notes,
        deal_notes: draft.deal_notes.trim() || undefined,
        seller_type: draft.seller_type,
        viewing_hours: draft.viewing_hours,
        description: draft.description.trim(),
        city: draft.city,
        phone: draft.phone.trim(),
        telegram: normalizedTelegram,
        status: 'pending',
        is_featured: false,
        is_verified: false,
        images: draft.images.map(({ id, url, is_cover, angle_label }) => ({
          id,
          url,
          is_cover,
          angle_label,
        })),
      });

      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem('avtora_sell_draft_v1');
      toast.success(
        draft.editingCarId
          ? "E'lon yangilandi va admin tekshiruviga yuborildi!"
          : "E'loningiz yuborildi! Admin tasdiqlaganidan so'ng saytda ko'rinadi."
      );
      navigate(`/mashina/${saved.id}`);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "E'lonni saqlashda xatolik yuz berdi";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={
          draft.editingCarId
            ? "E'lonni tahrirlash — Avtora"
            : "Mashina sotish — E'lon joylash | Avtora"
        }
        description="Avtora platformasida batafsil inspeksiya, bozor narxi tahlili va qulay bosqichlar bilan avtomobilingizni tez soting."
      />

      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {draft.editingCarId ? "E'lonni tahrirlash" : 'Mashina sotish'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Qoralamalar avtomatik saqlanadi — har bir bosqich xaridorda to&apos;liq ishonch uyg&apos;otadi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!draft.editingCarId && (
            <Button type="button" variant="outline" size="sm" onClick={handleResetDraft}>
              <RotateCcw className="h-3.5 w-3.5" />
              Qoralamani tozalash
            </Button>
          )}
          <span className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
            {draft.step} / 5-qadam
          </span>
        </div>
      </div>

      {/* Interactive Progress Bar */}
      <div className="mb-8">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-300"
            style={{ width: `${(draft.step / 5) * 100}%` }}
          />
        </div>
        <div className="mt-3 hidden sm:grid grid-cols-5 gap-2">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const done = stepNum < draft.step;
            const active = stepNum === draft.step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleJumpToStep(stepNum)}
                className={`text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-white font-bold'
                    : done
                      ? 'text-emerald-700 dark:text-emerald-400 hover:underline'
                      : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {stepNum}. {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-xs">
          {draft.step === 1 && (
            <Step1Identity draft={draft} errors={errors} onUpdateField={updateField} />
          )}

          {draft.step === 2 && (
            <Step2SpecsAndFeatures draft={draft} errors={errors} onUpdateField={updateField} />
          )}

          {draft.step === 3 && (
            <Step3PhotoStudio
              images={draft.images}
              compressing={compressing}
              dragActive={dragActive}
              error={errors.images}
              onSetDragActive={setDragActive}
              onFilesSelected={(files) => void handleFilesSelected(files)}
              onAddSamplePhoto={addSamplePhoto}
              onMoveImage={moveImage}
              onSetCoverImage={setCoverImage}
              onUpdateImageAngle={updateImageAngle}
              onRemoveImage={removeImage}
            />
          )}

          {draft.step === 4 && (
            <Step4PricingAndContact
              draft={draft}
              cars={cars}
              errors={errors}
              onUpdateField={updateField}
            />
          )}

          {draft.step === 5 && (
            <Step5BuyerPreview
              draft={draft}
              user={user}
              submitError={submitError}
              onJumpToStep={handleJumpToStep}
            />
          )}

          {/* Navigation Footer */}
          <div className="mt-8 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-6">
            {draft.step > 1 ? (
              <Button type="button" variant="outline" onClick={handleBack} className="w-full sm:w-auto">
                <ArrowLeft className="h-4 w-4" />
                Orqaga
              </Button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {draft.step < 5 ? (
              <Button type="button" variant="amber" onClick={handleNext} className="w-full sm:w-auto">
                Keyingi qadam
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="amber"
                size="lg"
                disabled={submitting}
                onClick={() => void handlePublish()}
                className="w-full sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Yuborilmoqda...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    {draft.editingCarId
                      ? "O'zgarishlarni tekshiruvga yuborish"
                      : 'Tekshiruvga yuborish'}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Desktop Live Sidebar Preview */}
        <div className="lg:col-span-4 min-w-0">
          <SellLiveSidebar draft={draft} onJumpToStep={handleJumpToStep} />
        </div>
      </div>
    </div>
  );
}
