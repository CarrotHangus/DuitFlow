import { useState } from 'react';
import { Check, Plus, SlidersHorizontal } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type AppView,
  type BudgetProfile,
  type Commitment,
  type Expense,
  type SavingsGoal,
} from '../types/finance';
import {
  formatCurrency,
  formatMonthLabel,
  type BudgetSummary,
  type MonthlyChartPoint,
} from '../utils/budget';
import {
  MonthlyCashflowChart,
  useM3ChartColors,
} from './ChartsPanel';
import { IncomeBreakdownRadial, type BreakdownItem } from './IncomeBreakdownRadial';
import { DashboardSavingsGoalsCard } from './SavingsGoalsSection';
import { EditMonthIncomeModal } from './EditMonthIncomeModal';

interface DashboardViewProps {
  profile: BudgetProfile;
  isCustomMonthIncome: boolean;
  currentMonthKey: string;
  summary: BudgetSummary;
  commitments: Commitment[];
  monthExpenses: Expense[];
  monthlySeries: MonthlyChartPoint[];
  savingsGoals: SavingsGoal[];
  onToggleCommitmentPaid: (id: string) => void;
  onSaveMonthIncome: (monthKey: string, monthlyIncome: number, sideIncome: number) => void;
  onResetMonthIncome: (monthKey: string) => void;
  onNavigate: (view: AppView) => void;
}

