import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile } from '../types/car';

export const ADMIN_EMAIL = 'elow9020@gmail.com';

export interface AdminServerStatus {
  adminEmail: string;
  hasEnvPassword: boolean;
  isClaimed: boolean;
  bootstrapAvailable: boolean;
}

export class AdminSetupRequiredError extends Error {
  email: string;
  constructor(email: string, message?: string) {
    super(
      message ||
        "Admin paroli hali faollashtirilmagan. Birinchi marta kirish uchun admin parolini o'rnating."
    );
    this.name = 'AdminSetupRequiredError';
    this.email = email;
  }
}

// Held strictly in JS memory (never localStorage/sessionStorage)
let inMemoryAdminToken: string | null = null;
let inMemoryAdminUser: UserProfile | null = null;

export function getInMemoryAdminToken(): string | null {
  return inMemoryAdminToken;
}

export function getInMemoryAdminUser(): UserProfile | null {
  return inMemoryAdminUser;
}

export function clearAdminMemorySession(): void {
  inMemoryAdminToken = null;
  inMemoryAdminUser = null;
}

export async function getEffectiveBearerToken(): Promise<string | null> {
  if (inMemoryAdminToken) return inMemoryAdminToken;
  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        return data.session.access_token;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export async function fetchAdminStatus(): Promise<AdminServerStatus> {
  const res = await fetch('/api/admin/status');
  if (!res.ok) {
    throw new Error('Admin holatini tekshirib bo‘lmadi');
  }
  return (await res.json()) as AdminServerStatus;
}

export async function loginAdminWithServer(
  email: string,
  password: string
): Promise<UserProfile> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: UserProfile;
    code?: string;
    error?: string;
    remainingSeconds?: number;
  };

  if (res.status === 428 || body.code === 'ADMIN_NOT_CLAIMED') {
    throw new AdminSetupRequiredError(email, body.error);
  }
  if (!res.ok || !body.token || !body.user) {
    throw new Error(body.error || "Email yoki parol noto'g'ri");
  }

  inMemoryAdminToken = body.token;
  inMemoryAdminUser = body.user;
  return body.user;
}

export async function bootstrapAdminWithServer(
  email: string,
  password: string,
  confirmPassword: string
): Promise<UserProfile> {
  const res = await fetch('/api/admin/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, confirmPassword }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: UserProfile;
    error?: string;
  };

  if (!res.ok || !body.token || !body.user) {
    throw new Error(body.error || "Admin hisobini faollashtirib bo'lmadi");
  }

  inMemoryAdminToken = body.token;
  inMemoryAdminUser = body.user;
  return body.user;
}

export function isAdminSessionActive(): boolean {
  return Boolean(inMemoryAdminToken || inMemoryAdminUser);
}

export async function verifyInMemoryAdminSession(): Promise<UserProfile | null> {
  try {
    const headers: Record<string, string> = {};
    if (inMemoryAdminToken) {
      headers.Authorization = `Bearer ${inMemoryAdminToken}`;
    }
    const res = await fetch('/api/admin/session', {
      headers,
      credentials: 'same-origin',
    });
    if (!res.ok) {
      clearAdminMemorySession();
      return null;
    }
    const body = (await res.json()) as { authenticated?: boolean; user?: UserProfile | null };
    if (body.authenticated && body.user) {
      inMemoryAdminUser = body.user;
      return body.user;
    }
    clearAdminMemorySession();
    return null;
  } catch {
    return inMemoryAdminUser;
  }
}

export async function logoutAdminFromServer(): Promise<void> {
  clearAdminMemorySession();
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'same-origin',
    });
  } catch {
    // ignore network failure
  }
}

export async function changeServerAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const token = await getEffectiveBearerToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/admin/change-password', {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(body.error || "Parolni yangilab bo'lmadi");
  }
}
