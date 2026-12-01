import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { PasswordInput } from '../components/PasswordInput';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Input, Select } from '../components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/overlays';
import { useApp } from '../context/AppContext';
import { UZBEKISTAN_REGIONS } from '../data/constants';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  ADMIN_EMAIL,
  AdminSetupRequiredError,
  EmailNotConfirmedError,
  getPendingVerificationPreview,
} from '../services/marketplaceService';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from '../utils/validation';

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get('next');
  const nextPath = rawNext || '/kabinet';
  const {
    login,
    bootstrapAdmin,
    register,
    confirmEmail,
    resendVerification,
    loginWithGoogle,
    loginAsDemo,
  } = useApp();

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [unverifiedLoginEmail, setUnverifiedLoginEmail] = useState<string | null>(null);
  const [adminSetupEmail, setAdminSetupEmail] = useState<string | null>(null);
  const [adminSetupPassword, setAdminSetupPassword] = useState('');
  const [adminSetupConfirm, setAdminSetupConfirm] = useState('');

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('+998');
  const [regCity, setRegCity] = useState('Toshkent');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  // Pending email verification state
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [previewInboxOpen, setPreviewInboxOpen] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<{
    code?: string;
    token?: string;
  } | null>(null);

  const [busy, setBusy] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setUnverifiedLoginEmail(null);
    const parsed = loginSchema.safeParse({ email: loginEmail, password: loginPassword });
    if (!parsed.success) {
      setLoginError(parsed.error.issues[0]?.message || "Ma'lumotlarni tekshiring");
      return;
    }
    setBusy(true);
    try {
      const logged = await login(parsed.data.email, parsed.data.password);
      toast.success('Xush kelibsiz!');
      const target =
        logged.roles.includes('admin') && (!rawNext || nextPath === '/kabinet')
          ? '/admin'
          : nextPath;
      navigate(target);
    } catch (err) {
      if (err instanceof AdminSetupRequiredError) {
        setAdminSetupEmail(err.email || ADMIN_EMAIL);
        setAdminSetupPassword(parsed.data.password);
        setAdminSetupConfirm('');
        setLoginError(null);
      } else if (err instanceof EmailNotConfirmedError) {
        setLoginError(err.message);
        setUnverifiedLoginEmail(err.email);
      } else {
        setLoginError(err instanceof Error ? err.message : 'Kirishda xatolik');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAdminSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminSetupEmail) return;
    setLoginError(null);
    const parsed = resetPasswordSchema.safeParse({
      password: adminSetupPassword,
      confirmPassword: adminSetupConfirm,
    });
    if (!parsed.success) {
      setLoginError(parsed.error.issues[0]?.message || "Parol talablarini tekshiring");
      return;
    }
    setBusy(true);
    try {
      await bootstrapAdmin(adminSetupEmail, parsed.data.password, parsed.data.confirmPassword);
      toast.success('Admin hisobi faollashtirildi!');
      navigate('/admin');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Admin hisobini faollashtirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const parsed = registerSchema.safeParse({
      full_name: regName,
      phone: regPhone,
      city: regCity,
      email: regEmail,
      password: regPassword,
    });
    if (!parsed.success) {
      setRegError(parsed.error.issues[0]?.message || "Ma'lumotlarni tekshiring");
      return;
    }
    setBusy(true);
    try {
      const result = await register(parsed.data);
      if (result.requiresEmailVerification) {
        setPendingEmail(result.email);
        setOtpCode('');
        setOtpError(null);
        setPreviewRecord({
          code: result.verificationCode,
          token: result.verificationToken,
        });
        toast.info(`${result.email} manziliga tasdiqlash xati yuborildi`);
      } else {
        toast.success("Ro'yxatdan o'tish muvaffaqiyatli yakunlandi!");
        navigate(nextPath);
      }
    } catch (err) {
      setRegError(err instanceof Error ? err.message : "Ro'yxatdan o'tishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleOpenVerificationForEmail = async (email: string) => {
    setBusy(true);
    try {
      const existing = getPendingVerificationPreview(email);
      if (existing) {
        setPreviewRecord({ code: existing.code, token: existing.token });
      } else {
        const res = await resendVerification(email);
        setPreviewRecord(res);
      }
      setPendingEmail(email);
      setOtpCode('');
      setOtpError(null);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEmail) return;
    setOtpError(null);
    const parsed = verifyOtpSchema.safeParse({ code: otpCode });
    if (!parsed.success) {
      setOtpError(parsed.error.issues[0]?.message || "Kodni tekshiring");
      return;
    }
    setBusy(true);
    try {
      await confirmEmail({ email: pendingEmail, code: parsed.data.code });
      toast.success('Elektron pochtangiz tasdiqlandi! Xush kelibsiz!');
      navigate(nextPath);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Tasdiqlash kodi noto'g'ri");
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setBusy(true);
    try {
      const res = await resendVerification(pendingEmail);
      if (res.code || res.token) {
        setPreviewRecord(res);
      }
      toast.success('Tasdiqlash xati qayta yuborildi');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xat yuborishda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      const res = await loginWithGoogle();
      if (res) {
        toast.success('Google orqali kirdingiz');
        navigate(nextPath);
      }
    } catch {
      toast.error('Google orqali kirishda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (userId: string, label: string) => {
    setBusy(true);
    try {
      await loginAsDemo(userId);
      toast.success(`${label} sifatida kirdingiz`);
      navigate(userId === 'user-admin-1' && nextPath === '/kabinet' ? '/admin' : nextPath);
    } finally {
      setBusy(false);
    }
  };

  // Pending Email Verification View
  if (pendingEmail) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <SeoHead
          title="Elektron pochtani tasdiqlang — Avtora"
          description="Ro'yxatdan o'tishni yakunlash uchun pochtangizga yuborilgan tasdiqlashni bajaring."
        />

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <MailCheck className="h-6 w-6" />
          </div>

          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Elektron pochtangizni tasdiqlang
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Biz <span className="font-semibold text-slate-900 dark:text-white">{pendingEmail}</span> manziliga tasdiqlash havolasi va 6 xonali kod yubordik. Hisobingiz faollashishi uchun pochtadagi tasdiqlashni yakunlang.
            </p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label htmlFor="otp-code" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Pochtadagi 6 xonali tasdiqlash kodi
              </label>
              <Input
                id="otp-code"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="font-mono text-center text-lg tracking-widest"
              />
            </div>

            {otpError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">{otpError}</p>
            )}

            <Button type="submit" variant="amber" className="w-full" disabled={busy}>
              <CheckCircle2 className="h-4 w-4" />
              Emailni tasdiqlash
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => void handleResend()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Xatni qayta yuborish
            </button>
            <button
              type="button"
              onClick={() => setPendingEmail(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Orqaga
            </button>
          </div>

          {!isSupabaseConfigured && previewRecord?.code && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Sinov pochta qutisi (mahalliy rejim)
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewInboxOpen((v) => !v)}
                  className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  {previewInboxOpen ? 'Yashirish' : 'Xatni ochish'}
                </button>
              </div>
              {previewInboxOpen && (
                <div className="space-y-2 border-t border-slate-200 dark:border-slate-700 pt-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <p>
                    <span className="font-semibold">Kimga:</span> {pendingEmail}
                  </p>
                  <p>
                    <span className="font-semibold">Tasdiqlash kodi:</span>{' '}
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {previewRecord.code}
                    </span>
                  </p>
                  {previewRecord.token && (
                    <Link
                      to={`/tasdiqlash?email=${encodeURIComponent(pendingEmail)}&token=${encodeURIComponent(previewRecord.token)}`}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Xatdagi tasdiqlash havolasini bosish →
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <SeoHead
        title="Kirish va ro'yxatdan o'tish — Avtora"
        description="Avtora shaxsiy kabinetiga kiring yoki yangi hisob yarating."
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Avtora hisobingiz
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            E&apos;lon joylash va sevimli mashinalarni saqlash uchun kiring
          </p>
        </div>

        <Tabs defaultValue="login">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Kirish</TabsTrigger>
            <TabsTrigger value="register">Ro&apos;yxatdan o&apos;tish</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            {adminSetupEmail ? (
              <form onSubmit={handleAdminSetupSubmit} className="space-y-4 pt-2">
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                  Birinchi marta kirish uchun administrator hisobi (<span className="font-semibold">{adminSetupEmail}</span>) parolini faollashtiring.
                </div>

                <div>
                  <label htmlFor="auth-admin-pass" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Admin paroli
                  </label>
                  <PasswordInput
                    id="auth-admin-pass"
                    autoComplete="new-password"
                    value={adminSetupPassword}
                    onChange={(e) => setAdminSetupPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <PasswordStrengthMeter password={adminSetupPassword} email={adminSetupEmail} />
                </div>

                <div>
                  <label htmlFor="auth-admin-confirm" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Parolni tasdiqlang
                  </label>
                  <PasswordInput
                    id="auth-admin-confirm"
                    autoComplete="new-password"
                    value={adminSetupConfirm}
                    onChange={(e) => setAdminSetupConfirm(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                {loginError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">{loginError}</p>
                )}

                <div className="flex flex-col gap-2">
                  <Button type="submit" variant="amber" className="w-full" disabled={busy}>
                    {busy ? 'Faollashtirilmoqda...' : 'Admin hisobini faollashtirish'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminSetupEmail(null);
                      setLoginError(null);
                    }}
                    className="inline-flex items-center justify-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer py-1"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Oddiy kirishga qaytish
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4 pt-2">
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Elektron pochta
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="azizbek@avtora.uz"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="login-pass" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                      Parol
                    </label>
                    <Link
                      to="/parolni-tiklash"
                      className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      Parolni unutdingizmi?
                    </Link>
                  </div>
                  <PasswordInput
                    id="login-pass"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                {loginError && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">{loginError}</p>
                    {unverifiedLoginEmail && (
                      <button
                        type="button"
                        onClick={() => void handleOpenVerificationForEmail(unverifiedLoginEmail)}
                        className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        Pochtani hozir tasdiqlash / xatni qayta yuborish →
                      </button>
                    )}
                  </div>
                )}

                <Button type="submit" variant="amber" className="w-full" disabled={busy}>
                  Kirish
                </Button>
              </form>
            )}
          </TabsContent>

          <TabsContent value="register">
            <form onSubmit={handleRegister} className="space-y-3.5 pt-2">
              <div>
                <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ism va familiya
                </label>
                <Input
                  id="reg-name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Jasur Rahimov"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-phone" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Telefon raqami
                  </label>
                  <Input
                    id="reg-phone"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                  />
                </div>
                <div>
                  <label htmlFor="reg-city" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Shahar
                  </label>
                  <Select
                    id="reg-city"
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                  >
                    {UZBEKISTAN_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Elektron pochta
                </label>
                <Input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="ism@pochta.uz"
                />
              </div>

              <div>
                <label htmlFor="reg-pass" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Parol (kamida 8 ta belgi, katta/kichik harf va raqam)
                </label>
                <PasswordInput
                  id="reg-pass"
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                />
                <PasswordStrengthMeter password={regPassword} email={regEmail} />
              </div>

              {regError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{regError}</p>
              )}

              <Button type="submit" variant="amber" className="w-full" disabled={busy}>
                Hisob yaratish
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-xs text-slate-400">yoki</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <Button type="button" variant="outline" className="w-full" onClick={() => void handleGoogle()} disabled={busy}>
          Google orqali davom etish
        </Button>

        {!isSupabaseConfigured && (
          <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5 space-y-2.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tezkor demo kirish (sinov uchun):
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => void handleDemo('user-demo-1', 'Sotuvchi')}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Sotuvchi sifatida sinab ko&apos;rish
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
