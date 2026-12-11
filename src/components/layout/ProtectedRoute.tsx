import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PageLoadingScreen } from '../ui/LoadingSkeleton';

interface ProtectedRouteProps {
  children: ReactNode;
  requireOnboarding?: boolean;
  requireOrganizer?: boolean;
  requireModerator?: boolean;
}

export function ProtectedRoute({
  children,
  requireOnboarding = true,
  requireOrganizer = false,
  requireModerator = false,
}: ProtectedRouteProps) {
  const { loading, user, profile, isVerifiedOrganizer, isModerator, organizer } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoadingScreen label="Verifying your KBYOU session..." />;
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (
    requireOnboarding &&
    profile &&
    !profile.onboarding_completed &&
    location.pathname !== '/onboarding'
  ) {
    return <Navigate to="/onboarding" replace />;
  }

  if (requireModerator && !isModerator) {
    return <Navigate to="/" replace />;
  }

  if (requireOrganizer && !isVerifiedOrganizer && !organizer) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
