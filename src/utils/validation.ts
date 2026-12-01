import { z } from 'zod';
import { CURRENT_YEAR } from '../data/constants';
import { evaluatePasswordStrength } from './passwordSecurity';

export const uzPhoneRegex = /^(\+?998)?[\s-]?(?:\(\d{2}\)|\d{2})[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/;

export const sellStep1Schema = z.object({
  brand: z.string().trim().min(1, 'Avtomobil brendini tanlang'),
  model: z.string().trim().min(1, 'Model nomini kiriting').max(60, 'Model nomi juda uzun'),
  trim: z.string().trim().max(60, 'Pozitsiya nomi 60 belgidan oshmasligi kerak').optional().default(''),
  year: z.coerce
    .number({ error: 'Ishlab chiqarilgan yilni kiriting' })
    .int()
    .min(1980, 'Yil 1980 dan kichik bo‘lmasligi kerak')
    .max(CURRENT_YEAR, `Yil ${CURRENT_YEAR} dan katta bo‘lmasligi kerak`),
  body_type: z.string().trim().min(1, 'Kuzov turini tanlang'),
  vin: z
    .string()
    .trim()
    .max(20, 'VIN raqam 20 belgidan oshmasligi kerak')
    .refine((val) => val === '' || /^[A-Za-z0-9]{5,20}$/.test(val), {
      message: 'VIN / kuzov raqami faqat lotin harflari va raqamlardan (5–20 belgi) iborat bo‘lsin',
    })
    .optional()
    .default(''),
});

export const sellStep2Schema = z.object({
  mileage: z.coerce
    .number({ error: 'Yurgan masofani raqamda kiriting' })
    .min(0, 'Yurgan masofa manfiy bo‘lishi mumkin emas')
    .max(2000000, 'Yurgan masofani tekshirib ko‘ring'),
  fuel: z.string().trim().min(1, 'Yoqilg‘i turini tanlang'),
  transmission: z.string().trim().min(1, 'Uzatmalar qutisini tanlang'),
  engine_volume: z.string().trim().min(1, 'Dvigatel hajmini kiriting (masalan, 1.5 L)'),
  engine_power: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === null ? '' : String(v).trim()))
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 20 && Number(v) <= 2000), {
      message: 'Ot kuchi 20 dan 2000 gacha bo‘lgan butun son bo‘lishi kerak',
    }),
  gas_equipment: z.string().trim().max(40).optional(),
  drive_type: z.string().trim().min(1, 'Uzatma turini tanlang'),
  color: z.string().trim().min(1, 'Avtomobil rangini tanlang'),
  paint_condition: z.string().trim().min(1, 'Bo‘yoq holatini tanlang'),
  owners_count: z.coerce
    .number({ error: 'Egalari sonini kiriting' })
    .int()
    .min(1, 'Kamida 1 ta egasi bo‘lishi kerak')
    .max(20, 'Egalari soni 20 dan oshmasligi kerak'),
});

export const sellStep3Schema = z.object({
  images: z
    .array(
      z.object({
        id: z.string(),
        url: z.string().min(1),
        is_cover: z.boolean(),
        angle_label: z.string().optional(),
      })
    )
    .min(1, 'Kamida 1 ta avtomobil suratini yuklang')
    .max(15, 'Maksimal 15 ta surat yuklash mumkin'),
});

