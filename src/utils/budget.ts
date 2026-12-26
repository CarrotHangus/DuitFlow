import {
  BudgetProfile,
  Commitment,
  CURRENCY_META,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExternalFund,
  ExternalFundCategory,
  InstallmentCategory,
  InstallmentPlan,
  MonthlyIncome,
  MonthlySnapshot,
  PersonalDebt,
  PersonalDebtDirection,
  SavingsGoal,
  StrategyId,
  VALIDATION_LIMITS,
} from '../types/finance';

interface StrategySuggestion {
  id: Exclude<StrategyId, 'custom'>;
  name: string;
  tagline: string;
  spendingRatio: number; // share of leftover after commitments
  savingsRatio: number; // share of leftover after commitments
  recommendedSpending: number;
  recommendedSavings: number;
  dailyAllowance: number;
  weeklyAllowance: number;
  savingsRateOfIncome: number;
  isRecommended?: boolean;
}

export interface BudgetSummary {
  totalIncome: number;
  totalCommitments: number;
  paidCommitments: number;
  unpaidCommitments: number;
  commitmentRatio: number; // 0..100+
  commitmentHealth: 'healthy' | 'moderate' | 'high' | 'deficit';
  leftAfterCommitments: number;
  spendingRatio: number;
  savingsRatio: number;
  suggestedSpending: number;
  suggestedSavings: number;
  dailyAllowance: number;
  weeklyAllowance: number;
  actualSpent: number;
  remainingToSpend: number;
  projectedSavings: number; // leftover - actualSpent
  actualSavingsRate: number; // % of income based on actual spend so far
  targetSavingsRate: number; // % of income based on suggestedSavings
  spendUtilizationPercent: number;
  emergencyFundTarget: number; // 6x commitments (or 3x income if commitments == 0)
  emergencyFundMonthsAway: number | null;
  goalMonthsAway: number | null;
}

export interface CategoryBudgetAllocation {
  category: ExpenseCategory;
  label: string;
  color: string;
  suggestedAmount: number;
  actualAmount: number;
  percentUsed: number;
}

export interface MonthlyChartPoint {
  monthKey: string;
  label: string;
  income: number;
  commitments: number;
  spending: number;
  savings: number;
}

export interface ProjectionPoint {
  monthLabel: string;
  projectedTotal: number;
  baselineTotal: number;
}

export const STRATEGY_DEFINITIONS: {
  id: Exclude<StrategyId, 'custom'>;
  name: string;
  tagline: string;
  spendingRatio: number;
  savingsRatio: number;
  isRecommended?: boolean;
}[] = [
  {
    id: 'balanced',
    name: 'Balanced Split',
    tagline: 'Half to everyday spending, half straight to savings.',
    spendingRatio: 0.5,
    savingsRatio: 0.5,
    isRecommended: true,
  },
  {
    id: 'saver',
    name: 'Wealth Builder',
    tagline: 'Tighter lifestyle budget to grow savings faster.',
    spendingRatio: 0.35,
    savingsRatio: 0.65,
  },
  {
    id: 'flexible',
    name: 'Comfort First',
    tagline: 'More breathing room for dining, travel, and life.',
    spendingRatio: 0.65,
    savingsRatio: 0.35,
  },
];

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getDaysInMonth(monthKey: string): number {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return 30;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return new Date(year, month, 0).getDate();
}

export function formatMonthLabel(monthKey: string, includeYear = false): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
}

