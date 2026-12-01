import type {
  BodyType,
  DriveType,
  FuelType,
  PaintCondition,
  TransmissionType,
} from '../types/car.ts';

export const USD_TO_UZS_RATE = 12850;

export const UZBEKISTAN_REGIONS = [
  'Toshkent',
  'Samarqand',
  'Buxoro',
  'Andijon',
  "Farg'ona",
  'Namangan',
  'Qarshi',
  'Nukus',
  'Urganch',
  'Toshkent viloyati',
  'Navoiy',
  'Jizzax',
  'Sirdaryo',
  'Surxondaryo',
] as const;

export const NEARBY_REGIONS_QUICK = [
  'Toshkent',
  'Samarqand',
  'Buxoro',
  'Andijon',
  "Farg'ona",
  'Namangan',
  'Qarshi',
  'Nukus',
  'Urganch',
] as const;

export interface BrandDefinition {
  name: string;
  country: string;
  shortMark: string;
  popularModels: string[];
}

export const POPULAR_BRANDS: BrandDefinition[] = [
  {
    name: 'Chevrolet',
    country: 'O‘zbekiston / AQSH',
    shortMark: 'CH',
    popularModels: ['Gentra', 'Cobalt', 'Malibu 2', 'Tracker 2', 'Onix', 'Spark', 'Nexia 3', 'Equinox', 'Tahoe'],
  },
  {
    name: 'BMW',
    country: 'Germaniya',
    shortMark: 'BM',
    popularModels: ['320i', '520i', '530i', 'X5', 'X6', 'X7', 'M4', 'i4 eDrive40'],
  },
  {
    name: 'Mercedes-Benz',
    country: 'Germaniya',
    shortMark: 'MB',
    popularModels: ['E 200', 'C 200', 'S 500', 'GLE 450', 'G 63 AMG', 'CLE 300', 'EQE 350'],
  },
  {
    name: 'Toyota',
    country: 'Yaponiya',
    shortMark: 'TY',
    popularModels: ['Camry', 'Corolla', 'RAV4', 'Land Cruiser Prado', 'Land Cruiser 300', 'Hilux', 'Tundra', 'Sienna'],
  },
  {
    name: 'Hyundai',
    country: 'Janubiy Koreya',
    shortMark: 'HY',
    popularModels: ['Sonata', 'Elantra', 'Tucson', 'Santa Fe', 'Palisade', 'Ioniq 5', 'Staria'],
  },
  {
    name: 'Kia',
    country: 'Janubiy Koreya',
    shortMark: 'KI',
    popularModels: ['K5', 'K8', 'Sportage', 'Sorento', 'Seltos', 'Carnival', 'EV6', 'Stinger'],
  },
  {
    name: 'BYD',
    country: 'Xitoy',
    shortMark: 'BY',
    popularModels: ['Song Plus DM-i', 'Chazor DM-i', 'Han EV', 'Yuan Plus', 'Seagull', 'Seal', 'Tang EV'],
  },
  {
    name: 'Tesla',
    country: 'AQSH',
    shortMark: 'TS',
    popularModels: ['Model 3', 'Model Y', 'Model S', 'Model X'],
  },
  {
    name: 'Audi',
    country: 'Germaniya',
    shortMark: 'AU',
    popularModels: ['A4', 'A6', 'A5 Coupe', 'Q5', 'Q7', 'Q8', 'e-tron GT'],
  },
  {
    name: 'Lexus',
    country: 'Yaponiya',
    shortMark: 'LX',
    popularModels: ['ES 250', 'ES 300h', 'RX 350', 'RX 500h', 'LX 600', 'NX 350h', 'LC 500'],
  },
  {
    name: 'Volkswagen',
    country: 'Germaniya',
    shortMark: 'VW',
    popularModels: ['Passat', 'Golf', 'Tiguan', 'Touareg', 'ID.4', 'ID.6', 'Amarok', 'Multivan'],
  },
  {
    name: 'Honda',
    country: 'Yaponiya',
    shortMark: 'HN',
    popularModels: ['Accord', 'Civic', 'CR-V', 'CR-V Hybrid', 'Pilot', 'Odyssey'],
  },
  {
    name: 'Chery',
    country: 'Xitoy',
    shortMark: 'CR',
    popularModels: ['Tiggo 7 Pro Max', 'Tiggo 8 Pro Max', 'Arrizo 6 Pro', 'Tiggo 4 Pro'],
  },
  {
    name: 'Daewoo',
    country: 'O‘zbekiston / Koreya',
    shortMark: 'DW',
    popularModels: ['Nexia 3', 'Matiz', 'Damas', 'Lacetti'],
  },
  {
    name: 'Lada',
    country: 'Rossiya',
    shortMark: 'LD',
    popularModels: ['Vesta SW Cross', 'Granta', 'Niva Legend', 'Largus'],
  },
];

