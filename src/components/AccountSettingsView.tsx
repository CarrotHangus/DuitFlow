import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Cloud,
  Database,
  Download,
  Loader2,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  CURRENCY_META,
  type BudgetProfile,
  type CurrencyCode,
} from '../types/finance';
import { validateIncomeStep } from '../utils/budget';
import { PIXEL_PALETTES, useTheme } from '../lib/theme';
import { UserAvatar } from './UserMenu';

const CURRENCIES: CurrencyCode[] = ['MYR', 'USD', 'SGD', 'GBP', 'EUR'];

interface AccountSettingsViewProps {
  user: User | null;
  profile: BudgetProfile;
  syncBusy: boolean;
  commitmentsCount: number;
  expensesCount: number;
  goalsCount: number;
  onBack: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onUpdatePreferences: (patch: {
    currency?: CurrencyCode;
    monthlyIncome?: number;
    sideIncome?: number;
  }) => void;
  onEditSetup: () => void;
  onExportData: () => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
}

export function AccountSettingsView({
  user,
  profile,
  syncBusy,
  commitmentsCount,
  expensesCount,
  goalsCount,
  onBack,
  onSignIn,
  onSignOut,
  onSyncNow,
  onUpdatePreferences,
  onEditSetup,
  onExportData,
  onLoadDemo,
  onResetAll,
}: AccountSettingsViewProps) {
  const { theme, palette, setTheme, setPalette } = useTheme();
  const currencySymbol = CURRENCY_META[profile.currency].symbol;

  const [incomeText, setIncomeText] = useState(String(profile.monthlyIncome));
  const [sideText, setSideText] = useState(String(profile.sideIncome));
  const [incomeError, setIncomeError] = useState<string | null>(null);
  const [incomeSaved, setIncomeSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setIncomeText(String(profile.monthlyIncome));
    setSideText(String(profile.sideIncome));
  }, [profile.monthlyIncome, profile.sideIncome]);

  function handleSaveIncome(e: React.FormEvent) {
    e.preventDefault();
    const primary = Number(incomeText);
    const side = sideText.trim() === '' ? 0 : Number(sideText);
    const err = validateIncomeStep(primary, side);
    if (err) {
      setIncomeError(err);
      return;
    }
    setIncomeError(null);
    onUpdatePreferences({
      monthlyIncome: Math.round(primary * 100) / 100,
      sideIncome: Math.round(side * 100) / 100,
    });
    setIncomeSaved(true);
    window.setTimeout(() => setIncomeSaved(false), 2000);
  }

  return (
    <div data-testid="account-settings-view" className="space-y-5 max-w-4xl mx-auto w-full">
      {/* Page Header */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-primary)] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>
        <div>
          <span className="meta-tag block">Preferences &amp; Cloud Sync</span>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
            Account Settings
          </h1>
        </div>
      </div>

      {/* Profile & Sync Card */}
      <section className="m3-card p-6 sm:p-7">
        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <UserAvatar user={user} sizeClass="h-16 w-16" textClass="text-xl" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[20px] font-bold text-[var(--md-on-surface)] truncate">
                    {user.displayName || 'DuitFlow User'}
                  </h2>
                  {user.emailVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-primary-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-on-primary-container)]">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  )}
                </div>
                {user.email && (
                  <p className="text-sm text-[var(--md-on-surface-variant)] truncate mt-0.5">
                    {user.email}
                  </p>
                )}
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--md-primary)]">
                  {syncBusy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Syncing your budget with the cloud...
                    </>
                  ) : (
                    <>
                      <Cloud className="h-3.5 w-3.5" />
                      Connected to Google · Auto-sync enabled
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={syncBusy}
                onClick={onSyncNow}
                className="m3-btn-tonal min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
                Sync Now
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="m3-btn-outlined min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold text-[var(--md-error)] border-[var(--md-error)]/40 hover:bg-[var(--md-error-container)]/60 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]">
                <UserIcon className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[19px] font-bold text-[var(--md-on-surface)]">
                  Using Guest Mode
                </h2>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5 leading-relaxed">
                  Your budget and saving goals are saved locally on this device. Sign in with Google to back them up and sync across devices.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="m3-btn-filled min-h-[44px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              Sign in with Google
            </button>
          </div>
        )}
      </section>

      {/* Financial Preferences Card */}
      <section className="m3-card p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">
              Budget Preferences
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Adjust your display currency or default monthly income for months without a custom amount.
            </p>
          </div>
          <button
            type="button"
            onClick={onEditSetup}
            className="m3-btn-tonal min-h-[38px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Re-run Setup Wizard
          </button>
        </div>

        {/* Currency Selector */}
        <div>
          <span className="meta-tag block mb-2">Preferred Currency</span>
          <div className="grid grid-cols-5 gap-2 max-w-md">
            {CURRENCIES.map((code) => {
              const active = profile.currency === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onUpdatePreferences({ currency: code })}
                  className={`min-h-[42px] text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                      : 'rounded-[12px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Income Quick Edit */}
        <form
          onSubmit={handleSaveIncome}
          noValidate
          className="pt-5 border-t m3-divider space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-monthly-income"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Default take-home salary ({currencySymbol})
              </label>
              <input
                id="settings-monthly-income"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={incomeText}
                onChange={(e) => {
                  setIncomeText(e.target.value);
                  if (incomeError) setIncomeError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm font-semibold"
              />
            </div>
            <div>
              <label
                htmlFor="settings-side-income"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Default extra / side income ({currencySymbol})
              </label>
              <input
                id="settings-side-income"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={sideText}
                onChange={(e) => {
                  setSideText(e.target.value);
                  if (incomeError) setIncomeError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm font-semibold"
              />
            </div>
          </div>

          {incomeError && (
            <p
              role="alert"
              className="rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs font-semibold text-[var(--md-on-error-container)]"
            >
              {incomeError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="m3-btn-filled min-h-[42px] inline-flex items-center gap-1.5 px-6 text-xs font-semibold cursor-pointer"
            >
              {incomeSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                  Income Saved
                </>
              ) : (
                'Save Income'
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Appearance Card */}
      <section className="m3-card p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">Appearance</h2>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
            Choose light or dark mode and personalize your Material 3 color palette.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <span className="meta-tag block mb-2.5">Theme Mode</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`min-h-[46px] inline-flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                    : 'rounded-[16px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)]'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`min-h-[46px] inline-flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                    : 'rounded-[16px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)]'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark
              </button>
            </div>
          </div>

          <div>
            <span className="meta-tag block mb-2.5">Color Palette</span>
            <div className="flex flex-wrap items-center gap-2.5">
              {PIXEL_PALETTES.map((p) => {
                const active = palette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Select ${p.label} palette`}
                    title={p.label}
                    onClick={() => setPalette(p.id)}
                    className={`relative h-10 w-10 rounded-full p-0.5 transition-transform cursor-pointer ${
                      active
                        ? 'ring-2 ring-[var(--md-primary)] ring-offset-2 ring-offset-[var(--md-surface-lowest)] scale-105'
                        : 'hover:scale-105'
                    }`}
                  >
                    <svg viewBox="0 0 36 36" className="h-full w-full rounded-full" aria-hidden="true">
                      <path d="M18,18 L18,0 A18,18 0 0,1 36,18 Z" fill={p.preview.primary} />
                      <path d="M18,18 L36,18 A18,18 0 0,1 18,36 Z" fill={p.preview.tertiary} />
                      <path d="M18,18 L18,36 A18,18 0 1,1 18,0 Z" fill={p.preview.secondary} />
                    </svg>
                    {active && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="h-4 w-4 rounded-full bg-[var(--md-surface-lowest)] inline-flex items-center justify-center shadow-sm">
                          <Check className="h-2.5 w-2.5 text-[var(--md-primary)]" strokeWidth={3} />
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Data & Privacy Card */}
      <section className="m3-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">
              Data &amp; Privacy
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Download a backup of your budget or start fresh on this device.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-surface-low)] px-3 py-1.5 text-[11px] font-semibold text-[var(--md-on-surface-variant)]">
            <Database className="h-3.5 w-3.5 text-[var(--md-primary)]" />
            {commitmentsCount} bills · {expensesCount} expenses · {goalsCount} goals
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportData}
            className="m3-btn-tonal min-h-[42px] inline-flex items-center gap-2 px-5 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export Backup (JSON)
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            className="m3-btn-outlined min-h-[42px] inline-flex items-center gap-2 px-5 text-xs font-semibold cursor-pointer"
          >
            Load Sample Data
          </button>
        </div>

        <div className="pt-4 border-t m3-divider flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[var(--md-on-surface)]">Reset all data</p>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Permanently erases all data stored locally and in the cloud, then reopens the setup wizard.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[var(--md-error-container)] px-4 text-xs font-bold text-[var(--md-on-error-container)] hover:brightness-95 transition-all whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="m3-btn-outlined min-h-[38px] px-4 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAll();
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--md-error)] px-4 text-xs font-bold text-white hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