export function getCurrentMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getCurrentDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const date = new Date(Number(match[1]), Number(match[2]) - 1 + deltaMonths, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function resolveMonthIncome(
  _profile: BudgetProfile,
  monthlyIncomes: MonthlyIncome[],
  monthKey: string,
): { monthlyIncome: number; sideIncome: number; isCustom: boolean } {
  const override = monthlyIncomes.find((entry) => entry.monthKey === monthKey);
  if (override) {
    return {
      monthlyIncome: Math.max(0, Number.isFinite(override.monthlyIncome) ? override.monthlyIncome : 0),
      sideIncome: Math.max(0, Number.isFinite(override.sideIncome) ? override.sideIncome : 0),
      isCustom: true,
    };
  }
  return {
    monthlyIncome: 0,
    sideIncome: 0,
    isCustom: false,
  };
}

export function buildProfileForMonth(
  profile: BudgetProfile,
  monthlyIncomes: MonthlyIncome[],
  monthKey: string,
): BudgetProfile {
  const resolved = resolveMonthIncome(profile, monthlyIncomes, monthKey);
  return {
    ...profile,
    monthlyIncome: resolved.monthlyIncome,
    sideIncome: resolved.sideIncome,
  };
}

export function formatCurrency(amount: number, currency: CurrencyCode, compact = false): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.USD;
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (compact && abs >= 1000) {
    const k = abs / 1000;
    const formatted = k >= 100 ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, '');
    return `${sign}${meta.symbol}${formatted}k`;
  }
  const hasCents = Math.abs(abs - Math.round(abs)) >= 0.005;
  const numStr = abs.toLocaleString(meta.locale, {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
  return `${sign}${meta.symbol}${numStr}`;
}

function getStrategySplit(strategyId: StrategyId, customSpendingPercent: number): {
  spendingRatio: number;
  savingsRatio: number;
} {
  if (strategyId === 'custom') {
    const pct = clamp(Math.round(customSpendingPercent), 0, 100);
    return { spendingRatio: pct / 100, savingsRatio: (100 - pct) / 100 };
  }
  const def = STRATEGY_DEFINITIONS.find((s) => s.id === strategyId) ?? STRATEGY_DEFINITIONS[0];
  return { spendingRatio: def.spendingRatio, savingsRatio: def.savingsRatio };
}

export function buildStrategySuggestions(
  totalIncome: number,
  leftAfterCommitments: number,
  monthKey: string,
): StrategySuggestion[] {
  const days = getDaysInMonth(monthKey);
  const disposable = Math.max(0, leftAfterCommitments);

  return STRATEGY_DEFINITIONS.map((def) => {
    const recommendedSpending = roundMoney(disposable * def.spendingRatio);
    const recommendedSavings = roundMoney(disposable - recommendedSpending);
    const dailyAllowance = roundMoney(recommendedSpending / days);
    const weeklyAllowance = roundMoney(recommendedSpending / (days / 7));
    const savingsRateOfIncome =
      totalIncome > 0 ? roundMoney((recommendedSavings / totalIncome) * 100) : 0;

    return {
      ...def,
      recommendedSpending,
      recommendedSavings,
      dailyAllowance,
      weeklyAllowance,
      savingsRateOfIncome,
    };
  });
}

function getCommitmentHealth(
  commitmentRatio: number,
  leftAfterCommitments: number,
): BudgetSummary['commitmentHealth'] {
  if (leftAfterCommitments < 0) return 'deficit';
  if (commitmentRatio <= 50) return 'healthy';
  if (commitmentRatio <= 70) return 'moderate';
  return 'high';
}

function getMonthDiff(startMonthKey: string, targetMonthKey: string): number {
  const sMatch = /^(\d{4})-(\d{2})$/.exec(startMonthKey);
  const tMatch = /^(\d{4})-(\d{2})$/.exec(targetMonthKey);
  if (!sMatch || !tMatch) return 0;
  return (Number(tMatch[1]) - Number(sMatch[1])) * 12 + (Number(tMatch[2]) - Number(sMatch[2]));
}

export function isCommitmentPaidForMonth(commitment: Commitment, monthKey: string): boolean {
  if (Array.isArray(commitment.paidMonths)) {
    return commitment.paidMonths.includes(monthKey);
  }
  return Boolean(commitment.isPaid);
}

export function toggleCommitmentPaidMonths(
  commitment: Commitment,
  monthKey: string,
): { isPaid: boolean; paidMonths: string[] } {
  const existing = Array.isArray(commitment.paidMonths)
    ? commitment.paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))
    : [];
  const unique = new Set(existing);
  const nextPaid = !unique.has(monthKey);
  if (nextPaid) {
    unique.add(monthKey);
  } else {
    unique.delete(monthKey);
  }
  const sorted = Array.from(unique).sort();
  const capped = sorted.slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  return { isPaid: nextPaid, paidMonths: capped };
}

export function excludeCommitmentMonth(
  commitment: Commitment,
  monthKey: string,
): { isPaid: boolean; paidMonths: string[]; excludedMonths: string[] } {
  const existingExcluded = Array.isArray(commitment.excludedMonths)
    ? commitment.excludedMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))
    : [];
  const nextExcludedSet = new Set(existingExcluded);
  if (VALIDATION_LIMITS.monthKeyPattern.test(monthKey)) {
    nextExcludedSet.add(monthKey);
  }
  const excludedMonths = Array.from(nextExcludedSet)
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);

  const existingPaid = Array.isArray(commitment.paidMonths)
    ? commitment.paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))
    : [];
  const paidMonths = existingPaid
    .filter((mk) => mk !== monthKey)
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);

  return { isPaid: false, paidMonths, excludedMonths };
}

export function endCommitmentFromMonth(
  commitment: Commitment,
  monthKey: string,
): {
  shouldDeleteAll: boolean;
  endMonthKey: string;
  isPaid: boolean;
  paidMonths: string[];
  excludedMonths: string[];
} {
  const start = commitment.startMonthKey ?? '';
  if (start && monthKey <= start) {
    return {
      shouldDeleteAll: true,
      endMonthKey: '',
      isPaid: false,
      paidMonths: [],
      excludedMonths: [],
    };
  }
  const endMonthKey = shiftMonthKey(monthKey, -1);
  const existingPaid = Array.isArray(commitment.paidMonths)
    ? commitment.paidMonths.filter(
        (mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk) && mk < monthKey,
      )
    : [];
  const existingExcluded = Array.isArray(commitment.excludedMonths)
    ? commitment.excludedMonths.filter(
        (mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk) && mk < monthKey,
      )
    : [];
  return {
    shouldDeleteAll: false,
    endMonthKey,
    isPaid: false,
    paidMonths: Array.from(new Set(existingPaid))
      .sort()
      .slice(-VALIDATION_LIMITS.maxPaidMonthsList),
    excludedMonths: Array.from(new Set(existingExcluded))
      .sort()
      .slice(-VALIDATION_LIMITS.maxPaidMonthsList),
  };
}

export function resolveCommitmentsForMonth(
  commitments: Commitment[],
  monthKey: string,
): Commitment[] {
  return commitments
    .filter((item) => {
      if (item.monthKey) {
        return item.monthKey === monthKey;
      }
      if (item.startMonthKey && monthKey < item.startMonthKey) {
        return false;
      }
      if (item.endMonthKey && monthKey > item.endMonthKey) {
        return false;
      }
      if (Array.isArray(item.excludedMonths) && item.excludedMonths.includes(monthKey)) {
        return false;
      }
      return true;
    })
    .map((item) => ({
      ...item,
      monthKey: item.monthKey ?? '',
      startMonthKey: item.startMonthKey ?? '',
      endMonthKey: item.endMonthKey ?? '',
      paidMonths: Array.isArray(item.paidMonths) ? item.paidMonths : [],
      excludedMonths: Array.isArray(item.excludedMonths) ? item.excludedMonths : [],
      isPaid: isCommitmentPaidForMonth(item, monthKey),
    }));
}

