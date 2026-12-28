import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HandCoins,
  Inbox,
  LayoutDashboard,
  MessageSquarePlus,
  PieChart,
  Receipt,
  Wallet,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types/finance';
import { formatMonthLabel } from '../utils/budget';
import { BrandMark } from './BrandMark';
import { UserMenu } from './UserMenu';

interface AppShellProps {
  activeView: AppView;
  currentMonthKey: string;
  user: User;
  isAdmin: boolean;
  syncBusy: boolean;
  onNavigate: (view: AppView) => void;
  onShiftMonth: (delta: number) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'commitments', label: 'Commitments', shortLabel: 'Bills', icon: Receipt },
  { id: 'spending', label: 'Spending', shortLabel: 'Spend', icon: Wallet },
  { id: 'plan', label: 'Savings Plan', shortLabel: 'Plan', icon: PieChart },
  { id: 'debts', label: 'Debts', shortLabel: 'Debts', icon: HandCoins },
];

export function AppShell({
  activeView,
  currentMonthKey,
  user,
  isAdmin,
  syncBusy,
  onNavigate,
  onShiftMonth,
  onSignOut,
  children,
}: AppShellProps) {
  const monthLabel = formatMonthLabel(currentMonthKey, true);

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] flex flex-col">
      {/* Top M3 Expressive Header (56px mobile, 68px desktop) */}
      <header className="m3-header sticky top-0 z-30 min-h-[56px] lg:min-h-[68px] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 shrink-0 border-b border-[var(--md-outline-variant)]/45">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <BrandMark className="h-8 w-8 shrink-0" />
          <span className="font-bold text-[16px] lg:text-[19px] tracking-[-0.02em] text-[var(--md-on-surface)] whitespace-nowrap hidden min-[420px]:inline">
            DuitFlow
          </span>
        </div>

        {/* Desktop Centered Pill Navigation Toolbar (M3 Expressive Floating Toolbar feel) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 bg-[var(--md-surface-low)] p-1.5 rounded-full border border-[var(--md-outline-variant)]/50"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[38px] px-3.5 xl:px-5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Action Cluster: Month Switcher + Feedback (+ Admin Inbox) + Profile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="inline-flex items-center rounded-full bg-[var(--md-surface-low)] border border-[var(--md-outline-variant)]/50 p-0.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => onShiftMonth(-1)}
              className="min-h-[30px] min-w-[26px] sm:min-w-[28px] inline-flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span
              data-testid="active-month-label"
              className="px-1.5 sm:px-2 font-num text-[11px] sm:text-xs font-bold text-[var(--md-on-surface)] whitespace-nowrap"
            >
              {monthLabel}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => onShiftMonth(1)}
              className="min-h-[30px] min-w-[26px] sm:min-w-[28px] inline-flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            data-testid="header-feedback-btn"
            aria-label="Feedback & Bug Reports"
            title="Feedback & Bug Reports"
            onClick={() => onNavigate('feedback')}
            className={`min-h-[34px] min-w-[34px] xl:px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'feedback'
                ? 'bg-[var(--md-primary-container)] border-[var(--md-primary)]/40 text-[var(--md-on-primary-container)]'
                : 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)]/50 text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            <MessageSquarePlus className="h-4 w-4 shrink-0" />
            <span className="hidden xl:inline">Feedback</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              data-testid="header-admin-feedback-btn"
              aria-label="Admin Feedback Inbox"
              title="View all feedback (Admin)"
              onClick={() => onNavigate('admin-feedback')}
              className={`min-h-[34px] min-w-[34px] xl:px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin-feedback'
                  ? 'bg-[var(--md-primary)] border-[var(--md-primary)] text-[var(--md-on-primary)]'
                  : 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)]/50 text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
              }`}
            >
              <Inbox className="h-4 w-4 shrink-0" />
              <span className="hidden xl:inline">Inbox</span>
            </button>
          )}

          <UserMenu
            user={user}
            syncBusy={syncBusy}
            onOpenSettings={() => onNavigate('settings')}
            onSignOut={onSignOut}
          />
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-10 flex flex-col">
        {children}
      </main>

      {/* Mobile M3 Expressive Bottom Navigation Bar (66px + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="m3-bottom-nav lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[66px] grid grid-cols-5 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="min-h-[52px] flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <span
                className={`inline-flex h-[30px] w-[54px] items-center justify-center rounded-full transition-all duration-200 ${
                  active
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  active
                    ? 'font-bold text-[var(--md-on-surface)]'
                    : 'font-medium text-[var(--md-on-surface-variant)]'
                }`}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
