import { RotateCcw, SlidersHorizontal, Check } from 'lucide-react';
import {
  type BudgetProfile,
  type ExternalFund,
  type SavingsGoal,
  type StrategyId,
} from '../types/finance';
import {
  buildStrategySuggestions,
  formatCurrency,
  summarizeSavingsGoals,
  type BudgetSummary,
  type CategoryBudgetAllocation,
} from '../utils/budget';
import { SavingsGoalsHub } from './SavingsGoalsSection';
import { ExternalFundsSection } from './ExternalFundsSection';

interface PlanViewProps {
  profile: BudgetProfile;
  currentMonthKey: string;
  summary: BudgetSummary;
  categoryAllocations: CategoryBudgetAllocation[];
  savingsGoals: SavingsGoal[];
  externalFunds: ExternalFund[];
  onUpdateStrategy: (strategyId: StrategyId, customSpendingPercent: number) => void;
  onSaveGoal: (goal: SavingsGoal, isNew: boolean) => void;
  onDeleteGoal: (goalId: string) => void;
  onContributeGoal: (goalId: string, deltaAmount: number) => void;
  onAutoSplitGoals: () => void;
  onSaveFund: (fund: ExternalFund, isNew: boolean) => void;
  onDeleteFund: (fundId: string) => void;
  onAdjustFundBalance: (fundId: string, deltaAmount: number) => void;
  onEditSetup: () => void;
  onResetAll: () => void;
}

