import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { PasswordInput } from '../components/PasswordInput';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { getPasswordResetCooldownSeconds } from '../services/marketplaceService';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from '../utils/validation';
import { evaluatePasswordStrength } from '../utils/passwordSecurity';

type ResetStage = 'verifying' | 'request' | 'sent' | 'reset' | 'success' | 'error';

export function ResetPasswordPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { requestReset, verifyResetLink, finishPasswordReset, isRecoveryMode } = useApp();

  const authCode = searchParams.get('code') || undefined;
  const tokenHash = searchParams.get('token_hash') || undefined;
  const localToken = searchParams.get('token') || undefined;
  const queryEmail = searchParams.get('email') || '';

  const hasCallbackParams = Boolean(authCode || tokenHash || localToken);

  const [stage, setStage] = useState<ResetStage>(() => {
    if (typeof window !== 'undefined' && window.location.hash.includes('error=')) {
      return 'error';
    }
    if (hasCallbackParams) return 'verifying';
    if (isRecoveryMode) return 'reset';
    return 'request';
  });

  const [email, setEmail] = useState(queryEmail);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [previewInboxOpen, setPreviewInboxOpen] = useState(false);
  const [previewData, setPreviewData] = useState<{
    code?: string;
    token?: string;
  } | null>(null);

  const attemptedCallbackRef = useRef(false);

  // Sync cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  // Handle Supabase PASSWORD_RECOVERY auth event without overriding callback verification or errors
  useEffect(() => {
    if (isRecoveryMode && (stage === 'request' || stage === 'sent')) {
      setStage('reset');
    }
  }, [isRecoveryMode, stage]);

  // Verify callback params (?code=, ?token_hash=, or local ?token=)
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (hashParams.get('error')) {
      setStage('error');
      setErrorMsg("Parolni tiklash havolasi muddati tugagan yoki noto'g'ri.");
      return;
    }

    if (!hasCallbackParams) return;
    if (attemptedCallbackRef.current) return;
    attemptedCallbackRef.current = true;

    verifyResetLink({
      authCode,
      tokenHash,
      email: queryEmail || undefined,
      token: localToken,
    })
      .then((res) => {
        if (res.email) setEmail(res.email);
        if (res.ready) {
          setStage('reset');
        } else {
          setStage('error');
          setErrorMsg("Tiklash havolasi noto'g'ri yoki muddati tugagan.");
        }
      })
      .catch((err) => {
        setStage('error');
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Tiklash havolasi muddati tugagan yoki noto'g'ri."
        );
      });
  }, [hasCallbackParams, authCode, tokenHash, localToken, queryEmail, verifyResetLink]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Elektron pochtani tekshiring');
      return;
    }
    const existingCooldown = getPasswordResetCooldownSeconds(parsed.data.email);
    if (existingCooldown > 0) {
      setCooldown(existingCooldown);
      setErrorMsg(`Qayta yuborish uchun ${existingCooldown} soniya kuting.`);
      return;
    }

    setBusy(true);
    try {
      const res = await requestReset(parsed.data.email);
      setEmail(res.email);
      setCooldown(res.cooldownSeconds);
      setPreviewData(
        res.previewCode || res.previewToken
          ? { code: res.previewCode, token: res.previewToken }
          : null
      );
      setPreviewInboxOpen(false);
      setStage('sent');
      toast.info("Agar hisob mavjud bo'lsa, tiklash xati yuborildi");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Tiklash so'rovini yuborishda xatolik"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!email || cooldown > 0) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await requestReset(email);
      setCooldown(res.cooldownSeconds);
      setPreviewData(
        res.previewCode || res.previewToken
          ? { code: res.previewCode, token: res.previewToken }
          : null
      );
      toast.success('Tiklash xati qayta yuborildi');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Qayta yuborishda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (stage === 'sent') {
      const otpParsed = verifyOtpSchema.safeParse({ code: otpCode });
      if (!otpParsed.success) {
        setErrorMsg(otpParsed.error.issues[0]?.message || '6 xonali kodni kiriting');
        return;
      }
    }

    const parsed = resetPasswordSchema.safeParse({
      password: newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Parol ma'lumotlarini tekshiring");
      return;
    }
    if (email && !evaluatePasswordStrength(parsed.data.password, email).checks.notEmail) {
      setErrorMsg("Parol elektron pochta manzilingiz qismidan iborat bo'lmasligi kerak");
      return;
    }

    setBusy(true);
    try {
      await finishPasswordReset({
        newPassword: parsed.data.password,
        email: email || undefined,
        code: stage === 'sent' ? otpCode : undefined,
        token: localToken,
      });
      toast.success('Parolingiz muvaffaqiyatli yangilandi!');
      setStage('success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Parolni yangilab bo'lmadi");
    } finally {
      setBusy(false);
    }
  };

  const restartRequestFlow = () => {
    setSearchParams({});
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', '/parolni-tiklash');
    }
    setErrorMsg(null);
    setOtpCode('');
    setNewPassword('');
    setConfirmPassword('');
    setStage('request');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <SeoHead
        title="Parolni tiklash — Avtora"
        description="Avtora hisobingiz parolini xavfsiz tarzda tiklang."
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5">
        {stage === 'verifying' && (
          <div className="py-6 text-center space-y-3">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-amber-500" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Tiklash havolasi tekshirilmoqda...
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Iltimos, biroz kuting.
            </p>
          </div>
        )}

        {stage === 'request' && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <KeyRound className="h-6 w-6" />
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                Parolni tiklash
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Ro&apos;yxatdan o&apos;tgan elektron pochta manzilingizni kiriting. Sizga parolni yangilash uchun xavfsiz havola yuboramiz.
              </p>
            </div>

            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Elektron pochta
                </label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ism@pochta.uz"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorMsg}</p>
              )}

              <Button type="submit" variant="amber" className="w-full" disabled={busy}>
                {busy ? 'Yuborilmoqda...' : 'Tiklash havolasini yuborish'}
              </Button>
            </form>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <Link
                to="/kirish"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kirish sahifasiga qaytish
              </Link>
            </div>
          </>
        )}

        {(stage === 'sent' || stage === 'reset') && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              {stage === 'sent' ? <MailCheck className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {stage === 'sent' ? 'Pochtangizni tekshiring' : "Yangi parol o'rnating"}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {stage === 'sent' ? (
                  <>
                    Agar <span className="font-semibold text-slate-900 dark:text-white">{email}</span> manzili tizimda mavjud bo&apos;lsa, parolni tiklash havolasi va 6 xonali kod yuborildi (15 daqiqa amal qiladi).
                  </>
                ) : (
                  <>
                    {email ? (
                      <>
                        <span className="font-semibold text-slate-900 dark:text-white">{email}</span> hisobi uchun kuchli yangi parol kiriting.
                      </>
                    ) : (
                      'Hisobingiz uchun kuchli yangi parol kiriting.'
                    )}
                  </>
                )}
              </p>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              {stage === 'sent' && (
                <div>
                  <label
                    htmlFor="reset-otp"
                    className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Pochtadagi 6 xonali kod
                  </label>
                  <Input
                    id="reset-otp"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="font-mono text-center text-lg tracking-widest"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="new-password"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Yangi parol
                </label>
                <PasswordInput
                  id="new-password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kamida 8 ta belgi"
                />
                <PasswordStrengthMeter password={newPassword} email={email} />
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Yangi parolni tasdiqlang
                </label>
                <PasswordInput
                  id="confirm-password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Parolni qayta kiriting"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorMsg}</p>
              )}

              <Button type="submit" variant="amber" className="w-full" disabled={busy}>
                <CheckCircle2 className="h-4 w-4" />
                {busy ? 'Saqlanmoqda...' : 'Yangi parolni saqlash'}
              </Button>
            </form>

            {stage === 'sent' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <button
                    type="button"
                    onClick={() => void handleResend()}
                    disabled={busy || cooldown > 0}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {cooldown > 0 ? `Qayta yuborish (${cooldown} s)` : 'Xatni qayta yuborish'}
                  </button>
                  <button
                    type="button"
                    onClick={restartRequestFlow}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Boshqa email
                  </button>
                </div>

                {!isSupabaseConfigured && previewData?.code && (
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
                          <span className="font-semibold">Tiklash kodi:</span>{' '}
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {previewData.code}
                          </span>
                        </p>
                        {previewData.token && (
                          <Link
                            to={`/parolni-tiklash?email=${encodeURIComponent(email)}&token=${encodeURIComponent(previewData.token)}`}
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            Xatdagi tiklash havolasini ochish →
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {stage === 'success' && (
          <div className="py-2 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Parol yangilandi
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Hisobingiz xavfsizligi uchun boshqa qurilmalardagi eski sessiyalar yakunlandi. Endi yangi parolingiz bilan tizimga kirishingiz mumkin.
            </p>
            <Button asChild variant="amber" className="w-full">
              <Link to="/kirish">Yangi parol bilan kirish</Link>
            </Button>
          </div>
        )}

        {stage === 'error' && (
          <div className="py-2 text-center space-y-4">
            <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Havola yaroqsiz yoki muddati tugagan
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {errorMsg || "Parolni tiklash havolasi faqat bir marta va 15 daqiqa davomida ishlaydi."}
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <Button type="button" variant="amber" onClick={restartRequestFlow}>
                Yangi tiklash havolasi so&apos;rash
              </Button>
              <Button asChild variant="outline">
                <Link to="/kirish">Kirish sahifasiga qaytish</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