interface InstallmentMonthStatus {
  plan: InstallmentPlan;
  endMonthKey: string;
  monthOffset: number;
  isActive: boolean;
  isUpcoming: boolean;
  currentInstallmentNumber: number;
  isPaidForMonth: boolean;
  paidCount: number;
  remainingMonths: number;
  remainingBalance: number;
  progressPercent: number;
  isCompleted: boolean;
}

export function getInstallmentMonthStatus(
  plan: InstallmentPlan,
  monthKey: string,
): InstallmentMonthStatus {
  const safeTotal = Math.max(1, Math.round(Number.isFinite(plan.totalMonths) ? plan.totalMonths : 1));
  const safePrior = clamp(
    Math.round(Number.isFinite(plan.priorPaidMonths) ? plan.priorPaidMonths : 0),
    0,
    safeTotal,
  );
  const paidKeys = Array.isArray(plan.paidMonthKeys)
    ? Array.from(new Set(plan.paidMonthKeys.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
    : [];
  const monthOffset = getMonthDiff(plan.startMonthKey, monthKey);
  const endMonthKey = shiftMonthKey(plan.startMonthKey, safeTotal - 1);
  const isUpcoming = monthOffset < 0;
  const isActive = monthOffset >= 0 && monthOffset < safeTotal;
  const currentInstallmentNumber = isActive ? monthOffset + 1 : isUpcoming ? 0 : safeTotal;
  const isPaidForMonth = paidKeys.includes(monthKey);
  const paidCount = clamp(safePrior + paidKeys.length, 0, safeTotal);
  const remainingMonths = Math.max(0, safeTotal - paidCount);
  const monthlyAmt = Math.max(0, Number.isFinite(plan.monthlyAmount) ? plan.monthlyAmount : 0);
  const remainingBalance = roundMoney(remainingMonths * monthlyAmt);
  const progressPercent = roundMoney((paidCount / safeTotal) * 100);
  const isCompleted = paidCount >= safeTotal;

  return {
    plan,
    endMonthKey,
    monthOffset,
    isActive,
    isUpcoming,
    currentInstallmentNumber,
    isPaidForMonth,
    paidCount,
    remainingMonths,
    remainingBalance,
    progressPercent,
    isCompleted,
  };
}

export function toggleInstallmentPaidMonths(
  plan: InstallmentPlan,
  monthKey: string,
): string[] {
  const existing = Array.isArray(plan.paidMonthKeys)
    ? plan.paidMonthKeys.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))
    : [];
  const unique = new Set(existing);
  if (unique.has(monthKey)) {
    unique.delete(monthKey);
  } else {
    unique.add(monthKey);
  }
  return Array.from(unique).sort().slice(-VALIDATION_LIMITS.maxPaidMonthsList);
}

interface InstallmentsMonthSummary {
  statuses: InstallmentMonthStatus[];
  activeStatuses: InstallmentMonthStatus[];
  activeMonthlyTotal: number;
  activePaidTotal: number;
  totalRemainingBalance: number;
  completedCount: number;
  totalCount: number;
}

export function summarizeInstallmentsForMonth(
  plans: InstallmentPlan[],
  monthKey: string,
): InstallmentsMonthSummary {
  const statuses = plans
    .map((plan) => getInstallmentMonthStatus(plan, monthKey))
    .sort((a, b) => a.plan.dueDay - b.plan.dueDay || a.plan.name.localeCompare(b.plan.name));
  const activeStatuses = statuses.filter((s) => s.isActive && !s.isCompleted);
  const activeMonthlyTotal = roundMoney(
    statuses
      .filter((s) => s.isActive)
      .reduce((sum, s) => sum + Math.max(0, s.plan.monthlyAmount), 0),
  );
  const activePaidTotal = roundMoney(
    statuses
      .filter((s) => s.isActive && s.isPaidForMonth)
      .reduce((sum, s) => sum + Math.max(0, s.plan.monthlyAmount), 0),
  );
  const totalRemainingBalance = roundMoney(
    statuses.reduce((sum, s) => sum + s.remainingBalance, 0),
  );
  const completedCount = statuses.filter((s) => s.isCompleted).length;

  return {
    statuses,
    activeStatuses,
    activeMonthlyTotal,
    activePaidTotal,
    totalRemainingBalance,
    completedCount,
    totalCount: statuses.length,
  };
}

