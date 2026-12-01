import type { GasEquipmentType, SellerType } from '../types/car';

export const TRIM_PRESETS = [
  '1-pozitsiya',
  '2-pozitsiya',
  '3-pozitsiya',
  '4-pozitsiya',
  'LTZ',
  'Premier',
  'Elegance',
  'Style',
  'Comfort',
  'Prestige',
  'Flagship',
  'GT-Line',
] as const;

export const ENGINE_VOLUME_PRESETS = [
  '1.2 L',
  '1.4 L',
  '1.5 L',
  '1.6 L',
  '1.8 L',
  '2.0 L',
  '2.4 L',
  '2.5 L',
  '3.0 L',
  '3.5 L',
  '4.0+ L',
  'Elektr',
] as const;

export const GAS_EQUIPMENT_OPTIONS: GasEquipmentType[] = [
  "Gaz o'rnatilmagan",
  'Metan (4-avlod)',
  'Metan (3-avlod)',
  'Propan',
];

export const COLOR_SWATCHES: Record<string, string> = {
  Oq: '#F8FAFC',
  Qora: '#0F172A',
  Kumush: '#CBD5E1',
  Kulrang: '#64748B',
  "To'q ko'k": '#1E3A8A',
  Qizil: '#DC2626',
  Yashil: '#15803D',
  Jigarrang: '#78350F',
};

export interface BodyInspectionZone {
  id: string;
  label: string;
  shortLabel: string;
}

export const BODY_INSPECTION_ZONES: BodyInspectionZone[] = [
  { id: 'front_bumper', label: 'Old bamper', shortLabel: 'Old bamper' },
  { id: 'hood', label: 'Kapot', shortLabel: 'Kapot' },
  { id: 'left_front_fender', label: 'Old chap qanot', shortLabel: 'Old chap' },
  { id: 'right_front_fender', label: "Old o'ng qanot", shortLabel: "Old o'ng" },
  { id: 'left_doors', label: 'Chap eshiklar', shortLabel: 'Chap eshik' },
  { id: 'right_doors', label: "O'ng eshiklar", shortLabel: "O'ng eshik" },
  { id: 'roof', label: 'Tom (krisha)', shortLabel: 'Tom' },
  { id: 'left_rear_fender', label: 'Orqa chap qanot', shortLabel: 'Orqa chap' },
  { id: 'right_rear_fender', label: "Orqa o'ng qanot", shortLabel: "Orqa o'ng" },
  { id: 'trunk', label: 'Bagaj va orqa bamper', shortLabel: 'Bagaj' },
];

export interface FeatureCategory {
  title: string;
  items: string[];
}

export const CAR_FEATURE_CATEGORIES: FeatureCategory[] = [
  {
    title: 'Xavfsizlik tizimlari',
    items: [
      'ABS tormoz',
      'ESP barqarorlik',
      'Xavfsizlik yostiqchalari',
      'Orqa kamera',
      '360° kamera',
      'Parktronik',
    ],
  },
  {
    title: 'Salon va qulaylik',
    items: [
      'Konditsioner',
      'Klimat-kontrol',
      'Kruiz-kontrol',
      "O'rindiq isitish",
      'Panoramali tom / Lyuk',
      'Start-Stop tugmasi',
    ],
  },
  {
    title: "Multimedia va tashqi ko'rinish",
    items: [
      'CarPlay / Android Auto',
      'Sensor ekran',
      'LED / Ksenon faralar',
      'Yengil qotishma disklar',
      'Tonirovka ruxsatnomasi',
      'Video registrator',
    ],
  },
];

export const MAINTENANCE_TAGS = [
  'Moy va filtrlar almashtirilgan',
  'Yangi shinalar',
  "Xodovoy to'liq soz",
  'Akkumulyator yangi',
  "Texnik ko'rikdan o'tgan",
  'Servis daftarchasi bor',
] as const;

export const PHOTO_SHOT_GUIDE = [
  { id: 'front_34', label: 'Oldindan 3/4' },
  { id: 'side', label: 'Yon tomon' },
  { id: 'rear', label: 'Orqa tomon' },
  { id: 'interior', label: 'Salon va rul' },
  { id: 'odometer', label: 'Spidometr / Probeg' },
  { id: 'engine_trunk', label: 'Dvigatel / Bagaj' },
] as const;

export const PHOTO_ANGLE_LABELS = [
  "Old ko'rinish",
  'Yon tomon',
  "Orqa ko'rinish",
  'Salon va rul',
  'Panel / Spidometr',
  'Dvigatel',
  'Bagaj',
  'Boshqa',
] as const;

export const SELLER_TYPES: SellerType[] = ['Jismoniy shaxs', 'Avtosalon / Diler'];

export const VIEWING_HOURS_OPTIONS = [
  'Har kuni 09:00 – 21:00',
  'Ish kunlari 18:00 dan keyin',
  'Dam olish kunlari istalgan vaqt',
  'Oldindan kelishuv asosida',
] as const;

export const QUICK_DESCRIPTION_SNIPPETS = [
  'Uydan-ishga ehtiyotlab minilgan.',
  "Xohlagan usta yoki avtoservisda tekshirtirish mumkin.",
  "Hujjatlari to'liq tayyor, darhol notarius orqali rasmiylashtiriladi.",
  "Shinalar va akkumulyator holati a'lo darajada.",
] as const;
