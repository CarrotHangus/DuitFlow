import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import {
  COMMITMENT_CATEGORIES,
  COMMITMENT_PRESETS,
  CURRENCY_META,
  type BudgetProfile,
  type Commitment,
  type CommitmentCategory,
  type CurrencyCode,
  type StrategyId,
} from '../types/finance';
import {
  buildStrategySuggestions,
  formatCurrency,
  getDaysInMonth,
  getStrategySplit,
  validateCommitmentInput,
  validateIncomeStep,
} from '../utils/budget';
import { generateId } from '../data/demoData';
import { BrandMark } from './BrandMark';

interface SetupWizardProps {
  initialProfile: BudgetProfile;
  initialCommitments: Commitment[];
  currentMonthKey: string;
  canCancel?: boolean;
  onCancel?: () => void;
  onLoadDemo: () => void;
  onComplete: (profile: BudgetProfile, commitments: Commitment[]) => void;
}

const CURRENCIES: CurrencyCode[] = ['MYR', 'USD', 'SGD', 'GBP', 'EUR'];

export function SetupWizard({
  initialProfile,
  initialCommitments,
  currentMonthKey,
  canCancel = false,
  onCancel,
  onLoadDemo,
  onComplete,
}: SetupWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [currency, setCurrency] = useState<CurrencyCode>(initialProfile.currency);
  const [monthlyIncomeText, setMonthlyIncomeText] = useState(
    initialProfile.monthlyIncome > 0 ? String(initialProfile.monthlyIncome) : '',
  );
  const [sideIncomeText, setSideIncomeText] = useState(
    initialProfile.sideIncome > 0 ? String(initialProfile.sideIncome) : '',
  );
  const [incomeError, setIncomeError] = useState<string | null>(null);

  const [commitments, setCommitments] = useState<Commitment[]>(initialCommitments);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<CommitmentCategory>('housing');
  const [newDueDay, setNewDueDay] = useState('1');
  const [commitmentError, setCommitmentError] = useState<string | null>(null);

  const [strategyId, setStrategyId] = useState<StrategyId>(initialProfile.strategyId);
  const [customSpendingPercent, setCustomSpendingPercent] = useState<number>(
    initialProfile.customSpendingPercent,
  );
  const [currentSavingsText, setCurrentSavingsText] = useState(
    initialProfile.currentSavings > 0 ? String(initialProfile.currentSavings) : '',
  );
  const [savingsGoalName, setSavingsGoalName] = useState(
    initialProfile.savingsGoalName || 'Emergency Fund',
  );
  const [savingsGoalTargetText, setSavingsGoalTargetText] = useState(
    initialProfile.savingsGoalTarget > 0 ? String(initialProfile.savingsGoalTarget) : '',
  );

  const primaryIncome = Number(monthlyIncomeText) || 0;
  const sideIncome = Number(sideIncomeText) || 0;
  const totalIncome = Math.max(0, primaryIncome) + Math.max(0, sideIncome);
  const totalCommitments = useMemo(
    () => commitments.reduce((sum, c) => sum + c.amount, 0),
    [commitments],
  );
  const leftAfterCommitments = totalIncome - totalCommitments;
  const commitmentRatio = totalIncome > 0 ? Math.round((totalCommitments / totalIncome) * 100) : 0;

  const suggestions = useMemo(
    () => buildStrategySuggestions(totalIncome, leftAfterCommitments, currentMonthKey),
    [totalIncome, leftAfterCommitments, currentMonthKey],
  );

  const activeSplit = getStrategySplit(strategyId, customSpendingPercent);
  const activeDisposable = Math.max(0, leftAfterCommitments);
  const activeSpending = Math.round(activeDisposable * activeSplit.spendingRatio * 100) / 100;
  const activeSavings = Math.round((activeDisposable - activeSpending) * 100) / 100;
  const daysInMonth = getDaysInMonth(currentMonthKey);
  const dailySafeSpend = Math.round((activeSpending / daysInMonth) * 100) / 100;

  const currencySymbol = CURRENCY_META[currency].symbol;

  function handleNextFromIncome(e: React.FormEvent) {
    e.preventDefault();
    const err = validateIncomeStep(primaryIncome, sideIncome);
    if (err) {
      setIncomeError(err);
      return;
    }
    setIncomeError(null);
    setStep(2);
  }

  function handleAddCommitment(e: React.FormEvent) {
    e.preventDefault();
    const amountVal = Number(newAmount);
    const dueVal = Number(newDueDay);
    const err = validateCommitmentInput(newName, amountVal, dueVal);
    if (err) {
      setCommitmentError(err);
      return;
    }
    setCommitmentError(null);
    setCommitments((prev) => [
      ...prev,
      {
        id: generateId('c'),
        name: newName.trim(),
        amount: amountVal,
        category: newCategory,
        dueDay: dueVal,
        isPaid: false,
      },
    ]);
    setNewName('');
    setNewAmount('');
  }

  function handleQuickPreset(preset: (typeof COMMITMENT_PRESETS)[number]) {
    const existing = commitments.some(
      (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
    );
    if (existing) return;
    const baseAmount =
      totalIncome > 0 ? Math.max(20, Math.round((totalIncome * preset.suggestedRatio) / 10) * 10) : 100;
    setCommitments((prev) => [
      ...prev,
      {
        id: generateId('c'),
        name: preset.name,
        amount: baseAmount,
        category: preset.category,
        dueDay: preset.dueDay,
        isPaid: false,
      },
    ]);
  }

  function handleUpdateCommitmentAmount(id: string, value: string) {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) return;
    setCommitments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, amount: num } : item)),
    );
  }

  function handleRemoveCommitment(id: string) {
    setCommitments((prev) => prev.filter((item) => item.id !== id));
  }

  function handleFinish() {
    const currentSavings = Math.max(0, Number(currentSavingsText) || 0);
    const savingsGoalTarget = Math.max(0, Number(savingsGoalTargetText) || 0);
    const profile: BudgetProfile = {
      currency,
      monthlyIncome: Math.max(0, primaryIncome),
      sideIncome: Math.max(0, sideIncome),
      strategyId,
      customSpendingPercent: Math.round(customSpendingPercent),
      currentSavings,
      savingsGoalName: savingsGoalName.trim() || 'Emergency Fund',
      savingsGoalTarget: savingsGoalTarget || Math.round(Math.max(totalCommitments * 6, totalIncome * 3)),
      onboardingCompleted: true,
    };
    onComplete(profile, commitments);
  }

  const steps = [
    { num: 1 as const, label: 'Income' },
    { num: 2 as const, label: 'Commitments' },
    { num: 3 as const, label: 'Plan & Save' },
  ];

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] flex flex-col">
      {/* Top command header */}
      <header className="m3-header sticky top-0 z-20 px-4 sm:px-8 h-[64px] flex items-center justify-between gap-4 border-b border-[var(--md-outline-variant)]/45">
        <div className="flex items-center gap-2.5 shrink-0">
          <BrandMark className="h-8 w-8" />
          <span className="font-bold text-[18px] tracking-[-0.02em] text-[var(--md-on-surface)] whitespace-nowrap">
            BajetKu
          </span>
        </div>

        <nav
          aria-label="Setup steps"
          className="hidden sm:flex items-center gap-1 bg-[var(--md-surface-low)] p-1.5 rounded-full border border-[var(--md-outline-variant)]/50"
        >
          {steps.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                aria-label={`Step ${s.num}: ${s.label}`}
                onClick={() => {
                  if (s.num < step || (s.num >= 2 && primaryIncome > 0)) {
                    setStep(s.num);
                  }
                }}
                className={`flex items-center gap-2 px-4 min-h-[34px] rounded-full text-xs whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--md-primary-container)] font-bold text-[var(--md-on-primary-container)]'
                    : done
                    ? 'font-semibold text-[var(--md-primary)] hover:bg-[var(--md-surface-high)]'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                    active
                      ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                      : done
                      ? 'bg-[var(--md-primary)]/15 text-[var(--md-primary)]'
                      : 'border border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : s.num}
                </span>
                {s.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {canCancel && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="m3-btn-tonal min-h-[36px] px-4 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Back to Dashboard
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadDemo}
              className="m3-btn-tonal min-h-[36px] px-4 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Try Sample Data
            </button>
          )}
        </div>
      </header>

      {/* Mobile step indicator */}
      <div className="sm:hidden bg-[var(--md-surface-low)] border-b m3-divider px-4 py-2.5 flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--md-on-surface)]">
          Step {step} of 3 · {steps[step - 1].label}
        </span>
        <div className="flex items-center gap-1.5">
          {steps.map((s) => (
            <span
              key={s.num}
              className={`h-2 rounded-full transition-all ${
                s.num <= step ? 'w-7 bg-[var(--md-primary)]' : 'w-3 bg-[var(--md-surface-highest)]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-7 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form card */}
          <div className="m3-card lg:col-span-7 p-6 sm:p-8">
            {step === 1 && (
              <form onSubmit={handleNextFromIncome} noValidate>
                <span className="meta-tag block" style={{ color: 'var(--md-primary)' }}>
                  Step 1 of 3
                </span>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--md-on-surface)] [text-wrap:balance]">
                  What is your monthly income?
                </h1>
                <p className="mt-2 text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                  Enter your regular take-home pay after tax. You can update this anytime as your income changes.
                </p>

                <div className="mt-6">
                  <span className="meta-tag block mb-2">Currency</span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {CURRENCIES.map((code) => {
                      const active = currency === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setCurrency(code)}
                          className={`min-h-[42px] text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            active
                              ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                              : 'rounded-[12px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6">
                  <label htmlFor="primary-income" className="block text-xs font-semibold text-[var(--md-on-surface)]">
                    Monthly take-home salary
                  </label>
                  <div className="mt-2 relative flex items-center">
                    <span className="absolute left-4 font-num text-sm font-bold text-[var(--md-on-surface-variant)] pointer-events-none">
                      {currencySymbol}
                    </span>
                    <input
                      id="primary-income"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      placeholder="e.g. 5500"
                      value={monthlyIncomeText}
                      onChange={(e) => {
                        setMonthlyIncomeText(e.target.value);
                        if (incomeError) setIncomeError(null);
                      }}
                      className="m3-input no-spin w-full min-h-[54px] pl-12 pr-4 font-num text-lg font-bold"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <label htmlFor="side-income" className="block text-xs font-semibold text-[var(--md-on-surface)]">
                    Extra or side income <span className="font-normal text-[var(--md-on-surface-variant)]">(optional)</span>
                  </label>
                  <div className="mt-2 relative flex items-center">
                    <span className="absolute left-4 font-num text-sm font-bold text-[var(--md-on-surface-variant)] pointer-events-none">
                      {currencySymbol}
                    </span>
                    <input
                      id="side-income"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={sideIncomeText}
                      onChange={(e) => {
                        setSideIncomeText(e.target.value);
                        if (incomeError) setIncomeError(null);
                      }}
                      className="m3-input no-spin w-full min-h-[50px] pl-12 pr-4 font-num text-base"
                    />
                  </div>
                </div>

                {incomeError && (
                  <p
                    role="alert"
                    className="mt-4 text-xs font-semibold text-[var(--md-on-error-container)] bg-[var(--md-error-container)] rounded-2xl px-4 py-3"
                  >
                    {incomeError}
                  </p>
                )}

                <div className="mt-8 flex items-center justify-between gap-4 pt-5 border-t m3-divider">
                  <div className="text-xs text-[var(--md-on-surface-variant)]">
                    Total monthly:{' '}
                    <span className="font-num font-bold text-[var(--md-on-surface)]">
                      {formatCurrency(totalIncome, currency)}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="m3-btn-filled inline-flex min-h-[46px] items-center gap-2 px-6 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Continue to Commitments
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 2 && (
              <div>
                <span className="meta-tag block" style={{ color: 'var(--md-primary)' }}>
                  Step 2 of 3
                </span>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--md-on-surface)] [text-wrap:balance]">
                  Add your monthly commitments
                </h1>
                <p className="mt-2 text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                  Include fixed bills you pay every month like rent, car loan, utilities, insurance, or subscriptions.
                </p>

                <div className="mt-5">
                  <span className="meta-tag block mb-2">Quick add common bills</span>
                  <div className="flex flex-wrap gap-2">
                    {COMMITMENT_PRESETS.map((preset) => {
                      const alreadyAdded = commitments.some(
                        (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
                      );
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => handleQuickPreset(preset)}
                          className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all whitespace-nowrap ${
                            alreadyAdded
                              ? 'bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)] opacity-60 cursor-default'
                              : 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] hover:brightness-95 cursor-pointer'
                          }`}
                        >
                          {alreadyAdded ? (
                            <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          {preset.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={handleAddCommitment}
                  noValidate
                  className="mt-6 pt-5 border-t m3-divider space-y-3.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                    <div className="sm:col-span-5">
                      <label htmlFor="commit-name" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                        Commitment name
                      </label>
                      <input
                        id="commit-name"
                        type="text"
                        placeholder="e.g. House Rent"
                        value={newName}
                        onChange={(e) => {
                          setNewName(e.target.value);
                          if (commitmentError) setCommitmentError(null);
                        }}
                        className="m3-input w-full min-h-[46px] px-3.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor="commit-amount" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                        Amount ({currencySymbol})
                      </label>
                      <input
                        id="commit-amount"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        placeholder="1500"
                        value={newAmount}
                        onChange={(e) => {
                          setNewAmount(e.target.value);
                          if (commitmentError) setCommitmentError(null);
                        }}
                        className="m3-input no-spin w-full min-h-[46px] px-3.5 font-num text-sm"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label htmlFor="commit-category" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                        Category
                      </label>
                      <select
                        id="commit-category"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as CommitmentCategory)}
                        className="m3-input w-full min-h-[46px] px-3.5 text-sm"
                      >
                        {COMMITMENT_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div className="w-28">
                      <label htmlFor="commit-due" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                        Due day (1–31)
                      </label>
                      <input
                        id="commit-due"
                        type="number"
                        min="1"
                        max="31"
                        value={newDueDay}
                        onChange={(e) => setNewDueDay(e.target.value)}
                        className="m3-input w-full min-h-[46px] px-3.5 font-num text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="m3-btn-tonal inline-flex min-h-[44px] items-center justify-center gap-1.5 px-5 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Add Commitment
                    </button>
                  </div>
                  {commitmentError && (
                    <p role="alert" className="text-xs font-semibold text-[var(--md-error)]">
                      {commitmentError}
                    </p>
                  )}
                </form>

                <div className="mt-6 border-t m3-divider pt-4">
                  {commitments.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[var(--md-on-surface-variant)]">
                      No commitments added yet. Use quick add above or enter your monthly bills.
                    </p>
                  ) : (
                    <ul className="m3-divide-soft" data-testid="wizard-commitments-list">
                      {commitments.map((item) => {
                        const catLabel =
                          COMMITMENT_CATEGORIES.find((c) => c.id === item.category)?.label ?? 'Other';
                        return (
                          <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-[var(--md-on-surface-variant)]">
                                {catLabel} · Due day {item.dueDay}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="relative flex items-center w-28 sm:w-32">
                                <span className="absolute left-3 text-xs font-num text-[var(--md-on-surface-variant)]">
                                  {currencySymbol}
                                </span>
                                <input
                                  aria-label={`Amount for ${item.name}`}
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={item.amount}
                                  onChange={(e) =>
                                    handleUpdateCommitmentAmount(item.id, e.target.value)
                                  }
                                  className="m3-input no-spin w-full min-h-[40px] pl-9 pr-3 text-right font-num text-sm"
                                />
                              </div>
                              <button
                                type="button"
                                aria-label={`Remove ${item.name}`}
                                onClick={() => handleRemoveCommitment(item.id)}
                                className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center hover:!bg-[var(--md-error-container)] hover:!text-[var(--md-on-error-container)] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {leftAfterCommitments < 0 && (
                  <div className="mt-4 rounded-2xl bg-[var(--md-error-container)] px-4 py-3 text-sm text-[var(--md-on-error-container)] font-medium">
                    Your commitments exceed your income by{' '}
                    <span className="font-num font-bold">
                      {formatCurrency(Math.abs(leftAfterCommitments), currency)}
                    </span>
                    . You can still continue, or adjust amounts first.
                  </div>
                )}

                <div className="mt-8 flex items-center justify-between gap-3 pt-5 border-t m3-divider">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="m3-btn-outlined inline-flex min-h-[44px] items-center gap-1.5 px-5 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="m3-btn-filled inline-flex min-h-[46px] items-center gap-2 px-6 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    See Suggestions
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <span className="meta-tag block" style={{ color: 'var(--md-primary)' }}>
                  Step 3 of 3
                </span>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--md-on-surface)] [text-wrap:balance]">
                  Choose your spending & savings plan
                </h1>
                <p className="mt-2 text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                  After commitments, you have{' '}
                  <span className="font-num font-bold text-[var(--md-on-surface)]">
                    {formatCurrency(leftAfterCommitments, currency)}
                  </span>{' '}
                  left this month. Pick how you want to split it.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3.5">
                  {suggestions.map((opt) => {
                    const selected = strategyId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStrategyId(opt.id)}
                        className={`w-full text-left p-5 cursor-pointer ${
                          selected
                            ? 'm3-strategy-active'
                            : 'bg-[var(--md-surface-low)] rounded-[24px] border border-transparent hover:bg-[var(--md-surface)] transition-all'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold">{opt.name}</span>
                              {opt.isRecommended && (
                                <span
                                  className={`text-xs font-bold ${
                                    selected ? 'opacity-85' : 'text-[var(--md-primary)]'
                                  }`}
                                >
                                  · Recommended
                                </span>
                              )}
                            </div>
                            <p
                              className={`mt-0.5 text-xs ${
                                selected ? 'opacity-85' : 'text-[var(--md-on-surface-variant)]'
                              }`}
                            >
                              {opt.tagline}
                            </p>
                          </div>
                          <span
                            className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                              selected
                                ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                                : 'border-2 border-[var(--md-outline-variant)]'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </span>
                        </div>
                        <div
                          className={`mt-3 pt-3 border-t grid grid-cols-3 gap-2 text-xs ${
                            selected ? 'border-[var(--md-primary)]/30' : 'm3-divider'
                          }`}
                        >
                          <div>
                            <span className={`block ${selected ? 'opacity-80' : 'text-[var(--md-on-surface-variant)]'}`}>
                              Spending ({Math.round(opt.spendingRatio * 100)}%)
                            </span>
                            <span className="font-num font-bold text-[var(--md-tertiary)] text-sm">
                              {formatCurrency(opt.recommendedSpending, currency)}
                            </span>
                          </div>
                          <div>
                            <span className={`block ${selected ? 'opacity-80' : 'text-[var(--md-on-surface-variant)]'}`}>
                              Savings ({Math.round(opt.savingsRatio * 100)}%)
                            </span>
                            <span
                              className={`font-num font-bold text-sm ${
                                selected ? 'text-[var(--md-on-primary-container)]' : 'text-[var(--md-primary)]'
                              }`}
                            >
                              {formatCurrency(opt.recommendedSavings, currency)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className={`block ${selected ? 'opacity-80' : 'text-[var(--md-on-surface-variant)]'}`}>
                              Daily limit
                            </span>
                            <span className="font-num font-bold text-sm">
                              {formatCurrency(opt.dailyAllowance, currency)}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  <div
                    className={`p-5 ${
                      strategyId === 'custom'
                        ? 'm3-strategy-active'
                        : 'bg-[var(--md-surface-low)] rounded-[24px] border border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setStrategyId('custom')}
                      className="w-full flex items-center justify-between text-left cursor-pointer"
                    >
                      <div>
                        <span className="text-sm font-bold">Custom Split</span>
                        <p
                          className={`text-xs ${
                            strategyId === 'custom'
                              ? 'opacity-85'
                              : 'text-[var(--md-on-surface-variant)]'
                          }`}
                        >
                          Slide to set your own balance between spending and savings.
                        </p>
                      </div>
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          strategyId === 'custom'
                            ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                            : 'border-2 border-[var(--md-outline-variant)]'
                        }`}
                      >
                        {strategyId === 'custom' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </button>
                    <div className="mt-4">
                      <div className="flex items-center justify-between font-num text-xs font-bold mb-3">
                        <span className="text-[var(--md-tertiary)]">Spend {customSpendingPercent}%</span>
                        <span className={strategyId === 'custom' ? 'text-[var(--md-on-primary-container)]' : 'text-[var(--md-primary)]'}>
                          Save {100 - customSpendingPercent}%
                        </span>
                      </div>
                      <input
                        aria-label="Custom spending percentage"
                        type="range"
                        min="10"
                        max="90"
                        step="5"
                        value={customSpendingPercent}
                        onChange={(e) => {
                          setStrategyId('custom');
                          setCustomSpendingPercent(Number(e.target.value));
                        }}
                        className="m3-range"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t m3-divider grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="wizard-current-savings" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                      Current savings ({currencySymbol})
                    </label>
                    <input
                      id="wizard-current-savings"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={currentSavingsText}
                      onChange={(e) => setCurrentSavingsText(e.target.value)}
                      className="m3-input no-spin w-full min-h-[46px] px-3.5 font-num text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="wizard-goal-name" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                      Savings goal
                    </label>
                    <input
                      id="wizard-goal-name"
                      type="text"
                      placeholder="Emergency Fund"
                      value={savingsGoalName}
                      onChange={(e) => setSavingsGoalName(e.target.value)}
                      className="m3-input w-full min-h-[46px] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="wizard-goal-target" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                      Target ({currencySymbol})
                    </label>
                    <input
                      id="wizard-goal-target"
                      type="number"
                      min="0"
                      step="any"
                      placeholder={String(Math.round(Math.max(totalCommitments * 6, totalIncome * 3)))}
                      value={savingsGoalTargetText}
                      onChange={(e) => setSavingsGoalTargetText(e.target.value)}
                      className="m3-input no-spin w-full min-h-[46px] px-3.5 font-num text-sm"
                    />
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between gap-3 pt-5 border-t m3-divider">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="m3-btn-outlined inline-flex min-h-[44px] items-center gap-1.5 px-5 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleFinish}
                    className="m3-btn-filled inline-flex min-h-[46px] items-center gap-2 px-6 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right column: live cashflow preview */}
          <aside className="m3-card lg:col-span-5 p-6 sm:p-7 lg:sticky lg:top-24">
            <span className="meta-tag block">Live Monthly Preview</span>
            <div className="mt-2.5 flex items-baseline justify-between gap-3">
              <span className="text-xs text-[var(--md-on-surface-variant)]">Total income</span>
              <span className="font-num text-2xl sm:text-[28px] font-bold text-[var(--md-on-surface)]">
                {formatCurrency(totalIncome, currency)}
              </span>
            </div>

            <div className="mt-5 h-3.5 w-full flex gap-1">
              {totalIncome > 0 && (
                <>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (totalCommitments / totalIncome) * 100)}%`,
                      backgroundColor: 'var(--md-commit)',
                    }}
                    title="Commitments"
                  />
                  {leftAfterCommitments > 0 && (
                    <>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${(activeSpending / totalIncome) * 100}%`,
                          backgroundColor: 'var(--md-tertiary)',
                        }}
                        title="Suggested spending"
                      />
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${(activeSavings / totalIncome) * 100}%`,
                          backgroundColor: 'var(--md-primary)',
                        }}
                        title="Suggested savings"
                      />
                    </>
                  )}
                </>
              )}
            </div>

            <div className="mt-5 m3-divide-soft text-xs">
              <div className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2.5 text-[var(--md-on-surface-variant)]">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: 'var(--md-commit)' }} />
                  Commitments ({commitmentRatio}%)
                </span>
                <span className="font-num font-bold text-[var(--md-on-surface)]">
                  {formatCurrency(totalCommitments, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2.5 text-[var(--md-on-surface-variant)]">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: 'var(--md-tertiary)' }} />
                  Left for spending
                </span>
                <span className="font-num font-bold text-[var(--md-tertiary)]">
                  {formatCurrency(activeSpending, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2.5 text-[var(--md-on-surface-variant)]">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: 'var(--md-primary)' }} />
                  Suggested savings
                </span>
                <span className="font-num font-bold text-[var(--md-primary)]">
                  {formatCurrency(activeSavings, currency)}
                </span>
              </div>
            </div>

            <div className="m3-tile mt-5 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--md-on-surface-variant)]">Safe daily spend</span>
                <span className="font-num font-bold text-[var(--md-on-surface)]">
                  {formatCurrency(dailySafeSpend, currency)} / day
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--md-on-surface-variant)]">12-month savings potential</span>
                <span className="font-num font-bold text-[var(--md-primary)]">
                  {formatCurrency(activeSavings * 12, currency)}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
