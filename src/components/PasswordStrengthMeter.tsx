import { Check, X } from 'lucide-react';
import { evaluatePasswordStrength } from '../utils/passwordSecurity';

interface PasswordStrengthMeterProps {
  password: string;
  email?: string;
}

export function PasswordStrengthMeter({ password, email }: PasswordStrengthMeterProps) {
  if (!password) return null;

  const { score, label, checks } = evaluatePasswordStrength(password, email);

  const barColor =
    score <= 1
      ? 'bg-red-500'
      : score === 2
        ? 'bg-amber-500'
        : score === 3
          ? 'bg-sky-500'
          : 'bg-emerald-500';

  const rules = [
    { ok: checks.minLength, text: 'Kamida 8 ta belgi' },
    { ok: checks.hasUpper, text: 'Katta harf (A–Z)' },
    { ok: checks.hasLower, text: 'Kichik harf (a–z)' },
    { ok: checks.hasDigit, text: 'Kamida 1 ta raqam' },
  ];

  return (
    <div className="mt-2 space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400">Parol xavfsizligi</span>
        <span
          className={`font-semibold ${
            score >= 4
              ? 'text-emerald-600 dark:text-emerald-400'
              : score === 3
                ? 'text-sky-600 dark:text-sky-400'
                : score === 2
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-red-600 dark:text-red-400'
          }`}
        >
          {label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              score >= step ? barColor : 'bg-slate-200 dark:bg-slate-700'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-0.5">
        {rules.map((r) => (
          <div
            key={r.text}
            className={`flex items-center gap-1.5 text-[11px] ${
              r.ok
                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {r.ok ? <Check className="h-3 w-3 shrink-0" /> : <X className="h-3 w-3 shrink-0 opacity-60" />}
            <span>{r.text}</span>
          </div>
        ))}
      </div>

      {(!checks.notCommon || !checks.notEmail) && (
        <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
          {!checks.notCommon
            ? 'Juda oddiy parol tanlandi — murakkabroq parol kiriting.'
            : "Parolda elektron pochta manzilingiz qismi bo'lmasligi kerak."}
        </p>
      )}
    </div>
  );
}
