'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';

interface AuthGuardProps {
  children: React.ReactNode;
  skipOnboardingCheck?: boolean;
  requireAdmin?: boolean;
}

export default function AuthGuard({
  children,
  skipOnboardingCheck = false,
  requireAdmin = false,
}: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { profile, isLoading: profileLoading } = useUser();

  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        setHasSession(false);
        router.replace('/login');
      } else {
        setHasSession(true);
      }
      setSessionChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setHasSession(false);
        router.replace('/login');
      } else {
        setHasSession(true);
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!sessionChecked || !hasSession || profileLoading) return;

    if (!skipOnboardingCheck && profile && profile.onboarding_done === false && pathname !== '/onboarding') {
      router.replace('/onboarding');
      return;
    }

    if (requireAdmin && (!profile || !profile.is_admin)) {
      router.replace('/dashboard');
    }
  }, [sessionChecked, hasSession, profileLoading, profile, pathname, skipOnboardingCheck, requireAdmin, router]);

  const waiting = !sessionChecked || !hasSession || (!skipOnboardingCheck && profileLoading) || (requireAdmin && !profile?.is_admin);

  if (waiting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-foreground/60">Checking session…</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}