export const HOMEPAGE_POPULAR_BRANDS = POPULAR_BRANDS.slice(0, 12);

export const LUXURY_BRANDS = ['Mercedes-Benz', 'BMW', 'Lexus', 'Audi', 'Tesla'] as const;
export const LUXURY_PRICE_THRESHOLD_UZS = 520_000_000;

export const FUEL_TYPES: FuelType[] = ['Benzin', 'Gaz/Metan', 'Gibrid', 'Elektr', 'Dizel'];

export const TRANSMISSION_TYPES: TransmissionType[] = ['Avtomat', 'Mexanika'];

export const BODY_TYPES: BodyType[] = [
  'Sedan',
  'SUV',
  'Krossover',
  'Xetchbek',
  'Kupe',
  'Kabriolet',
  'Pikap',
  'Miniven',
  'Universal',
];

export const ENGINE_CAPACITY_OPTIONS = [
  { value: '', label: 'Barcha dvigatellar' },
  { value: '1.0-1.5', label: '1.0 – 1.5 L (Tejamkor)' },
  { value: '1.6-2.0', label: '1.6 – 2.0 L (Ommabop)' },
  { value: '2.1-3.0', label: '2.1 – 3.0 L (Kuchli)' },
  { value: '3.0+', label: '3.0+ L (V6 / V8)' },
  { value: 'Elektr', label: 'Faqat Elektr (EV)' },
] as const;

export interface CarCategoryDefinition {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  image: string;
  queryParams: string;
  filterPatch: {
    bodyType?: string;
    fuel?: string;
    luxuryOnly?: boolean;
  };
}

