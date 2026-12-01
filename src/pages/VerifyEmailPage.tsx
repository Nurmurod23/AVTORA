import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, MailWarning } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Button } from '../components/ui/button';
import { useApp } from '../context/AppContext';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { confirmEmail, user, loadingAuth } = useApp();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const attemptedRef = useRef(false);

  useEffect(() => {
    const authCode = searchParams.get('code') || undefined;
    const tokenHash = searchParams.get('token_hash') || undefined;
    const token = searchParams.get('token') || undefined;
    const email = searchParams.get('email') || undefined;

    if (!authCode && !tokenHash && !token) {
      if (loadingAuth) return;
      if (user?.email_verified) {
        setStatus('success');
      } else {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const hashError = hashParams.get('error_description');
        setStatus('error');
        setErrorMessage(
          hashError
            ? "Tasdiqlash havolasi muddati tugagan yoki noto'g'ri."
            : "Tasdiqlash havolasi to'liq emas yoki noto'g'ri."
        );
      }
      return;
    }

    if (attemptedRef.current) return;
    attemptedRef.current = true;

    confirmEmail({ authCode, tokenHash, token, email })
      .then(() => {
        setStatus('success');
      })
      .catch((err) => {
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Tasdiqlash havolasi muddati tugagan yoki noto'g'ri."
        );
      });
  }, [searchParams, confirmEmail, user?.email_verified, loadingAuth]);

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <SeoHead
        title="Elektron pochtani tasdiqlash — Avtora"
        description="Avtora hisobingiz uchun elektron pochta manzilini tasdiqlash."
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center shadow-xs space-y-4">
        {status === 'verifying' && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-amber-500" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Elektron pochta tasdiqlanmoqda...
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Iltimos, biroz kuting.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Elektron pochta tasdiqlandi
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Hisobingiz muvaffaqiyatli faollashtirildi. Endi Avtora&apos;da e&apos;lon joylashingiz va barcha imkoniyatlardan foydalanishingiz mumkin.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
              <Button asChild variant="amber">
                <Link to="/kabinet">Kabinetga o&apos;tish</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/sotish">E&apos;lon joylash</Link>
              </Button>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <MailWarning className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Tasdiqlab bo&apos;lmadi
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{errorMessage}</p>
            <Button asChild variant="amber" className="mt-2">
              <Link to="/kirish">Kirish sahifasiga qaytish</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
