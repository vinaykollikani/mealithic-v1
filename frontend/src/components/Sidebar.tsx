'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  Utensils,
  BarChart3,
  Bot,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useUser } from '@/context/UserContext';
import { supabase } from '@/lib/supabase';
import Logo from '../../public/MealilthicLogoWhite.svg';

interface SidebarProps {
  activePage: 'dashboard' | 'meal-plan' | 'recipes' | 'insights' | 'chatbot' | 'temporary-conditions' | 'settings' | 'admin';
}

export default function Sidebar({ activePage }: SidebarProps) {
  const { profile } = useUser();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { id: 'meal-plan', label: 'My Meal Plan', icon: Calendar, href: '/meal-plan' },
    { id: 'recipes', label: 'Recipes', icon: Utensils, href: '/recipes' },
    { id: 'insights', label: 'Insights', icon: BarChart3, href: '/insights' },
    ...(process.env.NEXT_PUBLIC_ENABLE_CHATBOT === 'true'
      ? [{ id: 'chatbot', label: 'Assistant', icon: Bot, href: '/chatbot' }]
      : []),
    { id: 'settings', label: 'Settings', icon: Settings, href: '/settings' },
    ...(profile?.is_admin
      ? [{ id: 'admin', label: 'Admin', icon: Shield, href: '/admin' }]
      : []),
  ];

  const initials = (profile?.full_name || profile?.email || 'U')
    .split(/\s+/)
    .map(p => p[0]?.toUpperCase() || '')
    .slice(0, 2)
    .join('');

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-sidebar border-b border-border z-30 flex items-center justify-between px-4">
        <Link href="/dashboard" aria-label="Mealithic home">
          <Image src={Logo} alt="Mealithic" width={130} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="p-2 rounded-lg text-sidebar-foreground hover:bg-background/10 focus-visible:outline-2 focus-visible:outline-ring"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-20 pt-14 bg-black/40" onClick={() => setMobileOpen(false)}>
          <nav
            className="bg-sidebar w-64 h-full p-4 space-y-1 flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-sidebar-foreground hover:bg-background/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-auto flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground hover:bg-background/10"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </nav>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="w-55 bg-sidebar border-r border-border hidden md:flex flex-col fixed h-full z-20">
        <div className="p-6 flex items-center gap-2">
          <Link href="/dashboard">
            <Image src={Logo} alt="Mealithic" width={170} />
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-sidebar-foreground hover:bg-background/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-2">
          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center shrink-0 text-xs font-bold text-foreground">
              {initials}
            </div>
            <div className="overflow-hidden">
              <div className="font-semibold text-sm truncate text-sidebar-foreground">
                {profile?.full_name || 'Account'}
              </div>
              <div className="text-xs text-sidebar-foreground/70 truncate">
                {profile?.email || ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-sidebar-foreground/80 hover:bg-background/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
