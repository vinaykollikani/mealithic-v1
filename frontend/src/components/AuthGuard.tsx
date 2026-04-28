// frontend/src/components/AuthGuard.tsx
"use client";
import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/context/UserContext";

interface AuthGuardProps {
  children: React.ReactNode;
  /** Set to true on pages that are valid before onboarding completes (e.g. /onboarding) */
  skipOnboardingCheck?: boolean;
  /** Set to true on pages that require admin role */
  requireAdmin?: boolean;
}

export default function AuthGuard({
  children,
  skipOnboardingCheck = false,
  requireAdmin        = false,
}: AuthGuardProps) {
  const router   = useRouter();
  const pathname = usePathname();
  const { profile, loading: profileLoading } = useUser();
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/login");
      } else {
        setHasSession(true);
      }
      setSessionChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) router.push("/login");
    });

    return () => subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!sessionChecked || !hasSession) return;
    if (skipOnboardingCheck) return;

    if (!profileLoading && profile) {
      if (!profile.onboarding_done && pathname !== '/onboarding') {
        router.push("/onboarding");
      } else if (requireAdmin && !profile.is_admin) {
        router.push("/dashboard");
      }
    }
  }, [sessionChecked, hasSession, profileLoading, profile, pathname, skipOnboardingCheck, requireAdmin, router]);

  const isLoading = !sessionChecked || (!skipOnboardingCheck && profileLoading);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-primary">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-foreground-muted font-medium animate-pulse">Loading secure profile...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}