import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, Mail, MapPin, Phone } from 'lucide-react';
import { toast } from 'sonner';
export { SecurityPage as SafetyPage } from './SecurityPage';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Input, Textarea } from '../components/ui/input';
import { contactSchema } from '../utils/validation';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <SeoHead
        title="Biz haqimizda — Avtora"
        description="Avtora — O'zbekiston bo'ylab avtomobil sotish va xarid qilishni oson va ishonchli qiluvchi zamonaviy platforma."
      />
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Avtora haqida
        </h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          Avtora — O&apos;zbekistonda yangi va probegli avtomobillarni shaffof, tez va xavfsiz oldi-sotdi qilish uchun yaratilgan zamonaviy raqamli bozor. Bizning maqsadimiz — sotuvchi va xaridorni ortiqcha vositachilarsiz, aniq ma&apos;lumotlar asosida bog&apos;lash.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <p className="font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400">14 hudud</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Toshkentdan Qoraqalpog&apos;istongacha barcha viloyatlar qamrovi
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <p className="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">5 daqiqa</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Qulay 5 qadamli ustoz yordamida e&apos;lon joylash tezligi
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <p className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">0% komissiya</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Xaridor va sotuvchi o&apos;rtasidagi bevosita kelishuv
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="amber">
          <Link to="/mashinalar">Mashinalarni ko&apos;rish</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/sotish">E&apos;lon joylash</Link>
        </Button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = contactSchema.safeParse({ name, phone, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Ma'lumotlarni tekshiring");
      return;
    }
    setSent(true);
    toast.success("Xabaringiz yuborildi! Tez orada bog'lanamiz.");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title="Aloqa — Avtora" description="Avtora qo'llab-quvvatlash xizmati bilan bog'lanish." />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-5">
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Biz bilan bog&apos;laning
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Savollaringiz, hamkorlik takliflaringiz yoki texnik muammolar bo&apos;lsa, xabar qoldiring.
          </p>

          <div className="space-y-3 pt-2 text-sm">
            <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
              <Phone className="h-4 w-4 text-amber-500" />
              <span className="tabular-nums font-medium">+998 71 200 45 45</span>
            </div>
            <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
              <Mail className="h-4 w-4 text-amber-500" />
              <span>salom@avtora.uz</span>
            </div>
            <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-amber-500" />
              <span>Toshkent sh., Amir Temur shoh ko&apos;chasi, 107B</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          {sent ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Xabaringiz qabul qilindi
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Operatorlarimiz ish vaqtida siz bilan bog&apos;lanishadi.
              </p>
              <Button variant="outline" onClick={() => { setSent(false); setMessage(''); }}>
                Yana xabar yuborish
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="c-name" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ismingiz
                </label>
                <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ismingiz" />
              </div>
              <div>
                <label htmlFor="c-phone" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Telefon raqamingiz
                </label>
                <Input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 123 45 67" />
              </div>
              <div>
                <label htmlFor="c-msg" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Xabar matni
                </label>
                <Textarea id="c-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Savolingizni yozing..." />
              </div>
              {error && <p className="text-xs font-medium text-red-600">{error}</p>}
              <Button type="submit" variant="amber" className="w-full">
                Yuborish
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <SeoHead title="Foydalanish shartlari — Avtora" description="Avtora platformasidan foydalanish qoidalari." />
      <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
        <FileText className="h-4 w-4" />
        Hujjat
      </div>
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        Foydalanish shartlari
      </h1>
      <div className="space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          1. Avtora platformasi foydalanuvchilarga avtomobil sotish va sotib olish bo&apos;yicha e&apos;lonlarni joylashtirish imkonini beradi.
        </p>
        <p>
          2. Sotuvchi joylashtirayotgan avtomobil suratlari, narxi va texnik holati haqida haqqoniy ma&apos;lumot kiritishga majburdir.
        </p>
        <p>
          3. Soxta e&apos;lonlar, begona shaxslarning telefon raqamlari yoki qonunchilikka zid kontent moderatorlar tomonidan ogohlantirishsiz o&apos;chiriladi.
        </p>
        <p>
          4. Avtora bevosita oldi-sotdi shartnomasining tomoni hisoblanmaydi; moliyaviy hisob-kitoblar tomonlar o&apos;rtasida rasmiy tartibda amalga oshiriladi.
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <SeoHead title="Maxfiylik siyosati — Avtora" description="Avtora shaxsiy ma'lumotlarni himoya qilish siyosati." />
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        Maxfiylik siyosati
      </h1>
      <div className="space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          1. Ro&apos;yxatdan o&apos;tishda kiritilgan elektron pochta, telefon raqami va hudud ma&apos;lumotlari faqat platformada hisobingizni yuritish va xaridorlar bilan aloqa o&apos;rnatish uchun ishlatiladi.
        </p>
        <p>
          2. Sizning ruxsatingizsiz shaxsiy ma&apos;lumotlaringiz uchinchi shaxslarga reklama maqsadida uzatilmaydi.
        </p>
        <p>
          3. Istalgan vaqtda Shaxsiy kabinet orqali profil ma&apos;lumotlarini tahrirlashingiz yoki e&apos;lonlaringizni o&apos;chirishingiz mumkin.
        </p>
        <p>
          4. Parollarni shifrlash, sessiyalar va ma&apos;lumotlar bazasi himoyasi haqida batafsil ma&apos;lumotni{' '}
          <Link to="/xavfsizlik" className="font-semibold text-amber-600 dark:text-amber-400 hover:underline">
            Xavfsizlik markazi
          </Link>{' '}
          sahifasida o&apos;qishingiz mumkin.
        </p>
      </div>
    </div>
  );
}
