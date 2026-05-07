// frontend/src/context/UserContext.tsx
// FIXES:
//   BUG-07  — Double-unwrap: api.ts handle() already strips res.data, then context
//             stripped res.data?.data AGAIN → undefined profile in most cases
//   BUG-17  — Duplicate `if (!session)` null-guard written twice in fetchProfile
//   BUG-18  — `isFetching` in useCallback dep array → callback recreated on every
//             toggle → useEffect re-fired in infinite loop

'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Session, AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase'; // shared singleton — no duplicate GoTrueClient
import { getUserProfile } from '../services/api';

interface UserProfile {
  id: string;
  user_id: string;
  full_name?: string;
  email?: string;
  health_goal?: string;
  diet_style?: string;
  onboarding_done?: boolean;
  weight_kg?: number;
  height_cm?: number;
  age?: number;
  gender?: string;
  activity_level?: string;
  [key: string]: unknown;
}

interface UserContextType {
  profile: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  loading: boolean;
  error: string | null;
  refetchProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType>({
  profile: null,
  session: null,
  isLoading: true,
  loading: true,
  error: null,
  refetchProfile: async () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile]     = useState<UserProfile | null>(null);
  const [session, setSession]     = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState<string | null>(null);

  // BUG-18 fix: `isFetching` removed from dependency array entirely.
  //             `fetchProfile` only depends on stable values — avoids infinite loop.
  const fetchProfile = useCallback(async (activeSession: Session | null) => {
    // BUG-17 fix: null-guard written only ONCE (was duplicated)
    if (!activeSession) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // BUG-07 fix: getUserProfile() → api.ts handle() already unwraps res.data.
      //             Result IS the profile object directly. Do NOT re-unwrap.
      console.log('[UserContext] fetchProfile: Starting profile fetch');
      const profileData = await getUserProfile();
      console.log('[UserContext] fetchProfile: Profile fetched successfully', profileData);

      // Cast to UserProfile — handle() guarantees shape matches when successful.
      setProfile((profileData as UserProfile) ?? null);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error('[UserContext] fetchProfile error:', {
        error: errorMsg,
        hasSession: !!activeSession,
        apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api',
      });
      
      // Set user-friendly error message
      setError(
        errorMsg.includes('Cannot reach') 
          ? 'Unable to connect to server. Is the backend running?' 
          : errorMsg
      );
    } finally {
      setIsLoading(false);
    }
  }, []); // BUG-18 fix: empty deps — stable reference, no re-creation on state changes

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session: s } }: { data: { session: Session | null } }) => {
      setSession(s);
      fetchProfile(s);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, s: Session | null) => {
        setSession(s);
        fetchProfile(s);
      }
    );

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const refetchProfile = useCallback(async () => {
    await fetchProfile(session);
  }, [fetchProfile, session]);

  return (
    <UserContext.Provider value={{ profile, session, isLoading, loading: isLoading, error, refetchProfile }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}

export default UserContext;
