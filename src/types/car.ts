export type Currency = 'UZS' | 'USD';

export type ListingStatus = 'pending' | 'active' | 'sold' | 'rejected' | 'archived';

export type UserRole = 'user' | 'moderator' | 'admin';

export type FuelType = 'Benzin' | 'Dizel' | 'Gaz/Metan' | 'Gibrid' | 'Elektr';

export type TransmissionType = 'Mexanika' | 'Avtomat';

export type BodyType =
  | 'Sedan'
  | 'SUV'
  | 'Krossover'
  | 'Krossover / SUV'
  | 'Xetchbek'
  | 'Universal'
  | 'Kupe'
  | 'Kabriolet'
  | 'Miniven'
  | 'Pikap';

export type DriveType = 'Old' | 'Orqa' | "To'liq (AWD)";

export type PaintCondition =
  | "Toza (bo'yalmagan)"
  | "Qisman bo'yalgan (kosmetik)"
  | "To'liq bo'yalgan";

export type GasEquipmentType =
  | "Gaz o'rnatilmagan"
  | 'Metan (4-avlod)'
  | 'Metan (3-avlod)'
  | 'Propan';

export type SellerType = 'Jismoniy shaxs' | 'Avtosalon / Diler';

export type BodyZoneStatus = 'clean' | 'painted' | 'replaced';

export type PaintInspectionMap = Record<string, BodyZoneStatus>;

export interface CarImage {
  id: string;
  car_id: string;
  url: string;
  position: number;
  is_cover: boolean;
  angle_label?: string;
}

export interface DraftImageItem {
  id: string;
  url: string;
  is_cover: boolean;
  angle_label?: string;
  size_kb?: number;
}

export interface UserProfile {
  id: string;
  email?: string;
  full_name: string;
  phone: string;
  city: string;
  avatar_url?: string | null;
  email_verified?: boolean;
  is_demo?: boolean;
  created_at: string;
  roles: UserRole[];
}

export interface RegistrationResult {
  user: UserProfile | null;
  requiresEmailVerification: boolean;
  email: string;
  verificationCode?: string;
  verificationToken?: string;
}

export interface PasswordResetRequestResult {
  email: string;
  cooldownSeconds: number;
  previewCode?: string;
  previewToken?: string;
}

export interface CarListing {
  id: string;
  user_id: string;
  seller_name: string;
  brand: string;
  model: string;
  trim?: string;
  year: number;
  price: number;
  currency: Currency;
  negotiable: boolean;
  exchange_possible: boolean;
  credit_available: boolean;
  mileage: number;
  fuel: FuelType;
  transmission: TransmissionType;
  body_type: BodyType;
  engine_volume: string;
  engine_power?: number | null;
  gas_equipment?: GasEquipmentType;
  drive_type: DriveType;
  color: string;
  paint_condition: PaintCondition;
  paint_details?: PaintInspectionMap;
  owners_count: number;
  vin?: string;
  features?: string[];
  maintenance_notes?: string[];
  deal_notes?: string;
  seller_type?: SellerType;
  viewing_hours?: string;
  description: string;
  city: string;
  phone: string;
  telegram: string;
  status: ListingStatus;
  rejection_reason?: string | null;
  is_featured: boolean;
  is_verified?: boolean;
  is_demo?: boolean;
  views_count: number;
  created_at: string;
  images: CarImage[];
}

export interface CarReport {
  id: string;
  car_id: string;
  car_title?: string;
  reporter_id: string | null;
  reporter_name?: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
}

export type SortOption =
  | 'newest'
  | 'cheapest'
  | 'expensive'
  | 'most_viewed'
  | 'lowest_mileage';

export type PublicStatusFilter = 'active' | 'sold' | 'all_public' | 'pending';

export interface CarFilterState {
  query: string;
  brand: string;
  model: string;
  yearMin: string;
  yearMax: string;
  priceMin: string;
  priceMax: string;
  currency: Currency | 'ALL';
  mileageMax: string;
  fuel: string;
  transmission: string;
  bodyType: string;
  engineVolume: string;
  color: string;
  driveType: string;
  city: string;
  status: PublicStatusFilter;
  condition: 'all' | 'new' | 'used';
  isFeatured: boolean;
  isVerified: boolean;
  luxuryOnly: boolean;
  ecoOnly: boolean;
  sort: SortOption;
}

export interface MarketplaceStats {
  totalListings: number;
  activeListings: number;
  soldListings: number;
  registeredUsers: number;
  verifiedListings: number;
}

export interface SellDraft {
  step: number;
  editingCarId?: string;
  brand: string;
  model: string;
  trim: string;
  year: number;
  body_type: BodyType;
  vin: string;
  mileage: number;
  fuel: FuelType;
  transmission: TransmissionType;
  engine_volume: string;
  engine_power: string;
  gas_equipment: GasEquipmentType;
  drive_type: DriveType;
  color: string;
  paint_condition: PaintCondition;
  paint_details: PaintInspectionMap;
  owners_count: number;
  features: string[];
  maintenance_notes: string[];
  images: DraftImageItem[];
  price: string;
  currency: Currency;
  negotiable: boolean;
  exchange_possible: boolean;
  credit_available: boolean;
  deal_notes: string;
  description: string;
  city: string;
  phone: string;
  telegram: string;
  seller_type: SellerType;
  viewing_hours: string;
}
