import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Database,
  EyeOff,
  FileCheck2,
  KeyRound,
  Lock,
  MailCheck,
  PhoneCall,
  RotateCcw,
  Server,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';

type SecurityCategory = 'all' | 'auth' | 'platform' | 'trade';

interface SecurityLayerItem {
  id: string;
  category: Exclude<SecurityCategory, 'all'>;
  number: string;
  title: string;
  summary: string;
  details: string[];
  icon: typeof Lock;
}

const SECURITY_LAYERS: SecurityLayerItem[] = [
  {
    id: 'email-verification',
    category: 'auth',
    number: '01',
    title: 'Elektron pochtani majburiy tasdiqlash',
    summary:
      "Yangi ro'yxatdan o'tgan foydalanuvchi pochtasiga yuborilgan 6 xonali kriptografik kod yoki bir martalik havolani tasdiqlamaguncha hisobi faollashtirilmaydi.",
    details: [
      "6 xonali tasdiqlash kodlari oddiy tasodifiy sonlar bilan emas, balki kriptografik Web Crypto (crypto.getRandomValues) generatori yordamida shakllantiriladi.",
      "Tasdiqlash kodini noto'g'ri kiritishga maksimal 5 marta ruxsat beriladi; limitdan oshganda kod bekor qilinadi va yangi kod so'rash talab etiladi.",
      "Tasdiqlash yakunlanmaguncha tizimga kirish (sessiya ochish) va boshqa foydalanuvchilar nomidan e'lon joylash texnik jihatdan bloklanadi.",
    ],
    icon: MailCheck,
  },
  {
    id: 'password-hashing',
    category: 'auth',
    number: '02',
    title: 'Kuchli parol siyosati va kriptografik xeshlash',
    summary:
      "Foydalanuvchi parollari hech qachon ochiq matn ko'rinishida saqlanmaydi. Har bir parol murakkablik tekshiruvidan o'tadi va noyob tuz (salt) bilan shifrlanadi.",
    details: [
      "Parol kamida 8 ta belgidan iborat bo'lishi, katta (A–Z) va kichik (a–z) lotin harflari hamda kamida 1 ta raqam (0–9) o'z ichiga olishi shart.",
      "Keng tarqalgan zaif parollar («password», «12345678», «qwerty123», «tashkent123» va h.k.) hamda elektron pochta manzilingiz qismidan iborat parollar avtomatik rad etiladi.",
      "Server tomonda har bir parol tasodifiy 16 baytli tuz bilan scrypt algoritmida, mijoz darajasidagi mahalliy himoyada esa 100 000 iteratsiyali PBKDF2-SHA256 va doimiy vaqtli (timing-safe) taqqoslash bilan tekshiriladi.",
    ],
    icon: KeyRound,
  },
  {
    id: 'password-recovery',
    category: 'auth',
    number: '03',
    title: 'Xavfsiz parol tiklash va brute-force himoyasi',
    summary:
      "Parolni tiklash va kirish urinishlari tezlik chegarasi (rate limiting), muddatli bir martalik tokenlar hamda hisob maxfiyligi bilan himoyalangan.",
    details: [
      "Tizimga kirishda 10 daqiqa ichida 5 marta noto'g'ri parol kiritilsa, keyingi urinishlar vaqtinchalik bloklanadi — bu parollarni avtomatik terib ko'rish (brute-force) hujumlarining oldini oladi.",
      "Parolni tiklash so'rovi hisob tizimda bor-yo'qligini begonalarga oshkor qilmaydigan neytral javob qaytaradi hamda qayta so'rash uchun 60 soniyali kutish oralig'ini qo'llaydi.",
      "Tiklash tokenlari SHA-256 ko'rinishida saqlanadi, faqat bir marta ishlatiladi va parol yangilangandan so'ng boshqa qurilmalardagi faol sessiyalar tugatiladi.",
    ],
    icon: Lock,
  },
  {
    id: 'rbac-and-sessions',
    category: 'platform',
    number: '04',
    title: 'Rollarni ajratish (RBAC) va imzolangan sessiyalar',
    summary:
      "Oddiy foydalanuvchilar, moderatorlar va administratorlarning huquqlari ma'lumotlar bazasida ham, server API da ham qat'iy ajratilgan.",
    details: [
      "Foydalanuvchi rollari ommaviy profil jadvalida emas, alohida user_roles jadvalida saqlanadi va SECURITY DEFINER darajasidagi has_role funksiyasi orqali tekshiriladi.",
      "Ma'lumotlar bazasidagi Row Level Security (RLS) siyosatlari har bir foydalanuvchiga faqat o'zining e'lonlari, suratlari, profili va sevimlilarini o'zgartirish imkonini beradi.",
      "Administrator sessiyalari serverning maxfiy kaliti bilan HMAC-SHA256 imzolangan token hamda HttpOnly va SameSite=Lax cookie orqali himoyalanadi; xizmat kalitlari (service_role) hech qachon brauzerga uzatilmaydi.",
    ],
    icon: Server,
  },
  {
    id: 'moderation-workflow',
    category: 'platform',
    number: '05',
    title: "Majburiy e'lon moderatsiyasi va kiritish tekshiruvi",
    summary:
      "Har bir yangi yoki tahrirlangan avtomobil e'loni ommaga chiqishidan avval moderator tekshiruvidan o'tadi; shubhali so'rovlar avtomatik bloklanadi.",
    details: [
      "Foydalanuvchi e'lon yuborganda ma'lumotlar bazasi triggeri (enforce_car_approval_workflow) va server API e'lon holatini majburiy tarzda «tekshiruvda» (pending) qilib belgilaydi.",
      "Tekshirilayotgan (pending) yoki rad etilgan (rejected) e'lonlar ommaviy qidiruv va API so'rovlarida ko'rinmaydi (ruxsatsiz «status=pending» so'roviga server 403 javobi beradi).",
      "Barcha formalar Zod sxemalari bilan tekshiriladi: narx, yil, yurgan masofa, O'zbekiston telefon raqami formati va ruxsat etilgan surat manzillari qat'iy nazorat qilinadi; barcha matnlar XSS hujumlariga qarshi avtomatik ekranlanadi.",
    ],
    icon: UserCheck,
  },
  {
    id: 'privacy-and-storage',
    category: 'platform',
    number: '06',
    title: 'Shaxsiy ma‘lumotlar va suratlar xavfsizligi',
    summary:
      "Faqat savdo uchun zarur aloqa ma'lumotlari ko'rsatiladi; suratlaringiz va shaxsiy kabinet ma'lumotlaringiz alohida himoyalangan.",
    details: [
      "Ommaviy e'lon sahifasida elektron pochta manzilingiz, parol xeshlari, tiklash tokenlari va sevimli mashinalar ro'yxatingiz hech qachon ko'rsatilmaydi.",
      "Yuklangan avtomobil suratlari jo'natilishidan avval foydalanuvchi qurilmasida siqiladi va saqlash tizimida faqat egasining user_id papkasiga bog'lanadi — boshqa shaxs suratlaringizni o'chira olmaydi.",
      "Barcha API javoblarida X-Content-Type-Options: nosniff va Cache-Control: no-store sarlavhalari qo'llanilib, nozik ma'lumotlarning brauzer keshida qolib ketishining oldi olinadi.",
    ],
    icon: Database,
  },
  {
    id: 'verified-and-reports',
    category: 'trade',
    number: '07',
    title: '«Tekshirilgan» belgisi va tezkor shikoyat tizimi',
    summary:
      "Shaffof savdo muhiti moderatorlar tekshiruvi bilan birga foydalanuvchilarning ogohligi va tezkor shikoyat mexanizmi orqali saqlanadi.",
    details: [
      "Moderatorlar tomonidan suratlari, narxi va asosiy tafsilotlari mos deb topilgan faol e'lonlarga maxsus «Tekshirilgan» belgisi beriladi.",
      "Har bir mashina sahifasida «Shikoyat qilish» tugmasi mavjud: soxta surat, noto'g'ri narx, allaqachon sotilgan mashina yoki firibgarlik alomatlari haqida darhol xabar yuborish mumkin.",
      "Kelib tushgan shikoyatlar admin panelda ko'rib chiqilib, qoidabuzar e'lonlar rad etiladi yoki o'chiriladi.",
    ],
    icon: BadgeCheck,
  },
];

