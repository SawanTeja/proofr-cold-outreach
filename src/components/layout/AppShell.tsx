"use client";

import React from "react";
import {
  Compass,
  FileText,
  Send,
  ShieldCheck,
  Sparkles,
  Lock,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkspaceTab = "discover" | "background" | "tracker" | "email-lab";

interface NavItem {
  id: WorkspaceTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface AppShellProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  candidateName?: string;
  founderCount?: number;
  trackedCount?: number;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  activeTab,
  onTabChange,
  candidateName,
  founderCount = 0,
  trackedCount = 0,
  headerAction,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems: NavItem[] = [
    {
      id: "discover",
      label: "Discover Founders",
      description: "Ranked Indian startup matches",
      icon: Compass,
      badge: founderCount > 0 ? founderCount : undefined,
    },
    {
      id: "background",
      label: "My Background",
      description: "CV upload & extracted facts",
      icon: FileText,
    },
    {
      id: "tracker",
      label: "Outreach Tracker",
      description: "Pipeline, drafts & follow-ups",
      icon: Send,
      badge: trackedCount > 0 ? trackedCount : undefined,
    },
    {
      id: "email-lab",
      label: "Email Discovery Lab",
      description: "Live DNS/MX & cost per 1,000",
      icon: ShieldCheck,
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  const handleSelectTab = (tab: WorkspaceTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-surface">
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-ink text-white flex items-center justify-center shadow-xs">
              <Sparkles className="h-4 w-4 text-indigo-300" />
            </div>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold tracking-tight text-ink">
                FoundrPath
              </div>
              <div className="text-[11px] font-medium text-ink-muted">
                India Startups · Outreach
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={cn(
                  "w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors",
                  isActive
                    ? "bg-accent-soft text-accent font-medium"
                    : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-accent" : "text-ink-muted"
                    )}
                  />
                  <span className="text-[13.5px] truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      "ml-2 px-1.5 py-0.5 text-[11px] font-mono rounded-md",
                      isActive
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-surface-subtle text-ink-muted"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Guardrail & Zero-Key Telemetry */}
        <div className="p-3.5 border-t border-border space-y-2.5">
          {candidateName && (
            <div className="px-3 py-2 rounded-lg bg-surface-subtle border border-border">
              <div className="text-[11px] text-ink-muted">Active Profile</div>
              <div className="text-[13px] font-medium text-ink truncate">
                {candidateName}
              </div>
            </div>
          )}

          <div className="px-3 py-2.5 rounded-lg bg-verified-soft/70 border border-emerald-200/70 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-800">
              <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Test Mode Locked</span>
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-700/90">
              Real founder addresses are blocked. Test sends route only to you
              or the zero-key preview sandbox.
            </p>
            <div className="pt-1 flex items-center gap-1.5 text-[10.5px] font-mono text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              0 API Keys · Open-Source Stack
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur-md border-b border-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink-secondary hover:bg-surface-subtle"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-[16px] font-semibold tracking-tight text-ink truncate">
                {activeNav.label}
              </h1>
              <p className="text-[12px] text-ink-muted truncate hidden sm:block">
                {activeNav.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-surface-subtle border border-border text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Zero-Key Engine
            </span>
            {headerAction}
          </div>
        </header>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-border bg-surface px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] text-left",
                    isActive
                      ? "bg-accent-soft text-accent font-medium"
                      : "text-ink-secondary hover:bg-surface-subtle"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Workspace Canvas */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
