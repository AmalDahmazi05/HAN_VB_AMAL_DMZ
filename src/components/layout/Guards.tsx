import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { PageLoader } from './PageLoader';

/** Exige une session. NB : la vraie protection des données est assurée par RLS. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: loc.pathname + loc.search }} />;
  return <>{children}</>;
}

/** Exige un rôle (admin / staff). Les non-autorisés sont renvoyés vers l'accueil. */
export function RequireRole({ role, children }: { role: 'admin' | 'staff'; children: ReactNode }) {
  const { user, loading, isAdmin, isStaff } = useAuth();
  const loc = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: loc.pathname + loc.search }} />;
  const ok = role === 'admin' ? isAdmin : isStaff;
  if (!ok) return <Navigate to="/" replace />;
  return <>{children}</>;
}
