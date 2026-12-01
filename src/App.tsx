import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Navbar } from './components/Navbar';
import { Button } from './components/ui/button';
import { AppProvider } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { CabinetPage } from './pages/CabinetPage';
import { CarDetailPage } from './pages/CarDetailPage';
import { HomePage } from './pages/HomePage';
import { ListingsPage } from './pages/ListingsPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SellPage } from './pages/SellPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import {
  AboutPage,
  ContactPage,
  PrivacyPage,
  SafetyPage,
  TermsPage,
} from './pages/StaticPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        Sahifa topilmadi (404)
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Siz qidirayotgan sahifa ko&apos;chirilgan yoki mavjud emas.
      </p>
      <Button asChild variant="amber" className="mt-6">
        <Link to="/">Bosh sahifaga qaytish</Link>
      </Button>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/mashinalar" element={<ListingsPage />} />
              <Route path="/mashina/:id" element={<CarDetailPage />} />
              <Route path="/sotish" element={<SellPage />} />
              <Route path="/kirish" element={<AuthPage />} />
              <Route path="/tasdiqlash" element={<VerifyEmailPage />} />
              <Route path="/parolni-tiklash" element={<ResetPasswordPage />} />
              <Route path="/kabinet" element={<CabinetPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/biz-haqimizda" element={<AboutPage />} />
              <Route path="/xavfsizlik" element={<SafetyPage />} />
              <Route path="/aloqa" element={<ContactPage />} />
              <Route path="/shartlar" element={<TermsPage />} />
              <Route path="/maxfiylik" element={<PrivacyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
          <MobileBottomNav />
        </div>
        <Toaster position="bottom-right" richColors closeButton />
      </BrowserRouter>
    </AppProvider>
  );
}