export const sellStep4Schema = z.object({
  price: z.coerce
    .number({ error: 'Narxni raqamda kiriting' })
    .positive('Narx 0 dan katta bo‘lishi kerak'),
  currency: z.enum(['UZS', 'USD'], { error: 'Valyutani tanlang' }),
  negotiable: z.boolean(),
  exchange_possible: z.boolean(),
  credit_available: z.boolean(),
  deal_notes: z.string().trim().max(240, 'Savdo shartlari izohi 240 belgidan oshmasin').optional().default(''),
  description: z
    .string()
    .trim()
    .min(15, 'Avtomobil haqida kamida 15 ta belgi yozing (holati, qo‘shimcha jihozlar)')
    .max(2500, 'Tavsif 2500 belgidan oshmasligi kerak'),
  city: z.string().trim().min(1, 'Shahar yoki viloyatni tanlang'),
  phone: z
    .string()
    .trim()
    .regex(uzPhoneRegex, 'O‘zbekiston telefon raqamini to‘g‘ri kiriting (+998 90 123 45 67)'),
  telegram: z
    .string()
    .trim()
    .max(64, 'Telegram username juda uzun')
    .refine(
      (val) => {
        if (val === '') return true;
        const normalized = val.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^t\.me\//i, '').replace(/^@/, '');
        return /^[a-zA-Z0-9_]{3,64}$/.test(normalized);
      },
      {
        message: 'Telegram username noto‘g‘ri formatda (masalan: @avtora_uz)',
      }
    ),
  seller_type: z.string().trim().max(40).optional(),
  viewing_hours: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('To‘g‘ri elektron pochta manzilini kiriting'),
  password: z.string().min(6, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak'),
});

export const strongPasswordSchema = z
  .string()
  .min(8, 'Parol kamida 8 ta belgidan iborat bo‘lishi kerak')
  .max(128, 'Parol 128 belgidan oshmasligi kerak')
  .refine((val) => /[a-z]/.test(val), {
    message: 'Parolda kamida 1 ta kichik lotin harfi (a–z) bo‘lishi kerak',
  })
  .refine((val) => /[A-Z]/.test(val), {
    message: 'Parolda kamida 1 ta katta lotin harfi (A–Z) bo‘lishi kerak',
  })
  .refine((val) => /\d/.test(val), {
    message: 'Parolda kamida 1 ta raqam (0–9) bo‘lishi kerak',
  })
  .refine((val) => evaluatePasswordStrength(val).checks.notCommon, {
    message: 'Juda oddiy parol tanlandi. Xavfsizroq parol kiriting',
  });

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Ism va familiyangizni kiriting'),
    phone: z
      .string()
      .trim()
      .regex(uzPhoneRegex, 'Telefon raqamini to‘g‘ri kiriting (+998 90 123 45 67)'),
    city: z.string().trim().min(1, 'Shaharni tanlang'),
    email: z.string().trim().email('To‘g‘ri elektron pochta manzilini kiriting'),
    password: strongPasswordSchema,
  })
  .refine(
    (data) => evaluatePasswordStrength(data.password, data.email).checks.notEmail,
    {
      path: ['password'],
      message: 'Parol elektron pochta manzilingiz qismidan iborat bo‘lmasligi kerak',
    }
  );

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('To‘g‘ri elektron pochta manzilini kiriting'),
});

export const resetPasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Parolni qayta kiriting'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Parollar mos kelmadi. Iltimos, qayta tekshiring',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Joriy parolni kiriting'),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Yangi parolni qayta kiriting'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Yangi parollar mos kelmadi',
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'Yangi parol joriy paroldan farq qilishi kerak',
  });

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Ism kamida 2 ta harfdan iborat bo‘lishi kerak'),
  phone: z
    .string()
    .trim()
    .regex(uzPhoneRegex, 'Telefon raqamini to‘g‘ri kiriting (+998 90 123 45 67)'),
  city: z.string().trim().min(1, 'Shaharni tanlang'),
});

export const reportSchema = z.object({
  reason: z.string().trim().min(1, 'Shikoyat sababini tanlang'),
  details: z.string().trim().max(500, 'Izoh 500 belgidan oshmasligi kerak'),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Ismingizni kiriting'),
  phone: z
    .string()
    .trim()
    .regex(uzPhoneRegex, 'Telefon raqamingizni kiriting (+998 90 123 45 67)'),
  message: z.string().trim().min(10, 'Xabaringiz kamida 10 ta belgidan iborat bo‘lsin'),
});

export const verifyOtpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Tasdiqlash kodi 6 ta raqamdan iborat bo‘lishi kerak'),
});