export function PlanView({
  profile,
  currentMonthKey,
  summary,
  categoryAllocations,
  savingsGoals,
  externalFunds,
  onUpdateStrategy,
  onSaveGoal,
  onDeleteGoal,
  onContributeGoal,
  onAutoSplitGoals,
  onSaveFund,
  onDeleteFund,
  onAdjustFundBalance,
  onEditSetup,
  onResetAll,
}: PlanViewProps) {
  const { currency } = profile;
  const suggestions = buildStrategySuggestions(
    summary.totalIncome,
    summary.leftAfterCommitments,
    currentMonthKey,
  );
  const goalsSummary = summarizeSavingsGoals(savingsGoals, summary.suggestedSavings);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="meta-tag block">Spending & Savings Guide</span>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
            Savings Plan
          </h1>
        </div>
        <button
          type="button"
          onClick={onEditSetup}
          className="m3-btn-tonal inline-flex min-h-[42px] items-center gap-2 px-5 text-[13px] font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Re-run Setup Wizard
        </button>
      </div>

      {/* 1. Multiple Saving Goals Hub */}
      <SavingsGoalsHub
        currency={currency}
        currentMonthKey={currentMonthKey}
        goals={savingsGoals}
        monthlySavingsAvailable={summary.suggestedSavings}
        emergencyFundTarget={summary.emergencyFundTarget}
        onSaveGoal={onSaveGoal}
        onDeleteGoal={onDeleteGoal}
        onContribute={onContributeGoal}
        onAutoSplit={onAutoSplitGoals}
      />

      {/* 2. Suggested Limits by Category */}
      <section className="m3-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
              Suggested Limits by Category
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Recommended cap for each spending category vs what you have logged so far.
            </p>
          </div>
          <span className="text-xs font-num text-[var(--md-on-surface-variant)] shrink-0">
            Total target:{' '}
            <strong className="text-[var(--md-on-surface)]">
              {formatCurrency(summary.suggestedSpending, currency)}
            </strong>
          </span>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {categoryAllocations.map((item) => {
            const over = item.actualAmount > item.suggestedAmount && item.suggestedAmount > 0;
            return (
              <li key={item.category}>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[var(--md-on-surface)]">{item.label}</span>
                  <span className="font-num text-[var(--md-on-surface-variant)]">
                    <span
                      className={`font-bold ${
                        over ? 'text-[var(--md-error)]' : 'text-[var(--md-on-surface)]'
                      }`}
                    >
                      {formatCurrency(item.actualAmount, currency)}
                    </span>{' '}
                    / {formatCurrency(item.suggestedAmount, currency)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[var(--md-surface-high)] overflow-hidden flex items-center">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, item.percentUsed)}%`,
                      backgroundColor: over ? 'var(--md-error)' : 'var(--md-primary)',
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. External Saving Funds (ASB, Tabung Haji, EPF, Fixed Deposit, etc.) */}
      <ExternalFundsSection
        currency={currency}
        funds={externalFunds}
        goalsTotalSaved={goalsSummary.totalSaved}
        onSaveFund={onSaveFund}
        onDeleteFund={onDeleteFund}
        onAdjustBalance={onAdjustFundBalance}
      />

      {/* 4. Expressive morphing strategy cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {suggestions.map((opt) => {
          const active = profile.strategyId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateStrategy(opt.id, Math.round(opt.spendingRatio * 100))}
              className={`text-left p-6 flex flex-col justify-between cursor-pointer ${
                active ? 'm3-strategy-active' : 'm3-strategy-idle'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2
                      className={`text-[18px] font-bold ${
                        active ? 'text-[var(--md-on-primary-container)]' : 'text-[var(--md-on-surface)]'
                      }`}
                    >
                      {opt.name}
                    </h2>
                    {opt.isRecommended && (
                      <p
                        className={`text-xs font-bold mt-0.5 ${
                          active ? 'text-[var(--md-on-primary-container)] opacity-85' : 'text-[var(--md-primary)]'
                        }`}
                      >
                        Recommended
                      </p>
                    )}
                  </div>
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all ${
                      active
                        ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                        : 'border-2 border-[var(--md-outline-variant)]'
                    }`}
                  >
                    {active && <Check className="h-4 w-4" strokeWidth={3} />}
                  </span>
                </div>
                <p
                  className={`mt-2.5 text-xs leading-relaxed ${
                    active ? 'text-[var(--md-on-primary-container)] opacity-85' : 'text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  {opt.tagline}
                </p>
              </div>

              <div
                className={`mt-5 pt-4 border-t space-y-2 text-xs ${
                  active ? 'border-[var(--md-primary)]/30' : 'm3-divider'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={active ? 'opacity-85' : 'text-[var(--md-on-surface-variant)]'}>
                    Spending ({Math.round(opt.spendingRatio * 100)}%)
                  </span>
                  <span className="font-num font-bold text-[var(--md-tertiary)]">
                    {formatCurrency(opt.recommendedSpending, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={active ? 'opacity-85' : 'text-[var(--md-on-surface-variant)]'}>
                    Monthly savings ({Math.round(opt.savingsRatio * 100)}%)
                  </span>
                  <span
                    className={`font-num font-bold ${
                      active ? 'text-[var(--md-on-primary-container)]' : 'text-[var(--md-primary)]'
                    }`}
                  >
                    {formatCurrency(opt.recommendedSavings, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={active ? 'opacity-85' : 'text-[var(--md-on-surface-variant)]'}>
                    Safe daily limit
                  </span>
                  <span className="font-num font-bold">
                    {formatCurrency(opt.dailyAllowance, currency)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* 5. Custom Allocation Slider & Reset Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="m3-card lg:col-span-8 p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">Custom Allocation</h2>
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                Fine-tune how your{' '}
                <span className="font-num font-bold text-[var(--md-on-surface)]">
                  {formatCurrency(Math.max(0, summary.leftAfterCommitments), currency)}
                </span>{' '}
                leftover is divided.
              </p>
            </div>
            <div className="text-sm font-num font-bold">
              <span className="text-[var(--md-tertiary)]">
                Spend {Math.round(summary.spendingRatio * 100)}%
              </span>
              <span className="text-[var(--md-on-surface-variant)]"> · </span>
              <span className="text-[var(--md-primary)]">
                Save {Math.round(summary.savingsRatio * 100)}%
              </span>
            </div>
          </div>
          <div className="py-2">
            <input
              aria-label="Custom spending share slider"
              type="range"
              min="10"
              max="90"
              step="5"
              value={
                profile.strategyId === 'custom'
                  ? profile.customSpendingPercent
                  : Math.round(summary.spendingRatio * 100)
              }
              onChange={(e) => onUpdateStrategy('custom', Number(e.target.value))}
              className="m3-range"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--md-on-surface-variant)]">
            <span>
              Suggested spending:{' '}
              <strong className="font-num text-[var(--md-tertiary)]">
                {formatCurrency(summary.suggestedSpending, currency)}
              </strong>{' '}
              ({formatCurrency(summary.weeklyAllowance, currency)}/week)
            </span>
            <span>
              Suggested savings:{' '}
              <strong className="font-num text-[var(--md-primary)]">
                {formatCurrency(summary.suggestedSavings, currency)}
              </strong>{' '}
              ({formatCurrency(summary.suggestedSavings * 12, currency)}/year)
            </span>
          </div>
        </section>

        <section className="lg:col-span-4 space-y-5">
          <div className="m3-card p-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[var(--md-on-surface)]">Start fresh</p>
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                Clear your local figures and restart setup.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--md-error-container)] px-4 text-xs font-bold text-[var(--md-on-error-container)] hover:brightness-95 transition-all whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