export const CAR_CATEGORIES: CarCategoryDefinition[] = [
  {
    id: 'sedan',
    label: 'Sedanlar',
    shortLabel: 'Sedan',
    description: 'Shahar va safarlar uchun qulay',
    image: '/src/assets/images/car_sedan_black_1795957632604.jpg',
    queryParams: 'bodyType=Sedan',
    filterPatch: { bodyType: 'Sedan' },
  },
  {
    id: 'suv',
    label: "SUV (Yo'ltanlamaslar)",
    shortLabel: 'SUV',
    description: "Keng salon va kuchli o'tuvchanlik",
    image: '/src/assets/images/car_suv_navy_1795957635167.jpg',
    queryParams: 'bodyType=SUV',
    filterPatch: { bodyType: 'SUV' },
  },
  {
    id: 'crossover',
    label: 'Krossoverlar',
    shortLabel: 'Krossover',
    description: 'Zamonaviy shahar krossoverlari',
    image: '/src/assets/images/car_suv_white_1795957633862.jpg',
    queryParams: 'bodyType=Krossover',
    filterPatch: { bodyType: 'Krossover' },
  },
  {
    id: 'hatchback',
    label: 'Xetchbeklar',
    shortLabel: 'Xetchbek',
    description: 'Ixcham, tejamkor va chaqqon',
    image: '/src/assets/images/car_hatchback_blue_city_1795964388889.jpg',
    queryParams: 'bodyType=Xetchbek',
    filterPatch: { bodyType: 'Xetchbek' },
  },
  {
    id: 'coupe',
    label: 'Kupelar',
    shortLabel: 'Kupe',
    description: 'Sport uslubi va dinamika',
    image: '/src/assets/images/car_luxury_coupe_dark_1795964387025.jpg',
    queryParams: 'bodyType=Kupe',
    filterPatch: { bodyType: 'Kupe' },
  },
  {
    id: 'convertible',
    label: 'Kabrioletlar',
    shortLabel: 'Kabriolet',
    description: 'Ochiq tomli eksklyuziv modellar',
    image: '/src/assets/images/car_convertible_red_roadster_1795964388811.jpg',
    queryParams: 'bodyType=Kabriolet',
    filterPatch: { bodyType: 'Kabriolet' },
  },
  {
    id: 'pickup',
    label: 'Pikaplar',
    shortLabel: 'Pikap',
    description: "Yuk va tog' yo'llari uchun kuchli",
    image: '/src/assets/images/car_pickup_silver_offroad_1795964388119.jpg',
    queryParams: 'bodyType=Pikap',
    filterPatch: { bodyType: 'Pikap' },
  },
  {
    id: 'minivan',
    label: 'Minivenlar',
    shortLabel: 'Miniven',
    description: '7–8 o‘rindiqli oilaviy va biznes',
    image: '/src/assets/images/car_minivan_pearl_family_1795964390804.jpg',
    queryParams: 'bodyType=Miniven',
    filterPatch: { bodyType: 'Miniven' },
  },
  {
    id: 'wagon',
    label: 'Universallar (Wagon)',
    shortLabel: 'Universal',
    description: 'Katta yukxona va oilaviy qulaylik',
    image: '/src/assets/images/car_sedan_gray_1795957633545.jpg',
    queryParams: 'bodyType=Universal',
    filterPatch: { bodyType: 'Universal' },
  },
  {
    id: 'electric',
    label: 'Elektromobillar',
    shortLabel: 'Elektr',
    description: '100% elektr quvvatli zamonaviy',
    image: '/src/assets/images/car_ev_white_crossover_1795964385223.jpg',
    queryParams: 'fuel=Elektr',
    filterPatch: { fuel: 'Elektr' },
  },
  {
    id: 'hybrid',
    label: 'Gibrid avtomobillar',
    shortLabel: 'Gibrid',
    description: 'Uzoq masofa va minimal sarf',
    image: '/src/assets/images/car_suv_white_1795957633862.jpg',
    queryParams: 'fuel=Gibrid',
    filterPatch: { fuel: 'Gibrid' },
  },
  {
    id: 'luxury',
    label: 'Lyuks avtomobillar',
    shortLabel: 'Lyuks',
    description: 'Premium va flagman komplektatsiya',
    image: '/src/assets/images/hero_avtora_tashkent_1795957633723.jpg',
    queryParams: 'luxury=1',
    filterPatch: { luxuryOnly: true },
  },
];

export const DRIVE_TYPES: DriveType[] = ['Old', 'Orqa', "To'liq (AWD)"];

export const CAR_COLORS = [
  'Oq',
  'Qora',
  'Kumush',
  'Kulrang',
  "To'q ko'k",
  'Qizil',
  'Yashil',
  'Jigarrang',
] as const;

export const PAINT_CONDITIONS: PaintCondition[] = [
  "Toza (bo'yalmagan)",
  "Qisman bo'yalgan (kosmetik)",
  "To'liq bo'yalgan",
];

export const REPORT_REASONS = [
  "Narx yoki ma'lumot noto'g'ri",
  "Firibgarlik alomatlari bor",
  "Avtomobil allaqachon sotilgan",
  "Telefon raqami ishlamayapti",
  "Soxta yoki begona suratlar",
] as const;

export const CURRENT_YEAR = 2026;
export const CAR_YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => CURRENT_YEAR - i);
