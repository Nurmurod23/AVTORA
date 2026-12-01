import { USD_TO_UZS_RATE } from '../data/constants';
import type { Currency } from '../types/car';

export function formatNumberWithSpaces(value: number): string {
  const rounded = Math.round(value);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatPrice(price: number, currency: Currency): string {
  const formatted = formatNumberWithSpaces(price);
  return currency === 'USD' ? `$${formatted}` : `${formatted} so'm`;
}

export function toUzsEquivalent(price: number, currency: Currency): number {
  return currency === 'USD' ? Math.round(price * USD_TO_UZS_RATE) : price;
}

export function formatSecondaryPrice(price: number, currency: Currency): string {
  if (currency === 'USD') {
    const uzs = Math.round(price * USD_TO_UZS_RATE);
    return `≈ ${formatNumberWithSpaces(uzs)} so'm`;
  }
  const usd = Math.round(price / USD_TO_UZS_RATE);
  return `≈ $${formatNumberWithSpaces(usd)}`;
}

export function formatMileage(km: number): string {
  if (km <= 0) {
    return 'Yangi (0 km)';
  }
  return `${formatNumberWithSpaces(km)} km`;
}

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

export function formatUzDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
}

export function sanitizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function formatUzPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('998')) {
    return `+998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
  }
  if (digits.length === 9) {
    return `+998 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
  }
  return phone;
}

export function getTelegramHref(username: string): string {
  const clean = username.replace(/^@/, '').trim();
  return `https://t.me/${encodeURIComponent(clean)}`;
}

export function getWhatsAppHref(phone: string, carTitle: string): string {
  const digits = phone.replace(/\D/g, '');
  const full = digits.startsWith('998') ? digits : `998${digits}`;
  const text = encodeURIComponent(`Assalomu alaykum! Avtora platformasidagi "${carTitle}" e'loni bo'yicha yozayapman.`);
  return `https://wa.me/${full}?text=${text}`;
}
