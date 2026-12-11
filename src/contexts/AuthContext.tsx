import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabase, isSupabaseConfigured } from '../lib/supabase';
import { fetchMyAccountContext, signOutUser } from '../services/kbyouApi';
import type { AppRole, ComfortPrefs, Organizer, Profile } from '../types/kbyou';

interface AuthContextValue {
  loading: boolean;
  accountLoading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  roles: AppRole[];
  comfortPrefs: ComfortPrefs | null;
  organizer: Organizer | null;
  isVerifiedOrganizer: boolean;
  isModerator: boolean;
  isAdmin: boolean;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [accountLoading, setAccountLoading] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [comfortPrefs, setComfortPrefs] = useState<ComfortPrefs | null>(null);
  const [organizer, setOrganizer] = useState<Organizer | null>(null);

  const loadAccount = useCallback(async (userId: string) => {
    setAccountLoading(true);
    try {
      const ctx = await fetchMyAccountContext(userId);
      setProfile(ctx.profile);
      setRoles(ctx.roles);
      setComfortPrefs(ctx.comfortPrefs);
      setOrganizer(ctx.organizer);
    } catch (err) {
      console.error('Failed to load KBYOU account context:', err);
    } finally {
      setAccountLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabase();
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        await loadAccount(data.session.user.id);
      }
      if (mounted) setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(nextSession);
      if (nextSession?.user) {
        void loadAccount(nextSession.user.id);
      } else {
        setProfile(null);
        setRoles([]);
        setComfortPrefs(null);
        setOrganizer(null);
        setAccountLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadAccount]);

  const refreshAccount = useCallback(async () => {
    if (session?.user?.id) {
      await loadAccount(session.user.id);
    }
  }, [session?.user?.id, loadAccount]);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setSession(null);
    setProfile(null);
    setRoles([]);
    setComfortPrefs(null);
    setOrganizer(null);
    setIsPasswordRecovery(false);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const isAdmin = roles.includes('admin');
    const isModerator = isAdmin || roles.includes('moderator');
    const isVerifiedOrganizer =
      isAdmin ||
      roles.includes('verified_organizer') ||
      organizer?.verification_status === 'verified';

    return {
      loading,
      accountLoading,
      isPasswordRecovery,
      clearPasswordRecovery,
      session,
      user: session?.user ?? null,
      profile,
      roles,
      comfortPrefs,
      organizer,
      isVerifiedOrganizer,
      isModerator,
      isAdmin,
      refreshAccount,
      signOut,
    };
  }, [
    loading,
    accountLoading,
    isPasswordRecovery,
    clearPasswordRecovery,
    session,
    profile,
    roles,
    comfortPrefs,
    organizer,
    refreshAccount,
    signOut,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