export function DashboardView({
  profile,
  isCustomMonthIncome,
  currentMonthKey,
  summary,
  commitments,
  monthExpenses,
  monthlySeries,
  savingsGoals,
  onToggleCommitmentPaid,
  onSaveMonthIncome,
  onResetMonthIncome,
  onNavigate,
}: DashboardViewProps) {
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const colors = useM3ChartColors();
  const { currency } = profile;
  const recentExpenses = [...monthExpenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  const sortedCommitments = [...commitments]
    .sort((a, b) => Number(a.isPaid) - Number(b.isPaid) || a.dueDay - b.dueDay)
    .slice(0, 4);

  const spentSlice = Math.max(0, Math.min(summary.actualSpent, summary.suggestedSpending));
  const remainingSlice = Math.max(0, summary.remainingToSpend);

  const sharePct = (val: number) =>
    summary.totalIncome > 0 ? Math.round((Math.max(0, val) / summary.totalIncome) * 100) : 0;

  const breakdownItems: BreakdownItem[] = [
    {
      key: 'commitments',
      label: 'Commitments',
      subtitle: `${sharePct(summary.totalCommitments)}% of income · ${commitments.length} ${
        commitments.length === 1 ? 'bill' : 'bills'
      }`,
      amount: summary.totalCommitments,
      sliceValue: Math.max(0, summary.totalCommitments),
      color: colors.commit,
      testId: 'kpi-commitments',
    },
    ...(spentSlice > 0
      ? [
          {
            key: 'spent',
            label: 'Spent So Far',
            subtitle: `${sharePct(spentSlice)}% of income · ${Math.round(
              summary.spendUtilizationPercent,
            )}% of budget`,
            amount: summary.actualSpent,
            sliceValue: spentSlice,
            color: colors.tertiary,
            amountColorClass: 'text-[var(--md-tertiary)]',
          },
        ]
      : []),
    {
      key: 'remaining',
      label: 'Left for Spending',
      subtitle: `${sharePct(remainingSlice)}% of income · Of ${formatCurrency(
        summary.suggestedSpending,
        currency,
      )} budget`,
      amount: summary.remainingToSpend,
      sliceValue: remainingSlice,
      color: colors.secondary,
      testId: 'kpi-remaining',
      amountColorClass:
        summary.remainingToSpend < 0 ? 'text-[var(--md-error)]' : 'text-[var(--md-secondary)]',
    },
    {
      key: 'savings',
      label: 'Planned Savings',
      subtitle: `${Math.round(summary.targetSavingsRate)}% target savings rate`,
      amount: summary.suggestedSavings,
      sliceValue: Math.max(0, summary.suggestedSavings),
      color: colors.primary,
      testId: 'kpi-savings',
      labelColorClass: 'text-[var(--md-primary)]',
      amountColorClass:
        summary.suggestedSavings <= 0 ? 'text-[var(--md-error)]' : 'text-[var(--md-primary)]',
    },
  ];

  const incomeSourceNote =
    profile.sideIncome > 0
      ? `Includes ${formatCurrency(profile.sideIncome, currency)} extra${isCustomMonthIncome ? ' · Custom' : ''}`
      : isCustomMonthIncome
      ? `Custom for ${formatMonthLabel(currentMonthKey)}`
      : 'Primary salary';

  return (
    <div className="flex flex-col gap-5 flex-1">
      {/* Expressive Hero Ribbon */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
            Monthly Cashflow
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIncomeModalOpen(true)}
            className="m3-btn-tonal inline-flex min-h-[42px] items-center gap-2 px-5 text-[13px] font-semibold whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Edit Income
          </button>
          <button
            type="button"
            onClick={() => onNavigate('spending')}
            className="m3-btn-filled inline-flex min-h-[42px] items-center gap-1.5 px-5 text-[13px] font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Log Expense
          </button>
        </div>
      </div>

      {/* Unified Monthly Income Breakdown Pie Chart Card */}
      <section aria-label="Monthly summary" className="m3-card p-5 sm:p-7 lg:p-8">
        <IncomeBreakdownRadial
          currency={currency}
          totalIncome={summary.totalIncome}
          incomeSourceNote={incomeSourceNote}
          items={breakdownItems}
          isDeficit={summary.commitmentHealth === 'deficit'}
          deficitColor={colors.error}
        />
      </section>

      {/* Fixed Commitments & Recent Spending Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Fixed Commitments */}
        <section className="m3-card p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
                Fixed Commitments
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                {formatCurrency(summary.paidCommitments, currency)} paid ·{' '}
                {formatCurrency(summary.unpaidCommitments, currency)} left
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('commitments')}
              className="text-xs font-bold text-[var(--md-primary)] hover:underline cursor-pointer shrink-0"
            >
              Manage
            </button>
          </div>

          {sortedCommitments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-4 text-center">
              <p className="text-xs text-[var(--md-on-surface-variant)]">No commitments added yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('commitments')}
                className="mt-2 text-xs font-bold text-[var(--md-primary)] hover:underline cursor-pointer"
              >
                Add first bill
              </button>
            </div>
          ) : (
            <ul className="m3-divide-soft flex-1">
              {sortedCommitments.map((item) => (
                <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label={
                      item.isPaid ? `Mark ${item.name} unpaid` : `Mark ${item.name} paid`
                    }
                    onClick={() => onToggleCommitmentPaid(item.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-all ${
                        item.isPaid
                          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                          : 'border-2 border-[var(--md-outline)] bg-transparent'
                      }`}
                    >
                      {item.isPaid && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span
                      className={`text-[13px] font-medium truncate ${
                        item.isPaid
                          ? 'text-[var(--md-on-surface-variant)] line-through opacity-75'
                          : 'text-[var(--md-on-surface)]'
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                  <span className="font-num text-[13px] font-semibold text-[var(--md-on-surface)] shrink-0">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Spending */}
        <section className="m3-card p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
                Recent Spending
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Latest variable expenses</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('spending')}
              className="text-xs font-bold text-[var(--md-primary)] hover:underline cursor-pointer shrink-0"
            >
              View All
            </button>
          </div>

          {recentExpenses.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-4 text-center">
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                No spending logged for this month yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('spending')}
                className="m3-btn-filled mt-3 inline-flex min-h-[38px] items-center gap-1.5 px-4 text-xs font-bold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                Log first expense
              </button>
            </div>
          ) : (
            <ul className="m3-divide-soft flex-1">
              {recentExpenses.map((exp) => {
                const catLabel =
                  EXPENSE_CATEGORIES.find((c) => c.id === exp.category)?.label ?? 'Other';
                return (
                  <li key={exp.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--md-on-surface)] truncate">
                        {exp.description}
                      </p>
                      <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                        {catLabel} · {exp.date}
                      </p>
                    </div>
                    <span className="font-num text-[13px] font-bold text-[var(--md-tertiary)] shrink-0">
                      -{formatCurrency(exp.amount, currency)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Multiple Saving Goals Overview */}
      <DashboardSavingsGoalsCard
        currency={currency}
        currentMonthKey={currentMonthKey}
        goals={savingsGoals}
        monthlySavingsAvailable={summary.suggestedSavings}
        onManageGoals={() => onNavigate('plan')}
      />

      {/* 6-Month Cashflow Stacked Card */}
      <section className="m3-card p-6 sm:p-7 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
              Monthly Cashflow
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              6-month view comparing commitments, variable spending, and net savings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3.5 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[var(--md-on-surface-variant)]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.commit }} />
              Commitments
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--md-tertiary)]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.tertiary }} />
              Spending
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--md-primary)]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.primary }} />
              Savings
            </span>
          </div>
        </div>

        <MonthlyCashflowChart currency={currency} monthlySeries={monthlySeries} />
      </section>

      {incomeModalOpen && (
        <EditMonthIncomeModal
          monthKey={currentMonthKey}
          currency={currency}
          monthlyIncome={profile.monthlyIncome}
          sideIncome={profile.sideIncome}
          isCustom={isCustomMonthIncome}
          onSave={onSaveMonthIncome}
          onResetToDefault={onResetMonthIncome}
          onClose={() => setIncomeModalOpen(false)}
        />
      )}
    </div>
  );
}
