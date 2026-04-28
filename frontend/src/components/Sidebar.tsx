// frontend/src/components/Sidebar.tsx
"use client";

import React from "react";
import Link  from "next/link";
import { LayoutDashboard, Calendar, Utensils, BarChart3, Bot, Stethoscope, Settings } from "lucide-react";
import { useUser } from "@/context/UserContext";

interface SidebarProps {
  activePage: 'dashboard' | 'meal-plan' | 'recipes' | 'insights' | 'chatbot' | 'temporary-conditions' | 'settings';
}

export default function Sidebar({ activePage }: SidebarProps) {
  // FIX m-04: Use context instead of per-mount API call
  const { profile } = useUser();

  const navItems = [
    { id: 'dashboard',           label: 'Dashboard',         icon: LayoutDashboard, href: '/dashboard' },
    { id: 'meal-plan',           label: 'My Meal Plan',       icon: Calendar,        href: '/meal-plan' },
    { id: 'recipes',             label: 'Recipes',            icon: Utensils,        href: '/recipes' },
    { id: 'insights',            label: 'Nutrition Insights', icon: BarChart3,       href: '/insights' },
    { id: 'chatbot',             label: 'AI Assistant',       icon: Bot,             href: '/chatbot' },
    { id: 'temporary-conditions',label: 'Temporary Cond.',    icon: Stethoscope,     href: '/temporary-conditions' },
    { id: 'settings',            label: 'Settings',           icon: Settings,        href: '/settings', spacing: true },
  ];

  return (
    <aside className="w-[220px] bg-sidebar border-r border-border hidden md:flex flex-col fixed h-full z-20 shadow-sm">
      <div className="p-6 flex items-center gap-2">
        <div className="bg-background p-2 rounded-lg">
          <LayoutDashboard className="w-6 h-6 text-foreground" />
        </div>
        <span className="font-bold text-xl font-poppins text-foreground tracking-tight">Mealithic</span>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const Icon     = item.icon;
          const isActive = activePage === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${
                item.spacing ? 'mt-0' : ''
              } ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-sidebar-foreground hover:bg-background hover:text-foreground'
              }`}
            >
              <Icon className="w-5 h-5" /> <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 p-2 hover:bg-background rounded-lg cursor-pointer transition-colors group">
          <div className="w-10 h-10 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0 border border-border group-hover:border-primary transition-colors">
            {profile ? (
              <img
                src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(profile.full_name)}`}
                alt="User Avatar"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-primary/10 animate-pulse" />
            )}
          </div>
          <div className="overflow-hidden">
            {profile ? (
              <>
                <div className="font-semibold text-sm truncate text-foreground">{profile.full_name}</div>
                <div className="text-xs text-foreground/80 truncate">{profile.email}</div>
              </>
            ) : (
              <div className="space-y-1.5">
                <div className="w-20 h-3.5 bg-primary/10 rounded animate-pulse" />
                <div className="w-16 h-2.5 bg-primary/10 rounded animate-pulse" />
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