const TRADE_TIPS = [
  {
    title: "Hech qachon oldindan pul (zaklad) o'tkazmang",
    body: "Avtomobilni shaxsan ko'rmasdan, hujjatlari bilan tanishmasdan turib plastik kartaga oldindan to'lov, bron yoki garov puli yubormang. Firibgarlar ko'pincha «arzon narx, boshqa xaridor ham kelyapti» deya shoshiltiradi.",
  },
  {
    title: 'Kunduzi va gavjum joyda uchrashing',
    body: "Mashinani ko'zdan kechirish uchun yorug' vaqtda, savdo markazi avtoturargohi, YHXB/GAI yaqini yoki rasmiy avtoservis hududini tanlang. Yolg'iz borishdan ko'ra tajribali tanishingiz bilan borganingiz ma'qul.",
  },
  {
    title: "VIN raqam va texpasportni solishtiring",
    body: "Kuzovdagi VIN raqam (old oynaning pastki burchagi va kapot osti), dvigatel raqami hamda texpasportdagi ma'lumotlar bir xil ekanligiga ishonch hosil qiling. Taqiq, garov yoki jarima yo'qligini tekshiring.",
  },
  {
    title: "Ustaxona va bo'yoq tekshiruvi (tolshinomer)",
    body: "Xariddan oldin mustaqil avto-elektrik, motor ustasi va kuzov mutaxassisiga ko'rsating. Bo'yoq qalinligini o'lchovchi asbob va OBD diagnostika yashirin avariya hamda qaytarilgan probegni aniqlaydi.",
  },
  {
    title: "Faqat notarius va rasmiy shartnoma orqali rasmiylashtiring",
    body: "To'lovni notariusda oldi-sotdi shartnomasi imzolanayotgan paytda amalga oshiring. Bosh ishonchnoma (generalnaya doverennost) o'rniga avtomobilni to'g'ridan-to'g'ri o'z nomingizga rasmiylashtirish huquqiy jihatdan eng xavfsiz yo'ldir.",
  },
  {
    title: "Shubhali havola va begona yetkazib berish xizmatlaridan saqlaning",
    body: "Sotuvchi yoki xaridor Telegram/WhatsApp orqali karta ma'lumotlarini kiritishni so'raydigan soxta to'lov havolalarini yuborsa, aslo ochmang. Avtora hech qachon chat orqali karta PIN-kodi yoki SMS tasdiqlash kodini so'ramaydi.",
  },
];

