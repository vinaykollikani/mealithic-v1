'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Session, AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  getUserProfile,
  SafetyScreenRecord,
  UserCondition,
  UserProfileRecord,
} from '../services/api';

export interface HydratedProfile extends UserProfileRecord {
  conditions: UserCondition[];
  preferences?: {
    diet_preference?: string | null;
    cuisine_preferences?: string[] | null;
    allergies?: string[] | null;
  } | null;
  safety_screen?: SafetyScreenRecord | null;
  constraints?: Record<string, unknown> | null;
}

interface UserContextType {
  profile: HydratedProfile | null;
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
  const [profile, setProfile] = useState<HydratedProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async (activeSession: Session | null) => {
    if (!activeSession) {
      setProfile(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const env = await getUserProfile();
      // Properly unwrap { user, profile, preferences, safety_screen, conditions, constraints }
      const merged: HydratedProfile = {
        id: env.user.id,
        email: env.user.email,
        ...(env.profile || {}),
        conditions: env.conditions || [],
        preferences: env.preferences || null,
        safety_screen: env.safety_screen || null,
        constraints: env.constraints || null,
      };
      setProfile(merged);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setProfile(null);
      setError(
        errorMsg.includes('Cannot reach')
          ? 'Unable to connect to server. Is the backend running?'
          : errorMsg
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      void fetchProfile(s);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, s: Session | null) => {
        setSession(s);
        void fetchProfile(s);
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