export function validateInstallmentInput(input: {
  name: string;
  provider?: string;
  category?: InstallmentCategory;
  monthlyAmount: number;
  totalMonths: number;
  priorPaidMonths: number;
  startMonthKey: string;
  dueDay: number;
}): string | null {
  const trimmedName = input.name.trim();
  if (!trimmedName) return 'Enter a name for this installment plan.';
  if (trimmedName.length > VALIDATION_LIMITS.maxNameLength) {
    return `Name must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (input.provider && input.provider.trim().length > VALIDATION_LIMITS.maxNameLength) {
    return `Provider must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (!Number.isFinite(input.monthlyAmount) || input.monthlyAmount <= 0) {
    return 'Monthly amount must be greater than 0.';
  }
  if (input.monthlyAmount > VALIDATION_LIMITS.maxAmount) {
    return 'Monthly amount exceeds the supported maximum.';
  }
  if (
    !Number.isFinite(input.totalMonths) ||
    !Number.isInteger(input.totalMonths) ||
    input.totalMonths < 1 ||
    input.totalMonths > VALIDATION_LIMITS.maxInstallmentMonths
  ) {
    return `Total months must be a whole number between 1 and ${VALIDATION_LIMITS.maxInstallmentMonths}.`;
  }
  if (
    !Number.isFinite(input.priorPaidMonths) ||
    !Number.isInteger(input.priorPaidMonths) ||
    input.priorPaidMonths < 0 ||
    input.priorPaidMonths > input.totalMonths
  ) {
    return `Already paid months must be between 0 and ${input.totalMonths}.`;
  }
  if (!VALIDATION_LIMITS.monthKeyPattern.test(input.startMonthKey)) {
    return 'Choose a valid start month.';
  }
  if (!Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 31) {
    return 'Due day must be between 1 and 31.';
  }
  return null;
}

export function calculateBudgetSummary(
  profile: BudgetProfile,
  commitments: Commitment[],
  monthExpenses: Expense[],
  monthKey: string,
  installments: InstallmentPlan[] = [],
): BudgetSummary {
  const days = getDaysInMonth(monthKey);
  const totalIncome = roundMoney(Math.max(0, profile.monthlyIncome) + Math.max(0, profile.sideIncome));
  const installmentSummary = summarizeInstallmentsForMonth(installments, monthKey);
  const billsTotal = roundMoney(commitments.reduce((sum, item) => sum + Math.max(0, item.amount), 0));
  const billsPaid = roundMoney(
    commitments.filter((c) => c.isPaid).reduce((sum, item) => sum + Math.max(0, item.amount), 0),
  );
  const totalCommitments = roundMoney(billsTotal + installmentSummary.activeMonthlyTotal);
  const paidCommitments = roundMoney(billsPaid + installmentSummary.activePaidTotal);
  const unpaidCommitments = roundMoney(Math.max(0, totalCommitments - paidCommitments));
  const leftAfterCommitments = roundMoney(totalIncome - totalCommitments);
  const commitmentRatio = totalIncome > 0 ? roundMoney((totalCommitments / totalIncome) * 100) : totalCommitments > 0 ? 100 : 0;
  const commitmentHealth = getCommitmentHealth(commitmentRatio, leftAfterCommitments);

  const { spendingRatio, savingsRatio } = getStrategySplit(profile.strategyId, profile.customSpendingPercent);
  const disposable = Math.max(0, leftAfterCommitments);
  const suggestedSpending = roundMoney(disposable * spendingRatio);
  const suggestedSavings = roundMoney(disposable - suggestedSpending);
  const dailyAllowance = roundMoney(suggestedSpending / days);
  const weeklyAllowance = roundMoney(suggestedSpending / (days / 7));

  const actualSpent = roundMoney(monthExpenses.reduce((sum, exp) => sum + Math.max(0, exp.amount), 0));
  const remainingToSpend = roundMoney(suggestedSpending - actualSpent);
  const projectedSavings = roundMoney(leftAfterCommitments - actualSpent);
  const actualSavingsRate = totalIncome > 0 ? roundMoney((projectedSavings / totalIncome) * 100) : 0;
  const targetSavingsRate = totalIncome > 0 ? roundMoney((suggestedSavings / totalIncome) * 100) : 0;
  const spendUtilizationPercent =
    suggestedSpending > 0 ? roundMoney((actualSpent / suggestedSpending) * 100) : actualSpent > 0 ? 100 : 0;

  const emergencyFundTarget = roundMoney(
    totalCommitments > 0 ? totalCommitments * 6 : totalIncome * 3,
  );
  const emergencyGap = Math.max(0, emergencyFundTarget - Math.max(0, profile.currentSavings));
  const emergencyFundMonthsAway =
    emergencyGap === 0
      ? 0
      : suggestedSavings > 0
      ? Math.ceil(emergencyGap / suggestedSavings)
      : null;

  const goalGap = Math.max(0, Math.max(0, profile.savingsGoalTarget) - Math.max(0, profile.currentSavings));
  const goalMonthsAway =
    profile.savingsGoalTarget <= 0
      ? null
      : goalGap === 0
      ? 0
      : suggestedSavings > 0
      ? Math.ceil(goalGap / suggestedSavings)
      : null;

  return {
    totalIncome,
    totalCommitments,
    paidCommitments,
    unpaidCommitments,
    commitmentRatio,
    commitmentHealth,
    leftAfterCommitments,
    spendingRatio,
    savingsRatio,
    suggestedSpending,
    suggestedSavings,
    dailyAllowance,
    weeklyAllowance,
    actualSpent,
    remainingToSpend,
    projectedSavings,
    actualSavingsRate,
    targetSavingsRate,
    spendUtilizationPercent,
    emergencyFundTarget,
    emergencyFundMonthsAway,
    goalMonthsAway,
  };
}

export function buildCategoryAllocations(
  suggestedSpending: number,
  monthExpenses: Expense[],
): CategoryBudgetAllocation[] {
  const actualByCategory = new Map<ExpenseCategory, number>();
  for (const exp of monthExpenses) {
    actualByCategory.set(exp.category, roundMoney((actualByCategory.get(exp.category) ?? 0) + exp.amount));
  }

  return EXPENSE_CATEGORIES.map((cat) => {
    const suggestedAmount = roundMoney(Math.max(0, suggestedSpending) * cat.suggestedShare);
    const actualAmount = roundMoney(actualByCategory.get(cat.id) ?? 0);
    const percentUsed = suggestedAmount > 0 ? roundMoney((actualAmount / suggestedAmount) * 100) : actualAmount > 0 ? 100 : 0;
    return {
      category: cat.id,
      label: cat.label,
      color: cat.color,
      suggestedAmount,
      actualAmount,
      percentUsed,
    };
  });
}

export function buildMonthlyChartSeries(
  snapshots: MonthlySnapshot[],
  currentMonthKey: string,
  liveSummary: BudgetSummary,
  monthsBack = 6,
): MonthlyChartPoint[] {
  const byMonth = new Map<string, MonthlySnapshot>();
  for (const snap of snapshots) {
    byMonth.set(snap.monthKey, snap);
  }

  const points: MonthlyChartPoint[] = [];
  for (let i = monthsBack - 1; i >= 0; i -= 1) {
    const mk = shiftMonthKey(currentMonthKey, -i);
    if (mk === currentMonthKey) {
      points.push({
        monthKey: mk,
        label: formatMonthLabel(mk),
        income: liveSummary.totalIncome,
        commitments: liveSummary.totalCommitments,
        spending: liveSummary.actualSpent,
        savings: liveSummary.projectedSavings,
      });
    } else {
      const snap = byMonth.get(mk);
      points.push({
        monthKey: mk,
        label: formatMonthLabel(mk),
        income: snap ? roundMoney(snap.income) : 0,
        commitments: snap ? roundMoney(snap.commitmentsTotal) : 0,
        spending: snap ? roundMoney(snap.spendingTotal) : 0,
        savings: snap ? roundMoney(snap.savingsActual) : 0,
      });
    }
  }
  return points;
}

export function buildSavingsProjection(
  currentSavings: number,
  monthlySavings: number,
  startMonthKey: string,
  months = 12,
): ProjectionPoint[] {
  const safeStart = Math.max(0, currentSavings);
  const safeMonthly = Math.max(0, monthlySavings);
  const points: ProjectionPoint[] = [];

  for (let i = 0; i <= months; i += 1) {
    const mk = shiftMonthKey(startMonthKey, i);
    points.push({
      monthLabel: formatMonthLabel(mk),
      projectedTotal: roundMoney(safeStart + safeMonthly * i),
      baselineTotal: roundMoney(safeStart),
    });
  }
  return points;
}

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateIncomeStep(primaryIncome: number, sideIncome: number): string | null {
  if (!Number.isFinite(primaryIncome) || primaryIncome <= 0) {
    return 'Enter a monthly take-home income greater than 0.';
  }
  if (primaryIncome > VALIDATION_LIMITS.maxIncome) {
    return 'Primary income exceeds the supported maximum.';
  }
  if (!Number.isFinite(sideIncome) || sideIncome < 0) {
    return 'Side income must be 0 or greater.';
  }
  if (sideIncome > VALIDATION_LIMITS.maxIncome) {
    return 'Side income exceeds the supported maximum.';
  }
  return null;
}

export function validateCommitmentInput(name: string, amount: number, dueDay: number): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a name for this commitment.';
  if (trimmed.length > VALIDATION_LIMITS.maxNameLength) {
    return `Name must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than 0.';
  if (amount > VALIDATION_LIMITS.maxAmount) return 'Amount exceeds the supported maximum.';
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return 'Due day must be between 1 and 31.';
  return null;
}

export function validateExpenseInput(description: string, amount: number, date: string): string | null {
  const trimmed = description.trim();
  if (!trimmed) return 'Enter a short description for this expense.';
  if (trimmed.length > VALIDATION_LIMITS.maxDescriptionLength) {
    return `Description must be ${VALIDATION_LIMITS.maxDescriptionLength} characters or fewer.`;
  }
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than 0.';
  if (amount > VALIDATION_LIMITS.maxAmount) return 'Amount exceeds the supported maximum.';
  if (!VALIDATION_LIMITS.dateKeyPattern.test(date)) return 'Pick a valid date.';
  return null;
}

export function getHealthGuidance(summary: BudgetSummary, currency: CurrencyCode): {
  headline: string;
  detail: string;
} {
  if (summary.leftAfterCommitments < 0) {
    return {
      headline: 'Commitments exceed monthly income',
      detail: `You are short by ${formatCurrency(Math.abs(summary.leftAfterCommitments), currency)} before any variable spending. Review fixed bills or add extra income.`,
    };
  }
  if (summary.commitmentHealth === 'high') {
    return {
      headline: 'Fixed bills take most of your income',
      detail: `${summary.commitmentRatio}% goes to commitments. Keep daily spending under ${formatCurrency(summary.dailyAllowance, currency)} to protect your savings goal.`,
    };
  }
  if (summary.actualSpent > summary.suggestedSpending && summary.suggestedSpending > 0) {
    return {
      headline: 'Spending is above your suggested limit',
      detail: `You are ${formatCurrency(summary.actualSpent - summary.suggestedSpending, currency)} over your spending target. Every extra dollar saved stays in your ${formatCurrency(Math.max(0, summary.projectedSavings), currency)} net surplus.`,
    };
  }
  return {
    headline: 'Your monthly cashflow is healthy',
    detail: `You can comfortably spend ${formatCurrency(summary.dailyAllowance, currency)} per day and still save ${formatCurrency(summary.suggestedSavings, currency)} (${Math.round(summary.targetSavingsRate)}% planned savings rate).`,
  };
}

interface GoalProgress {
  percent: number;
  remaining: number;
  isCompleted: boolean;
  monthsAway: number | null;
  projectedMonthLabel: string | null;
}

interface SavingsGoalsSummary {
  totalSaved: number;
  totalTarget: number;
  totalRemaining: number;
  overallPercent: number;
  totalMonthlyAllocated: number;
  unallocatedMonthly: number;
  isOverAllocated: boolean;
  activeGoalsCount: number;
  completedGoalsCount: number;
}

export function getEffectiveCurrentSavings(
  profile: BudgetProfile,
  goals: SavingsGoal[],
): number {
  if (goals.length === 0) return roundMoney(Math.max(0, profile.currentSavings));
  return roundMoney(goals.reduce((sum, g) => sum + Math.max(0, g.currentAmount), 0));
}

export function sortSavingsGoals(goals: SavingsGoal[]): SavingsGoal[] {
  return [...goals].sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
}

export function calculateGoalProgress(
  goal: SavingsGoal,
  currentMonthKey: string,
): GoalProgress {
  const safeTarget = Math.max(0, goal.targetAmount);
  const safeCurrent = Math.max(0, goal.currentAmount);
  const remaining = roundMoney(Math.max(0, safeTarget - safeCurrent));
  const isCompleted = safeTarget > 0 && remaining === 0;
  const percent =
    safeTarget > 0 ? Math.min(100, Math.round((safeCurrent / safeTarget) * 100)) : 0;

  let monthsAway: number | null = null;
  let projectedMonthLabel: string | null = null;
  if (isCompleted) {
    monthsAway = 0;
  } else if (safeTarget > 0 && goal.monthlyAllocation > 0) {
    monthsAway = Math.ceil(remaining / goal.monthlyAllocation);
    projectedMonthLabel = formatMonthLabel(shiftMonthKey(currentMonthKey, monthsAway), true);
  }

  return {
    percent,
    remaining,
    isCompleted,
    monthsAway,
    projectedMonthLabel,
  };
}

export function summarizeSavingsGoals(
  goals: SavingsGoal[],
  monthlySavingsAvailable: number,
): SavingsGoalsSummary {
  const totalSaved = roundMoney(goals.reduce((sum, g) => sum + Math.max(0, g.currentAmount), 0));
  const totalTarget = roundMoney(goals.reduce((sum, g) => sum + Math.max(0, g.targetAmount), 0));
  const totalRemaining = roundMoney(
    goals.reduce((sum, g) => sum + Math.max(0, g.targetAmount - g.currentAmount), 0),
  );
  const overallPercent =
    totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const totalMonthlyAllocated = roundMoney(
    goals.reduce((sum, g) => sum + Math.max(0, g.monthlyAllocation), 0),
  );
  const safeAvailable = Math.max(0, roundMoney(monthlySavingsAvailable));
  const unallocatedMonthly = roundMoney(safeAvailable - totalMonthlyAllocated);
  const completedGoalsCount = goals.filter(
    (g) => g.targetAmount > 0 && g.currentAmount >= g.targetAmount,
  ).length;

  return {
    totalSaved,
    totalTarget,
    totalRemaining,
    overallPercent,
    totalMonthlyAllocated,
    unallocatedMonthly,
    isOverAllocated: totalMonthlyAllocated > safeAvailable + 0.005,
    activeGoalsCount: goals.length - completedGoalsCount,
    completedGoalsCount,
  };
}

export function autoAllocateMonthlySavings(
  goals: SavingsGoal[],
  monthlySavingsAvailable: number,
): SavingsGoal[] {
  const safeAvailable = Math.max(0, Math.floor(roundMoney(monthlySavingsAvailable)));
  const activeIndices: number[] = [];
  goals.forEach((g, idx) => {
    if (g.targetAmount > g.currentAmount) activeIndices.push(idx);
  });

  if (activeIndices.length === 0) {
    return goals.map((g) => ({ ...g, monthlyAllocation: 0 }));
  }

  const baseShare = Math.floor(safeAvailable / activeIndices.length);
  let remainder = safeAvailable - baseShare * activeIndices.length;

  // Assign baseShare to all active goals, and distribute remainder starting from highest priority
  const orderedActive = [...activeIndices].sort(
    (a, b) => goals[a].priority - goals[b].priority,
  );
  const allocationByIndex = new Map<number, number>();
  for (const idx of orderedActive) {
    const bonus = remainder > 0 ? 1 : 0;
    remainder -= bonus;
    allocationByIndex.set(idx, baseShare + bonus);
  }

  return goals.map((g, idx) => ({
    ...g,
    monthlyAllocation: allocationByIndex.get(idx) ?? 0,
  }));
}

export function validateSavingsGoalInput(input: {
  name: string;
  targetAmount: number;
  currentAmount: number;
  monthlyAllocation: number;
  targetDate?: string;
}): string | null {
  const trimmed = input.name.trim();
  if (!trimmed) return 'Enter a name for this savings goal.';
  if (trimmed.length > VALIDATION_LIMITS.maxNameLength) {
    return `Goal name must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (!Number.isFinite(input.targetAmount) || input.targetAmount <= 0) {
    return 'Enter a target amount greater than 0.';
  }
  if (input.targetAmount > VALIDATION_LIMITS.maxSavings) {
    return 'Target amount exceeds the supported maximum.';
  }
  if (!Number.isFinite(input.currentAmount) || input.currentAmount < 0) {
    return 'Current saved amount must be 0 or greater.';
  }
  if (input.currentAmount > VALIDATION_LIMITS.maxSavings) {
    return 'Current saved amount exceeds the supported maximum.';
  }
  if (!Number.isFinite(input.monthlyAllocation) || input.monthlyAllocation < 0) {
    return 'Monthly contribution must be 0 or greater.';
  }
  if (input.monthlyAllocation > VALIDATION_LIMITS.maxIncome) {
    return 'Monthly contribution exceeds the supported maximum.';
  }
  if (input.targetDate && !VALIDATION_LIMITS.dateKeyPattern.test(input.targetDate)) {
    return 'Pick a valid target date or leave it blank.';
  }
  return null;
}

export function migrateLegacyGoalIfNeeded(
  profile: BudgetProfile,
  goals: SavingsGoal[],
): SavingsGoal[] {
  if (goals.length > 0) return goals;
  if (profile.savingsGoalTarget <= 0 && profile.currentSavings <= 0) return [];
  const name = profile.savingsGoalName.trim() || 'Emergency Fund';
  const targetAmount = Math.max(profile.savingsGoalTarget, profile.currentSavings, 1);
  return [
    {
      id: 'g_primary_legacy',
      name,
      targetAmount,
      currentAmount: Math.max(0, profile.currentSavings),
      monthlyAllocation: 0,
      category: name.toLowerCase().includes('emergency')
        ? 'emergency'
        : name.toLowerCase().includes('home') || name.toLowerCase().includes('house')
        ? 'home'
        : 'other',
      targetDate: '',
      priority: 1,
    },
  ];
}

export function syncProfileFromGoals(
  profile: BudgetProfile,
  goals: SavingsGoal[],
): BudgetProfile {
  if (goals.length === 0) return profile;
  const sorted = sortSavingsGoals(goals);
  const topGoal = sorted[0];
  return {
    ...profile,
    currentSavings: getEffectiveCurrentSavings(profile, goals),
    savingsGoalName: topGoal.name,
    savingsGoalTarget: topGoal.targetAmount,
  };
}

interface ExternalFundsSummary {
  totalBalance: number;
  estimatedAnnualDividend: number;
  count: number;
  weightedReturnRate: number;
  byCategory: { category: ExternalFundCategory; total: number; sharePercent: number }[];
}

export function summarizeExternalFunds(funds: ExternalFund[]): ExternalFundsSummary {
  const totalBalance = roundMoney(
    funds.reduce((sum, f) => sum + Math.max(0, Number.isFinite(f.balance) ? f.balance : 0), 0),
  );
  const estimatedAnnualDividend = roundMoney(
    funds.reduce((sum, f) => {
      const bal = Math.max(0, Number.isFinite(f.balance) ? f.balance : 0);
      const rate = clamp(Number.isFinite(f.annualReturnRate) ? f.annualReturnRate : 0, 0, VALIDATION_LIMITS.maxAnnualReturnRate);
      return sum + (bal * rate) / 100;
    }, 0),
  );
  const weightedReturnRate =
    totalBalance > 0 ? roundMoney((estimatedAnnualDividend / totalBalance) * 100) : 0;

  const totalsMap = new Map<ExternalFundCategory, number>();
  for (const fund of funds) {
    const bal = Math.max(0, Number.isFinite(fund.balance) ? fund.balance : 0);
    totalsMap.set(fund.category, roundMoney((totalsMap.get(fund.category) ?? 0) + bal));
  }

  const byCategory = Array.from(totalsMap.entries())
    .map(([category, total]) => ({
      category,
      total,
      sharePercent: totalBalance > 0 ? roundMoney((total / totalBalance) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    totalBalance,
    estimatedAnnualDividend,
    count: funds.length,
    weightedReturnRate,
    byCategory,
  };
}

export function validateExternalFundInput(input: {
  name: string;
  institution?: string;
  balance: number;
  annualReturnRate: number;
  note?: string;
}): string | null {
  const trimmedName = input.name.trim();
  if (!trimmedName) return 'Enter a name for this saving fund.';
  if (trimmedName.length > VALIDATION_LIMITS.maxNameLength) {
    return `Fund name must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (input.institution && input.institution.trim().length > VALIDATION_LIMITS.maxNameLength) {
    return `Institution name must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (!Number.isFinite(input.balance) || input.balance < 0) {
    return 'Balance must be 0 or greater.';
  }
  if (input.balance > VALIDATION_LIMITS.maxSavings) {
    return 'Balance exceeds the supported maximum.';
  }
  if (
    !Number.isFinite(input.annualReturnRate) ||
    input.annualReturnRate < 0 ||
    input.annualReturnRate > VALIDATION_LIMITS.maxAnnualReturnRate
  ) {
    return `Expected return rate must be between 0% and ${VALIDATION_LIMITS.maxAnnualReturnRate}%.`;
  }
  if (input.note && input.note.trim().length > VALIDATION_LIMITS.maxDescriptionLength) {
    return `Note must be ${VALIDATION_LIMITS.maxDescriptionLength} characters or fewer.`;
  }
  return null;
}

export function getDebtRemaining(debt: Pick<PersonalDebt, 'amount' | 'paidAmount' | 'isSettled'>): number {
  if (debt.isSettled) return 0;
  const total = Math.max(0, Number.isFinite(debt.amount) ? debt.amount : 0);
  const paid = Math.max(0, Math.min(total, Number.isFinite(debt.paidAmount) ? debt.paidAmount : 0));
  return roundMoney(Math.max(0, total - paid));
}

export type DebtDueState = 'settled' | 'none' | 'overdue' | 'due_today' | 'due_soon' | 'upcoming';

export interface DebtReminderStatus {
  state: DebtDueState;
  daysDiff: number | null;
  label: string;
}

function parseLocalDateKey(dateKey: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function getDebtReminderStatus(
  debt: Pick<PersonalDebt, 'dueDate' | 'isSettled'>,
  todayDateKey = getCurrentDateKey(),
): DebtReminderStatus {
  if (debt.isSettled) {
    return { state: 'settled', daysDiff: null, label: 'Settled' };
  }
  if (!debt.dueDate) {
    return { state: 'none', daysDiff: null, label: 'No due date' };
  }
  const due = parseLocalDateKey(debt.dueDate);
  const today = parseLocalDateKey(todayDateKey);
  if (!due || !today) {
    return { state: 'none', daysDiff: null, label: 'No due date' };
  }
  const daysDiff = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysDiff < 0) {
    const overdue = Math.abs(daysDiff);
    return {
      state: 'overdue',
      daysDiff,
      label: `Overdue by ${overdue} day${overdue === 1 ? '' : 's'}`,
    };
  }
  if (daysDiff === 0) {
    return { state: 'due_today', daysDiff: 0, label: 'Due today' };
  }
  if (daysDiff <= 7) {
    return {
      state: 'due_soon',
      daysDiff,
      label: `Due in ${daysDiff} day${daysDiff === 1 ? '' : 's'}`,
    };
  }
  const formatted = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return { state: 'upcoming', daysDiff, label: `Due ${formatted}` };
}

export interface PersonalDebtsSummary {
  totalIOwe: number;
  totalOwedToMe: number;
  netBalance: number;
  openIOweCount: number;
  openOwedToMeCount: number;
  settledCount: number;
  overdueCount: number;
  dueSoonCount: number;
}

export function summarizePersonalDebts(
  debts: PersonalDebt[],
  todayDateKey = getCurrentDateKey(),
): PersonalDebtsSummary {
  let totalIOwe = 0;
  let totalOwedToMe = 0;
  let openIOweCount = 0;
  let openOwedToMeCount = 0;
  let settledCount = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;

  for (const debt of debts) {
    if (debt.isSettled) {
      settledCount += 1;
      continue;
    }
    const rem = getDebtRemaining(debt);
    if (debt.direction === 'i_owe') {
      totalIOwe += rem;
      openIOweCount += 1;
    } else {
      totalOwedToMe += rem;
      openOwedToMeCount += 1;
    }
    const status = getDebtReminderStatus(debt, todayDateKey);
    if (status.state === 'overdue') overdueCount += 1;
    else if (status.state === 'due_today' || status.state === 'due_soon') dueSoonCount += 1;
  }

  totalIOwe = roundMoney(totalIOwe);
  totalOwedToMe = roundMoney(totalOwedToMe);
  return {
    totalIOwe,
    totalOwedToMe,
    netBalance: roundMoney(totalOwedToMe - totalIOwe),
    openIOweCount,
    openOwedToMeCount,
    settledCount,
    overdueCount,
    dueSoonCount,
  };
}

export function validatePersonalDebtInput(input: {
  personName: string;
  direction: PersonalDebtDirection;
  amount: number;
  paidAmount: number;
  reason?: string;
  dueDate?: string;
}): string | null {
  const trimmedName = input.personName.trim();
  if (!trimmedName) return 'Enter the person\'s name.';
  if (trimmedName.length > VALIDATION_LIMITS.maxNameLength) {
    return `Name must be ${VALIDATION_LIMITS.maxNameLength} characters or fewer.`;
  }
  if (input.direction !== 'i_owe' && input.direction !== 'owed_to_me') {
    return 'Choose whether you owe them or they owe you.';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return 'Amount must be greater than 0.';
  }
  if (input.amount > VALIDATION_LIMITS.maxAmount) {
    return 'Amount exceeds the supported maximum.';
  }
  if (!Number.isFinite(input.paidAmount) || input.paidAmount < 0) {
    return 'Paid amount must be 0 or greater.';
  }
  if (input.paidAmount > input.amount) {
    return 'Paid amount cannot exceed the total debt amount.';
  }
  if (input.reason && input.reason.trim().length > VALIDATION_LIMITS.maxDescriptionLength) {
    return `Note must be ${VALIDATION_LIMITS.maxDescriptionLength} characters or fewer.`;
  }
  if (input.dueDate && !VALIDATION_LIMITS.dateKeyPattern.test(input.dueDate)) {
    return 'Enter a valid due date.';
  }
  return null;
}

export function buildDebtReminderMessage(debt: PersonalDebt, currency: CurrencyCode): string {
  const remaining = getDebtRemaining(debt);
  const amountText = formatCurrency(remaining, currency);
  const reasonPart = debt.reason.trim() ? ` for ${debt.reason.trim()}` : '';
  const duePart = debt.dueDate ? ` (due ${debt.dueDate})` : '';
  if (debt.direction === 'owed_to_me') {
    return `Hi ${debt.personName}, just a gentle reminder about the ${amountText}${reasonPart}${duePart}. No rush — let me know once settled. Thanks!`;
  }
  return `Hi ${debt.personName}, just a note to myself to pay you back ${amountText}${reasonPart}${duePart}. Will settle this soon!`;
}



