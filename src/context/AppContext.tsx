import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { bootstrapAdminWithServer, isAdminSessionActive } from '../services/adminSession';
import {
  changeAuthenticatedPassword,
  completePasswordReset,
  confirmEmailVerification,
  createOrUpdateCar,
  deleteCarListing,
  fetchAllCars,
  fetchFavorites,
  fetchMarketplaceStats,
  fetchReports,
  getCurrentSessionUser,
  incrementCarViews,
  renewCarListing,
  requestPasswordReset,
  resendVerificationEmail,
  signInAsDemoUser,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  submitCarReport,
  toggleFavoriteInStore,
  updateCarStatus,
  updateProfile,
  updateReportStatus,
  verifyPasswordResetContext,
} from '../services/marketplaceService';
import type {
  CarListing,
  CarReport,
  ListingStatus,
  MarketplaceStats,
  PasswordResetRequestResult,
  RegistrationResult,
  UserProfile,
} from '../types/car';
import { computeMarketplaceStats } from '../utils/carFilters';

type Theme = 'light' | 'dark';

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  cars: CarListing[];
  loadingCars: boolean;
  carsError: string | null;
  stats: MarketplaceStats;
  reloadCars: () => Promise<void>;
  user: UserProfile | null;
  loadingAuth: boolean;
  isRecoveryMode: boolean;
  isAdmin: boolean;
  favorites: string[];
  toggleFavorite: (carId: string) => Promise<void>;
  reports: CarReport[];
  reloadReports: () => Promise<void>;
  login: (email: string, password: string) => Promise<UserProfile>;
  bootstrapAdmin: (
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<UserProfile>;
  register: (payload: {
    email: string;
    password: string;
    full_name: string;
    phone: string;
    city: string;
  }) => Promise<RegistrationResult>;
  confirmEmail: (params: {
    email?: string;
    code?: string;
    token?: string;
    tokenHash?: string;
    authCode?: string;
  }) => Promise<UserProfile>;
  resendVerification: (email: string) => Promise<{ code?: string; token?: string }>;
  requestReset: (email: string) => Promise<PasswordResetRequestResult>;
  verifyResetLink: (params: {
    authCode?: string;
    tokenHash?: string;
    email?: string;
    token?: string;
  }) => Promise<{ email?: string; ready: boolean }>;
  finishPasswordReset: (params: {
    newPassword: string;
    email?: string;
    code?: string;
    token?: string;
  }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  loginWithGoogle: () => Promise<UserProfile | null>;
  loginAsDemo: (userId: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  saveProfile: (updates: { full_name: string; phone: string; city: string }) => Promise<void>;
  saveCarListing: (
    input: Omit<CarListing, 'id' | 'created_at' | 'views_count' | 'images'> & {
      id?: string;
      images: { id: string; url: string; is_cover: boolean; angle_label?: string }[];
    }
  ) => Promise<CarListing>;
  changeCarStatus: (carId: string, status: ListingStatus, reason?: string) => Promise<void>;
  renewListing: (carId: string) => Promise<void>;
  removeListing: (carId: string) => Promise<void>;
  recordView: (carId: string) => Promise<void>;
  addReport: (payload: { car_id: string; car_title: string; reason: string; details: string }) => Promise<void>;
  resolveReport: (reportId: string, status: 'open' | 'resolved' | 'dismissed') => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = localStorage.getItem('avtora_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [cars, setCars] = useState<CarListing[]>([]);
  const [loadingCars, setLoadingCars] = useState(true);
  const [carsError, setCarsError] = useState<string | null>(null);
  const [stats, setStats] = useState<MarketplaceStats>({
    totalListings: 0,
    activeListings: 0,
    soldListings: 0,
    registeredUsers: 0,
    verifiedListings: 0,
  });
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const recoveryModeRef = React.useRef(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [reports, setReports] = useState<CarReport[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('avtora_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const reloadCars = useCallback(async () => {
    setLoadingCars(true);
    setCarsError(null);
    try {
      const data = await fetchAllCars();
      setCars(data);
      const nextStats = await fetchMarketplaceStats(data);
      setStats(nextStats);
    } catch {
      setCarsError("E'lonlarni yuklashda xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setLoadingCars(false);
    }
  }, []);

  const reloadReports = useCallback(async () => {
    const data = await fetchReports();
    setReports(data);
  }, []);

  useEffect(() => {
    let mounted = true;
    const isInitialRecoveryUrl =
      typeof window !== 'undefined' &&
      (window.location.hash.includes('type=recovery') ||
        (window.location.pathname === '/parolni-tiklash' &&
          (window.location.search.includes('code=') ||
            window.location.search.includes('token_hash='))));
    if (isInitialRecoveryUrl) {
      recoveryModeRef.current = true;
      setIsRecoveryMode(true);
    }

    (async () => {
      try {
        const sessionUser = isInitialRecoveryUrl ? null : await getCurrentSessionUser();
        if (!mounted) return;
        if (!recoveryModeRef.current) {
          setUser(sessionUser);
        }
        const [carsData, favs] = await Promise.all([
          fetchAllCars(),
          fetchFavorites(recoveryModeRef.current ? null : sessionUser?.id),
        ]);
        const nextStats = await fetchMarketplaceStats(carsData);
        if (!mounted) return;
        setCars(carsData);
        setStats(nextStats);
        setFavorites(favs);
        if (!recoveryModeRef.current && (sessionUser?.roles.includes('admin') || sessionUser?.roles.includes('moderator'))) {
          const rep = await fetchReports();
          if (mounted) setReports(rep);
        }
      } catch {
        if (mounted) setCarsError("Ma'lumotlarni yuklashda xatolik yuz berdi.");
      } finally {
        if (mounted) {
          setLoadingCars(false);
          setLoadingAuth(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const isAdmin = Boolean(user?.roles.includes('admin') || user?.roles.includes('moderator'));

  const toggleFavorite = useCallback(
    async (carId: string) => {
      const next = await toggleFavoriteInStore(carId, favorites, user?.id);
      setFavorites(next);
      const added = next.includes(carId);
      toast.success(added ? "Sevimlilarga qo'shildi" : 'Sevimlilardan olib tashlandi');
    },
    [favorites, user?.id]
  );

  const login = useCallback(async (email: string, password: string) => {
    const logged = await signInWithEmail(email, password);
    setUser(logged);
    const [favs, latestCars] = await Promise.all([
      fetchFavorites(logged.id),
      fetchAllCars(),
    ]);
    setFavorites(favs);
    setCars(latestCars);
    if (logged.roles.includes('admin') || logged.roles.includes('moderator')) {
      const rep = await fetchReports();
      setReports(rep);
    }
    return logged;
  }, []);

  const bootstrapAdmin = useCallback(
    async (email: string, password: string, confirmPassword: string) => {
      const adminUser = await bootstrapAdminWithServer(email, password, confirmPassword);
      setUser(adminUser);
      const [favs, latestCars, rep] = await Promise.all([
        fetchFavorites(adminUser.id),
        fetchAllCars(),
        fetchReports(),
      ]);
      setFavorites(favs);
      setCars(latestCars);
      setReports(rep);
      return adminUser;
    },
    []
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        recoveryModeRef.current = true;
        setIsRecoveryMode(true);
        setUser(null);
        return;
      }
      if (isAdminSessionActive()) {
        return;
      }
      if (session?.user?.email_confirmed_at) {
        if (!recoveryModeRef.current) {
          void getCurrentSessionUser().then((u) => {
            if (!recoveryModeRef.current) setUser(u);
          });
        }
      } else if (!session) {
        recoveryModeRef.current = false;
        setIsRecoveryMode(false);
        setUser(null);
      }
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      full_name: string;
      phone: string;
      city: string;
    }) => {
      const result = await signUpWithEmail(payload);
      // Never activate user session until email verification is confirmed
      if (!result.requiresEmailVerification && result.user) {
        setUser(result.user);
      }
      return result;
    },
    []
  );

  const confirmEmail = useCallback(
    async (params: {
      email?: string;
      code?: string;
      token?: string;
      tokenHash?: string;
      authCode?: string;
    }) => {
      const verified = await confirmEmailVerification(params);
      setUser(verified);
      const favs = await fetchFavorites(verified.id);
      setFavorites(favs);
      return verified;
    },
    []
  );

  const resendVerification = useCallback(async (email: string) => {
    return resendVerificationEmail(email);
  }, []);

  const requestReset = useCallback(async (email: string) => {
    return requestPasswordReset(email);
  }, []);

  const verifyResetLink = useCallback(
    async (params: { authCode?: string; tokenHash?: string; email?: string; token?: string }) => {
      try {
        const res = await verifyPasswordResetContext(params);
        if (res.ready) {
          recoveryModeRef.current = true;
          setIsRecoveryMode(true);
          setUser(null);
        } else {
          recoveryModeRef.current = false;
          setIsRecoveryMode(false);
        }
        return res;
      } catch (err) {
        recoveryModeRef.current = false;
        setIsRecoveryMode(false);
        throw err;
      }
    },
    []
  );

  const finishPasswordReset = useCallback(
    async (params: { newPassword: string; email?: string; code?: string; token?: string }) => {
      const wasRecovery = recoveryModeRef.current;
      recoveryModeRef.current = true;
      try {
        await completePasswordReset(params);
        recoveryModeRef.current = false;
        setIsRecoveryMode(false);
        setUser(null);
      } catch (err) {
        recoveryModeRef.current = wasRecovery;
        throw err;
      }
    },
    []
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user?.email) throw new Error('Avval tizimga kiring');
      await changeAuthenticatedPassword(user.email, currentPassword, newPassword);
      toast.success("Parolingiz muvaffaqiyatli yangilandi");
    },
    [user?.email]
  );

  const loginWithGoogle = useCallback(async () => {
    const logged = await signInWithGoogle();
    if (logged) {
      setUser(logged);
      const favs = await fetchFavorites(logged.id);
      setFavorites(favs);
    }
    return logged;
  }, []);

  const loginAsDemo = useCallback(async (userId: string) => {
    const logged = await signInAsDemoUser(userId);
    setUser(logged);
    const favs = await fetchFavorites(logged.id);
    setFavorites(favs);
    if (logged.roles.includes('admin')) {
      const rep = await fetchReports();
      setReports(rep);
    }
    return logged;
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setReports([]);
    const publicCars = await fetchAllCars();
    setCars(publicCars);
    toast.info('Hisobdan chiqdingiz');
  }, []);

  const saveProfile = useCallback(
    async (updates: { full_name: string; phone: string; city: string }) => {
      if (!user) throw new Error('Avval tizimga kiring');
      const updated = await updateProfile(user.id, updates);
      setUser(updated);
      toast.success('Profil ma‘lumotlari saqlandi');
    },
    [user]
  );

  const saveCarListing = useCallback(
    async (
      input: Omit<CarListing, 'id' | 'created_at' | 'views_count' | 'images'> & {
        id?: string;
        images: { id: string; url: string; is_cover: boolean; angle_label?: string }[];
      }
    ) => {
      const saved = await createOrUpdateCar(input);
      setCars((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
      });
      return saved;
    },
    []
  );

  const changeCarStatus = useCallback(
    async (carId: string, status: ListingStatus, reason?: string) => {
      await updateCarStatus(carId, status, reason);
      setCars((prev) =>
        prev.map((c) =>
          c.id === carId
            ? {
                ...c,
                status,
                is_verified: status === 'active' ? true : c.is_verified,
                rejection_reason: status === 'rejected' ? (reason ?? null) : null,
              }
            : c
        )
      );
    },
    []
  );

  const renewListing = useCallback(async (carId: string) => {
    await renewCarListing(carId);
    const now = new Date().toISOString();
    setCars((prev) =>
      prev.map((c) => (c.id === carId && c.status === 'active' ? { ...c, created_at: now } : c))
    );
    toast.success("E'lon yangilandi va ro'yxat boshiga chiqarildi");
  }, []);

  const removeListing = useCallback(async (carId: string) => {
    await deleteCarListing(carId);
    setCars((prev) => prev.filter((c) => c.id !== carId));
    toast.success("E'lon o'chirildi");
  }, []);

  const recordView = useCallback(async (carId: string) => {
    await incrementCarViews(carId);
    setCars((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, views_count: c.views_count + 1 } : c))
    );
  }, []);

  const addReport = useCallback(
    async (payload: { car_id: string; car_title: string; reason: string; details: string }) => {
      const rep = await submitCarReport({
        ...payload,
        reporter_id: user?.id ?? null,
        reporter_name: user?.full_name ?? 'Mehmon',
      });
      setReports((prev) => [rep, ...prev]);
    },
    [user]
  );

  const resolveReport = useCallback(
    async (reportId: string, status: 'open' | 'resolved' | 'dismissed') => {
      await updateReportStatus(reportId, status);
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
    },
    []
  );

  const derivedStats: MarketplaceStats = React.useMemo(() => {
    if (cars.length === 0) return stats;
    const computed = computeMarketplaceStats(cars, stats.registeredUsers);
    return {
      ...computed,
      registeredUsers: Math.max(stats.registeredUsers, computed.registeredUsers),
    };
  }, [cars, stats]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        cars,
        loadingCars,
        carsError,
        stats: derivedStats,
        reloadCars,
        user,
        loadingAuth,
        isRecoveryMode,
        isAdmin,
        favorites,
        toggleFavorite,
        reports,
        reloadReports,
        login,
        bootstrapAdmin,
        register,
        confirmEmail,
        resendVerification,
        requestReset,
        verifyResetLink,
        finishPasswordReset,
        changePassword,
        loginWithGoogle,
        loginAsDemo,
        logout,
        saveProfile,
        saveCarListing,
        changeCarStatus,
        renewListing,
        removeListing,
        recordView,
        addReport,
        resolveReport,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
