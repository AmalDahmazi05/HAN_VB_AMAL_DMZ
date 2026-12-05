import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { I18nProvider, useI18n } from '@/i18n';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { AuthProvider } from '@/hooks/useAuth';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { PageLoader } from '@/components/layout/PageLoader';
import { RequireAuth, RequireRole } from '@/components/layout/Guards';
import { CustomCursor } from '@/components/brand/CustomCursor';
import { scrollToId, scrollTop, useSmoothScroll } from '@/hooks/useSmoothScroll';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import Home from '@/pages/Home';

// Pages chargées à la demande (code-splitting : accueil ultra léger)
const Login = lazy(() => import('@/pages/auth/Login'));
const Signup = lazy(() => import('@/pages/auth/Signup'));
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'));
const Register = lazy(() => import('@/pages/member/Register'));
const Profile = lazy(() => import('@/pages/member/Profile'));
const MemberFile = lazy(() => import('@/pages/member/MemberFile'));
const Planning = lazy(() => import('@/pages/member/Planning'));
const Announcements = lazy(() => import('@/pages/member/Announcements'));
const KitOrders = lazy(() => import('@/pages/member/KitOrders'));
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'));
const AdminMembers = lazy(() => import('@/pages/admin/Members'));
const AdminMemberDetail = lazy(() => import('@/pages/admin/MemberDetail'));
const AdminAnnouncements = lazy(() => import('@/pages/admin/AdminAnnouncements'));
const AdminSessions = lazy(() => import('@/pages/admin/AdminSessions'));
const AdminGallery = lazy(() => import('@/pages/admin/AdminGallery'));
const AdminMessages = lazy(() => import('@/pages/admin/Messages'));
const AdminRoles = lazy(() => import('@/pages/admin/Roles'));
const AdminAudit = lazy(() => import('@/pages/admin/Audit'));
const AdminExports = lazy(() => import('@/pages/admin/Exports'));
const AdminKits = lazy(() => import('@/pages/admin/AdminKits'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const NotFound = lazy(() => import('@/pages/NotFound'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

/** Remonte en haut à chaque page ; gère les ancres (/#contact). */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const t = setTimeout(() => scrollToId(id), 120);
      return () => clearTimeout(t);
    }
    scrollTop();
  }, [pathname, hash]);
  return null;
}

function Shell() {
  const { t, dir } = useI18n();
  const { theme } = useTheme();
  useSmoothScroll();
  return (
    <div className="flex min-h-dvh flex-col" dir={dir}>
      <a href="#main" className="skip-link">
        {t('common.skipToContent')}
      </a>
      <ScrollManager />
      <CustomCursor />
      <Header />
      <main id="main" className="flex-1" tabIndex={-1}>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <Toaster position={dir === 'rtl' ? 'top-left' : 'top-right'} richColors closeButton theme={theme} dir={dir} toastOptions={{ className: 'rounded-2xl' }} />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <ThemeProvider>
          <AuthProvider>
            <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <Routes>
                  <Route element={<Shell />}>
                    <Route index element={<Home />} />
                    <Route path="connexion" element={<Login />} />
                    <Route path="creer-un-compte" element={<Signup />} />
                    <Route path="reinitialiser" element={<ResetPassword />} />
                    <Route path="confidentialite" element={<Privacy />} />
                    <Route path="inscription" element={<RequireAuth><Register /></RequireAuth>} />
                    <Route path="inscription/:memberId" element={<RequireAuth><Register /></RequireAuth>} />
                    <Route path="espace" element={<RequireAuth><Profile /></RequireAuth>} />
                    <Route path="espace/dossier/:id" element={<RequireAuth><MemberFile /></RequireAuth>} />
                    <Route path="planning" element={<RequireAuth><Planning /></RequireAuth>} />
                    <Route path="annonces" element={<RequireAuth><Announcements /></RequireAuth>} />
                    <Route path="commander-une-tenue" element={<KitOrders />} />
                    <Route path="espace/tenues" element={<Navigate to="/commander-une-tenue" replace />} />
                    <Route path="admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
                      <Route index element={<AdminDashboard />} />
                      <Route path="membres" element={<AdminMembers />} />
                      <Route path="membres/:id" element={<AdminMemberDetail />} />
                      <Route path="annonces" element={<AdminAnnouncements />} />
                      <Route path="seances" element={<AdminSessions />} />
                      <Route path="galerie" element={<AdminGallery />} />
                      <Route path="messages" element={<AdminMessages />} />
                      <Route path="roles" element={<AdminRoles />} />
                      <Route path="journal" element={<AdminAudit />} />
                      <Route path="exports" element={<AdminExports />} />
                      <Route path="tenues" element={<AdminKits />} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </MotionConfig>
          </AuthProvider>
        </ThemeProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