const INSPECTION_CHECKLIST = [
  {
    id: 'chk-no-deposit',
    label: "Oldindan karta orqali zaklad/avans o'tkazmadim",
  },
  {
    id: 'chk-vin',
    label: 'Kuzovdagi VIN raqam va dvigatel raqami texpasport bilan mos keldi',
  },
  {
    id: 'chk-owner',
    label: 'Sotuvchining shaxsini tasdiqlovchi hujjati texpasport egasiga mos (yoki rasmiy ishonchnomasi bor)',
  },
  {
    id: 'chk-lien',
    label: "Avtomobil bank garovi, taqiq (arrest) yoki to'lanmagan jarimada emasligi tekshirildi",
  },
  {
    id: 'chk-paint',
    label: "Mustaqil ustaxona / tolshinomer va diagnostika tekshiruvidan o'tkazildi",
  },
  {
    id: 'chk-notary',
    label: "Pul oldi-berdisi notariusda rasmiy oldi-sotdi shartnomasi bilan amalga oshiriladi",
  },
];

const CHECKLIST_STORAGE_KEY = 'avtora_safety_checklist_v1';

export function SecurityPage() {
  const [activeCategory, setActiveCategory] = useState<SecurityCategory>('all');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedItems]);

  const filteredLayers =
    activeCategory === 'all'
      ? SECURITY_LAYERS
      : SECURITY_LAYERS.filter((item) => item.category === activeCategory);

  const completedCount = INSPECTION_CHECKLIST.filter((item) => Boolean(checkedItems[item.id])).length;

  const toggleChecklist = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <SeoHead
        title="Platforma xavfsizligi va xavfsiz xarid qo'llanmasi — Avtora"
        description="Avtora foydalanuvchilar hisobi, parollar, ma'lumotlar, e'lonlar moderatsiyasi va xavfsiz avtomobil savdosini qanday himoya qilishining to'liq tushuntirishi."
      />

      {/* Hero Header */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Avtora xavfsizlik markazi
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Avtora sizni va ma&apos;lumotlaringizni qanday himoya qiladi?
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-slate-300">
              Ushbu sahifada saytimizning texnik xavfsizlik mexanizmlari — parollar va hisob himoyasidan tortib, e&apos;lonlarni majburiy moderatsiya qilish, ma&apos;lumotlar maxfiyligi hamda xavfsiz oldi-sotdi qoidalarigacha barcha tafsilotlar ochiq va batafsil tushuntirilgan.
            </p>
          </div>

          {/* 4 Concrete Platform Guarantees */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
              <MailCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-bold text-white">
                Tasdiqlangan hisoblar
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Email 6 xonali kod bilan tasdiqlanmaguncha hisob faollashmaydi.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
              <KeyRound className="h-5 w-5 text-amber-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-bold text-white">
                Shifrlangan parollar
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Parollar ochiq holda saqlanmaydi — tuzlangan scrypt va PBKDF2 bilan xeshlanadi.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
              <UserCheck className="h-5 w-5 text-sky-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-bold text-white">
                100% moderatsiya
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Har bir yangi e&apos;lon admin tasdig&apos;idan keyingina katalogga chiqadi.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
              <EyeOff className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-bold text-white">
                Maxfiy ma&apos;lumotlar yopiq
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Email, parol xeshlari va shaxsiy sevimlilar ommaga ko&apos;rsatilmaydi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
        {/* Section 1: Detailed Technical & Platform Security Architecture */}
        <section aria-labelledby="architecture-heading" className="space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                7 qatlamli himoya tizimi
              </p>
              <h2
                id="architecture-heading"
                className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              >
                Sayt xavfsizligi qanday ishlaydi?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Avtora mijoz brauzeridan tortib server API va PostgreSQL ma&apos;lumotlar bazasigacha ko&apos;p bosqichli xavfsizlik qoidalariga tayanadi.
              </p>
            </div>

            {/* Functional Filter Controls */}
            <div
              role="group"
              aria-label="Xavfsizlik bo'limini filtrlash"
              className="flex flex-wrap lg:flex-nowrap shrink-0 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
            >
              {[
                { id: 'all' as const, label: 'Barchasi (7)' },
                { id: 'auth' as const, label: 'Hisob va parollar' },
                { id: 'platform' as const, label: 'Platforma va baza' },
                { id: 'trade' as const, label: 'Tekshiruv va shikoyat' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeCategory === tab.id
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredLayers.map((layer) => {
              const Icon = layer.icon;
              return (
                <article
                  key={layer.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                    <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:w-14 shrink-0">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-400 dark:bg-slate-800">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="font-display text-xs font-bold tracking-wider text-slate-400">
                        {layer.number}
                      </span>
                    </div>

                    <div className="flex-1 space-y-3">
                      <div>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                          {layer.title}
                        </h3>
                        <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                          {layer.summary}
                        </p>
                      </div>

                      <ul className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3.5">
                        {layer.details.map((detail) => (
                          <li
                            key={detail}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400"
                          >
                            <CheckCircle2
                              className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1"
                              aria-hidden="true"
                            />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 2: Listing Lifecycle Transparency */}
        <section
          aria-labelledby="moderation-flow-heading"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8"
        >
          <div className="max-w-2xl mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Shaffof nazorat zanjiri
            </p>
            <h2
              id="moderation-flow-heading"
              className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white"
            >
              E&apos;lon saytga chiqishidan oldin qaysi bosqichlardan o&apos;tadi?
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="border-t-2 border-amber-500 pt-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                1-bosqich · Yuborish
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Validatsiya va surat tekshiruvi
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Sotuvchi e&apos;lonni yuborganda barcha texnik ko&apos;rsatkichlar, telefon formati va rasm havolalari tekshiriladi hamda e&apos;lon avtomatik «Tekshiruvda» holatiga tushadi.
              </p>
            </div>

            <div className="border-t-2 border-sky-500 pt-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                2-bosqich · Moderatsiya
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Administrator tasdiqlashi
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Admin panelda suratlar haqiqiyligi, narx mantiqiyligi va tavsif to&apos;liqligi ko&apos;rib chiqiladi. Shubhali e&apos;lonlar sabab ko&apos;rsatilgan holda rad etiladi.
              </p>
            </div>

            <div className="border-t-2 border-emerald-500 pt-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                3-bosqich · Ommaviy nashr
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                «Tekshirilgan» belgisi va monitoring
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Tasdiqlangan e&apos;lon katalogda ko&apos;rinadi. Savdo amalga oshgach sotuvchi uni «Sotildi» qiladi yoki xaridorlar shikoyati asosida qayta tekshiriladi.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: What We Protect vs Shared User Responsibility */}
        <section aria-labelledby="responsibility-heading" className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 id="responsibility-heading" className="font-display text-lg font-bold">
                Avtora nimani texnik jihatdan ta&apos;minlaydi?
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Ro&apos;yxatdan o&apos;tishda emailni majburiy tasdiqlash va zaif parollarni rad etish.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Har bir e&apos;lonni ommaviy nashrdan oldin majburiy moderatsiyadan o&apos;tkazish.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Foydalanuvchi rollari, parol xeshlari va shaxsiy kabinet ma&apos;lumotlarini qat&apos;iy izolyatsiya qilish.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Shikoyat qilingan shubhali e&apos;lonlarni tezkor ko&apos;rib chiqish va bloklash.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold">
                Platforma qaysi ishlarni bajarmaydi (muhim ogohlantirish)?
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Avtora vositachi emas va sotuvchi hamda xaridor o&apos;rtasidagi naqd/karta to&apos;lovlarini qabul qilmaydi.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Xodimlarimiz hech qachon qo&apos;ng&apos;iroq yoki Telegram orqali karta raqami, CVV yoki SMS kod so&apos;ramaydi.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Onlayn moderatsiya avtomobilning texnik holatini jismoniy ko&apos;rik o&apos;rnini bosa olmaydi — uchrashuvda albatta ustaga ko&apos;rsating.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Avtomobil taqiq/garovda emasligi va notarial oldi-sotdi rasmiylashtiruvi uchrashuv joyida tekshirilishi shart.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Section 4: Safe Trading Guide + Interactive Pre-Purchase Checklist */}
        <section aria-labelledby="buying-rules-heading" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Uchrashuv va xarid qoidalari
              </p>
              <h2
                id="buying-rules-heading"
                className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white"
              >
                Xavfsiz xarid qilish uchun 6 ta oltin qoida
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Firibgarlik holatlarining 99% i oldindan pul o&apos;tkazish yoki hujjatlarni tekshirmaslik oqibatida yuz beradi.
              </p>
            </div>

            <div className="space-y-3.5">
              {TRADE_TIPS.map((tip, idx) => (
                <div
                  key={tip.title}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-4"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 font-display font-bold text-xs">
                    0{idx + 1}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {tip.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {tip.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Inspection Checklist */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                    Amaliy cheklist
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                    Xarid oldidan tekshiruv ro&apos;yxati
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Mashinani ko&apos;rayotganda har bir bandni belgilab boring (brauzeringizda saqlanadi).
                  </p>
                </div>
                <span className="shrink-0 font-display text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {completedCount}/{INSPECTION_CHECKLIST.length}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Xarid oldidan tekshiruv jarayoni"
                aria-valuenow={completedCount}
                aria-valuemin={0}
                aria-valuemax={INSPECTION_CHECKLIST.length}
                className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${(completedCount / INSPECTION_CHECKLIST.length) * 100}%` }}
                />
              </div>

              <div className="space-y-2.5">
                {INSPECTION_CHECKLIST.map((item) => {
                  const checked = Boolean(checkedItems[item.id]);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/20 text-slate-900 dark:text-slate-100'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChecklist(item.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                      />
                      <span className={checked ? 'line-through decoration-emerald-500/60 opacity-85' : ''}>
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>

              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckedItems({})}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Belgilanishlarni tozalash
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Section 5: Incident Reporting & Support */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-10 text-white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Tezkor yordam va shikoyatlar
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Shubhali e&apos;lon yoki firibgarlikka duch keldingizmi?
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                Har bir e&apos;lon sahifasidagi «Shikoyat qilish» tugmasi orqali xabar qoldiring yoki qo&apos;llab-quvvatlash xizmatimizga murojaat qiling. Moderatorlarimiz murojaatingizni tekshirib, qoidabuzar e&apos;lonlarni darhol olib tashlaydi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button asChild variant="amber" size="lg">
                <Link to="/aloqa">
                  Xabar yuborish
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <Link to="/maxfiylik">Maxfiylik siyosati</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
