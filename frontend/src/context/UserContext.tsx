"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { getUserProfile } from "@/services/api";
import { supabase } from "@/lib/supabase";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  age: number;
  gender: string;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  goal: string;
  activity_level: string;
  diet_style: string;
  cuisine: string;
  calorie_target: number;
  meal_frequency: number;
  onboarding_done: boolean;
  is_admin: boolean;
  conditions: Array<{
    id: number;
    name: string;
    severity: string;
    category: string;
  }>;
}

interface UserContextType {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType>({
  profile: null,
  loading: true,
  error: null,
  refreshProfile: async () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isFetching, setIsFetching] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (isFetching) return; // ✅ prevents spam

    setIsFetching(true);

    try {
      // Check if we have a session first to avoid unnecessary API calls
const {
  data: { session },
} = await supabase.auth.getSession();

if (!session) {
  setLoading(false);
  return; // ✅ DO NOT CALL API
}

      if (!session) {
        setLoading(false);
        setIsFetching(false);
        return;
      }

      setLoading(true);
      setError(null);

      const res = await getUserProfile();
      const profileData = res.data?.data || res.data;

      setProfile(profileData);

    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404) {
        setProfile(null);
      } else if (status !== 401) {
        setError(err?.response?.data?.error || 'Failed to load profile');
        setProfile(null); // ✅ prevents retry loops
      }
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  }, [isFetching]);

  useEffect(() => {
    if (initialized) return;

    fetchProfile();
    setInitialized(true);

    let timeout: any;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          fetchProfile();
        }, 500); // ✅ debounce
      }

      if (event === "SIGNED_OUT") {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [fetchProfile, initialized]);
  return (
    <UserContext.Provider
      value={{ profile, loading, error, refreshProfile: fetchProfile }}
    >
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);
