import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from '@/lib/supabase';
import type { Family, Profile, Role } from '@/lib/types';
import { emailToUsername, usernameToEmail } from '@/lib/username';

export type AuthUser = {
  id: string;
  username: string;
  email: string | null;
  familyId: string | null;
  familyName: string | null;
  role: Role;
};

type AuthContextValue = {
  user: AuthUser | null;
  profile: Profile | null;
  family: Family | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function friendlyError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes('invalid login credentials')) {
    return 'Usuario o contraseña incorrectos.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'La cuenta todavía no está confirmada.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many')) {
    return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  }

  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (session: Session | null) => {
    if (!session?.user) {
      setProfile(null);
      setFamily(null);
      setUser(null);
      return;
    }

    const authUser = session.user;

    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    const nextProfile = (profileData as Profile | null) ?? null;

    let nextFamily: Family | null = null;

    if (nextProfile?.family_id) {
      const { data: familyData } = await supabase
        .from('families')
        .select('*')
        .eq('id', nextProfile.family_id)
        .maybeSingle();

      nextFamily = (familyData as Family | null) ?? null;
    }

    setProfile(nextProfile);
    setFamily(nextFamily);
    setUser({
      id: authUser.id,
      username: nextProfile?.display_name ?? emailToUsername(authUser.email),
      email: authUser.email ?? null,
      familyId: nextProfile?.family_id ?? nextFamily?.id ?? null,
      familyName: nextFamily?.name ?? null,
      role: nextProfile?.role ?? 'member',
    });
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await loadProfile(data.session);
  }, [loadProfile]);

  useEffect(() => {
    let active = true;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      await loadProfile(data.session);
      setLoading(false);
    })();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (!active) return;
        void loadProfile(session);
        setLoading(false);
      }, 0);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (username: string, password: string) => {
    const normalized = username.trim().toLowerCase();

    if (!normalized) {
      return 'Ingresa tu usuario.';
    }
    if (!password) {
      return 'Ingresa tu contraseña.';
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(normalized),
      password,
    });

    if (error) {
      return friendlyError(error.message);
    }

    return null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setFamily(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, profile, family, loading, signIn, signOut, refresh }),
    [user, profile, family, loading, signIn, signOut, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return context;
}
