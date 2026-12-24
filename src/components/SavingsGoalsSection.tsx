import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Car,
  Check,
  GraduationCap,
  Home,
  Minus,
  Pencil,
  Plane,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Laptop,
  X,
} from 'lucide-react';
import {
  CURRENCY_META,
  SAVINGS_GOAL_CATEGORIES,
  type CurrencyCode,
  type SavingsGoal,
  type SavingsGoalCategory,
} from '../types/finance';
import {
  calculateGoalProgress,
  formatCurrency,
  sortSavingsGoals,
  summarizeSavingsGoals,
  validateSavingsGoalInput,
} from '../utils/budget';
import { generateId } from '../data/demoData';

const QUICK_GOAL_TEMPLATES: {
  name: string;
  category: SavingsGoalCategory;
  suggestedTargetMultiplier: number;
}[] = [
  { name: 'Emergency Fund', category: 'emergency', suggestedTargetMultiplier: 1 },
  { name: 'Holiday Trip', category: 'travel', suggestedTargetMultiplier: 0.4 },
  { name: 'Home Deposit', category: 'home', suggestedTargetMultiplier: 2.5 },
  { name: 'New Gadget', category: 'tech', suggestedTargetMultiplier: 0.25 },
];

export function GoalCategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: SavingsGoalCategory;
  className?: string;
}) {
  switch (category) {
    case 'emergency':
      return <ShieldCheck className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'travel':
      return <Plane className={className} />;
    case 'vehicle':
      return <Car className={className} />;
    case 'education':
      return <GraduationCap className={className} />;
    case 'investment':
      return <TrendingUp className={className} />;
    case 'tech':
      return <Laptop className={className} />;
    default:
      return <Target className={className} />;
  }
}

function getCategoryLabel(category: SavingsGoalCategory): string {
  return SAVINGS_GOAL_CATEGORIES.find((c) => c.id === category)?.label ?? 'Other Goal';
}

const SHORT_CATEGORY_LABELS: Record<SavingsGoalCategory, string> = {
  emergency: 'Emergency',
  home: 'Home',
  travel: 'Travel',
  vehicle: 'Vehicle',
  education: 'Education',
  investment: 'Invest',
  tech: 'Tech',
  other: 'Other',
};

function formatTargetDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface GoalModalProps {
  currency: CurrencyCode;
  editingGoal: SavingsGoal | null;
  unallocatedMonthly: number;
  nextPriority: number;
  defaultEmergencyTarget: number;
  onSave: (goal: SavingsGoal, isNew: boolean) => void;
  onClose: () => void;
}

function GoalFormModal({
  currency,
  editingGoal,
  unallocatedMonthly,
  nextPriority,
  defaultEmergencyTarget,
  onSave,
  onClose,
}: GoalModalProps) {
  const currencySymbol = CURRENCY_META[currency].symbol;
  const [name, setName] = useState(editingGoal?.name ?? '');
  const [category, setCategory] = useState<SavingsGoalCategory>(editingGoal?.category ?? 'emergency');
  const [targetAmount, setTargetAmount] = useState(
    editingGoal ? String(editingGoal.targetAmount) : String(Math.max(1000, Math.round(defaultEmergencyTarget / 100) * 100)),
  );
  const [currentAmount, setCurrentAmount] = useState(
    editingGoal ? String(editingGoal.currentAmount) : '0',
  );
  const [monthlyAllocation, setMonthlyAllocation] = useState(
    editingGoal
      ? String(editingGoal.monthlyAllocation)
      : String(Math.max(0, Math.floor(unallocatedMonthly))),
  );
  const [targetDate, setTargetDate] = useState(editingGoal?.targetDate ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const availableForThisGoal = editingGoal
    ? Math.max(0, unallocatedMonthly + editingGoal.monthlyAllocation)
    : Math.max(0, unallocatedMonthly);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetNum = Number(targetAmount);
    const currentNum = currentAmount.trim() === '' ? 0 : Number(currentAmount);
    const monthlyNum = monthlyAllocation.trim() === '' ? 0 : Number(monthlyAllocation);
    const trimmedDate = targetDate.trim();

    const validationError = validateSavingsGoalInput({
      name,
      targetAmount: targetNum,
      currentAmount: currentNum,
      monthlyAllocation: monthlyNum,
      targetDate: trimmedDate || undefined,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    onSave(
      {
        id: editingGoal?.id ?? generateId('g'),
        name: name.trim(),
        category,
        targetAmount: Math.round(targetNum * 100) / 100,
        currentAmount: Math.round(currentNum * 100) / 100,
        monthlyAllocation: Math.round(monthlyNum * 100) / 100,
        targetDate: trimmedDate,
        priority: editingGoal?.priority ?? nextPriority,
      },
      !editingGoal,
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-modal-title"
        className="m3-menu w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 id="goal-modal-title" className="text-[20px] font-bold text-[var(--md-on-surface)]">
              {editingGoal ? 'Edit Saving Goal' : 'New Saving Goal'}
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Set a target and plan how much of your monthly savings goes here.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close goal dialog"
            onClick={onClose}
            className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="goal-form-name" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
              Goal name
            </label>
            <input
              id="goal-form-name"
              type="text"
              maxLength={80}
              placeholder="e.g. Emergency Fund, Japan Trip, MacBook Pro"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              className="m3-input w-full min-h-[48px] px-4 text-sm"
              autoFocus
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
              Category
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SAVINGS_GOAL_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[40px] px-2.5 flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border border-[var(--md-primary)]'
                        : 'rounded-[14px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] border border-transparent hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    <GoalCategoryIcon category={cat.id} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{SHORT_CATEGORY_LABELS[cat.id]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="goal-form-target" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                Target ({currencySymbol})
              </label>
              <input
                id="goal-form-target"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={targetAmount}
                onChange={(e) => {
                  setTargetAmount(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
              />
            </div>
            <div>
              <label htmlFor="goal-form-current" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                Saved so far ({currencySymbol})
              </label>
              <input
                id="goal-form-current"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={currentAmount}
                onChange={(e) => {
                  setCurrentAmount(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="goal-form-monthly" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                Monthly plan ({currencySymbol}/mo)
              </label>
              <input
                id="goal-form-monthly"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={monthlyAllocation}
                onChange={(e) => {
                  setMonthlyAllocation(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
              />
              <p className="mt-1 text-[11px] text-[var(--md-on-surface-variant)]">
                Unallocated savings available:{' '}
                <span className="font-num font-bold text-[var(--md-primary)]">
                  {formatCurrency(availableForThisGoal, currency)}
                </span>
              </p>
            </div>
            <div>
              <label htmlFor="goal-form-date" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                Target date <span className="font-normal">(optional)</span>
              </label>
              <input
                id="goal-form-date"
                type="date"
                value={targetDate}
                onChange={(e) => {
                  setTargetDate(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input w-full min-h-[48px] px-4 font-num text-sm"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs font-semibold text-[var(--md-on-error-container)]"
            >
              {error}
            </p>
          )}

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="m3-btn-outlined min-h-[44px] px-5 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="m3-btn-filled min-h-[44px] px-6 text-sm font-semibold cursor-pointer"
            >
              {editingGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SavingsGoalsHubProps {
  currency: CurrencyCode;
  currentMonthKey: string;
  goals: SavingsGoal[];
  monthlySavingsAvailable: number;
  emergencyFundTarget: number;
  onSaveGoal: (goal: SavingsGoal, isNew: boolean) => void;
  onDeleteGoal: (goalId: string) => void;
  onContribute: (goalId: string, deltaAmount: number) => void;
  onAutoSplit: () => void;
}

export function SavingsGoalsHub({
  currency,
  currentMonthKey,
  goals,
  monthlySavingsAvailable,
  emergencyFundTarget,
  onSaveGoal,
  onDeleteGoal,
  onContribute,
  onAutoSplit,
}: SavingsGoalsHubProps) {
  const currencySymbol = CURRENCY_META[currency].symbol;
  const sortedGoals = sortSavingsGoals(goals);
  const goalSummary = summarizeSavingsGoals(sortedGoals, monthlySavingsAvailable);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [contributingGoalId, setContributingGoalId] = useState<string | null>(null);
  const [contribMode, setContribMode] = useState<'add' | 'withdraw'>('add');
  const [contribAmount, setContribAmount] = useState('');

  function openNewModal() {
    setEditingGoal(null);
    setModalOpen(true);
  }

  function openEditModal(goal: SavingsGoal) {
    setEditingGoal(goal);
    setModalOpen(true);
  }

  function handleQuickTemplate(tpl: (typeof QUICK_GOAL_TEMPLATES)[number]) {
    const baseTarget = Math.max(1000, emergencyFundTarget || 10000);
    const target = Math.max(500, Math.round((baseTarget * tpl.suggestedTargetMultiplier) / 100) * 100);
    onSaveGoal(
      {
        id: generateId('g'),
        name: tpl.name,
        category: tpl.category,
        targetAmount: target,
        currentAmount: 0,
        monthlyAllocation: 0,
        targetDate: '',
        priority: goals.length + 1,
      },
      true,
    );
  }

  function submitContribution(goal: SavingsGoal) {
    const val = Number(contribAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    const delta = contribMode === 'add' ? val : -val;
    onContribute(goal.id, delta);
    setContribAmount('');
    setContributingGoalId(null);
  }

  return (
    <section
      aria-label="Multiple saving goals"
      data-testid="saving-goals-hub"
      className="m3-card p-5 sm:p-7 space-y-6 scroll-mt-20"
    >
      {/* Hub Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
            Saving Goals
          </h2>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
            Track multiple targets simultaneously and assign your monthly savings across them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {sortedGoals.length > 0 && monthlySavingsAvailable > 0 && (
            <button
              type="button"
              onClick={onAutoSplit}
              className="m3-btn-tonal inline-flex min-h-[40px] items-center gap-1.5 px-4 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-Split
            </button>
          )}
          <button
            type="button"
            onClick={openNewModal}
            className="m3-btn-filled inline-flex min-h-[40px] items-center gap-1.5 px-5 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            New Goal
          </button>
        </div>
      </div>

      {/* Totals Summary Bar */}
      {sortedGoals.length > 0 && (
        <div className="m3-tile p-4 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <span className="meta-tag block">Total Saved</span>
              <p
                data-testid="goals-total-saved"
                className="mt-1 font-num text-lg sm:text-xl font-bold text-[var(--md-primary)]"
              >
                {formatCurrency(goalSummary.totalSaved, currency)}
              </p>
            </div>
            <div>
              <span className="meta-tag block">Combined Target</span>
              <p
                data-testid="goals-total-target"
                className="mt-1 font-num text-lg sm:text-xl font-bold text-[var(--md-on-surface)]"
              >
                {formatCurrency(goalSummary.totalTarget, currency)}
              </p>
            </div>
            <div>
              <span className="meta-tag block">Monthly Allocated</span>
              <p
                data-testid="goals-monthly-allocated"
                className={`mt-1 font-num text-lg sm:text-xl font-bold ${
                  goalSummary.isOverAllocated
                    ? 'text-[var(--md-error)]'
                    : 'text-[var(--md-secondary)]'
                }`}
              >
                {formatCurrency(goalSummary.totalMonthlyAllocated, currency)}
              </p>
            </div>
            <div>
              <span className="meta-tag block">
                {goalSummary.isOverAllocated ? 'Over-allocated' : 'Unallocated / mo'}
              </span>
              <p
                data-testid="goals-unallocated"
                className={`mt-1 font-num text-lg sm:text-xl font-bold ${
                  goalSummary.isOverAllocated
                    ? 'text-[var(--md-error)]'
                    : goalSummary.unallocatedMonthly > 0
                    ? 'text-[var(--md-tertiary)]'
                    : 'text-[var(--md-on-surface)]'
                }`}
              >
                {formatCurrency(Math.abs(goalSummary.unallocatedMonthly), currency)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--md-on-surface-variant)]">
                Overall progress ({goalSummary.completedGoalsCount} of {sortedGoals.length} reached)
              </span>
              <span className="font-num font-bold text-[var(--md-primary)]">
                {goalSummary.overallPercent}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--md-surface-highest)] overflow-hidden flex items-center">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${goalSummary.overallPercent}%`,
                  backgroundColor: 'var(--md-primary)',
                }}
              />
              <span
                aria-hidden="true"
                className="ml-auto mr-1 h-1.5 w-1.5 rounded-full bg-[var(--md-primary)] shrink-0"
              />
            </div>
          </div>

          {goalSummary.isOverAllocated && (
            <p className="text-xs font-semibold text-[var(--md-error)]">
              Your monthly goal plans exceed your suggested savings of{' '}
              <span className="font-num">{formatCurrency(monthlySavingsAvailable, currency)}</span>.
              Use Auto-Split or adjust individual monthly amounts.
            </p>
          )}
        </div>
      )}

      {/* Goal Cards Grid or Empty State */}
      {sortedGoals.length === 0 ? (
        <div className="m3-tile px-6 py-10 text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold text-[var(--md-on-surface)]">No saving goals yet</p>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
              Create your first goal or pick a quick template below.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_GOAL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => handleQuickTemplate(tpl)}
                className="m3-btn-tonal min-h-[38px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {tpl.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          data-testid="saving-goals-grid"
          className={`grid grid-cols-1 md:grid-cols-2 ${
            sortedGoals.length === 4 || sortedGoals.length === 2
              ? ''
              : 'xl:grid-cols-3'
          } gap-4`}
        >
          {sortedGoals.map((goal) => {
            const prog = calculateGoalProgress(goal, currentMonthKey);
            const isContributing = contributingGoalId === goal.id;

            return (
              <article
                key={goal.id}
                data-testid={`goal-card-${goal.id}`}
                className="m3-card-tonal p-4 sm:p-5 flex flex-col justify-between gap-4 border border-[var(--md-outline-variant)]/40"
              >
                {/* Top row: Icon + Title + Actions */}
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl ${
                          prog.isCompleted
                            ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                            : 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                        }`}
                      >
                        {prog.isCompleted ? (
                          <Check className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2.6} />
                        ) : (
                          <GoalCategoryIcon category={goal.category} className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[14px] sm:text-[15px] font-bold text-[var(--md-on-surface)] truncate">
                          {goal.name}
                        </h3>
                        <p className="text-[11px] font-medium text-[var(--md-on-surface-variant)]">
                          {getCategoryLabel(goal.category)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${goal.name}`}
                        onClick={() => openEditModal(goal)}
                        className="m3-icon-btn h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${goal.name}`}
                        onClick={() => onDeleteGoal(goal.id)}
                        className="m3-icon-btn h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center hover:!bg-[var(--md-error-container)] hover:!text-[var(--md-on-error-container)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Amounts & Percentage */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <div className="font-num text-sm">
                        <span className="text-lg font-bold text-[var(--md-on-surface)]">
                          {formatCurrency(goal.currentAmount, currency)}
                        </span>{' '}
                        <span className="text-xs text-[var(--md-on-surface-variant)]">
                          / {formatCurrency(goal.targetAmount, currency)}
                        </span>
                      </div>
                      <span className="font-num text-xs font-bold text-[var(--md-primary)]">
                        {prog.percent}%
                      </span>
                    </div>

                    <div className="h-3 w-full rounded-full bg-[var(--md-surface-highest)] overflow-hidden flex items-center">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${prog.percent}%`,
                          backgroundColor: 'var(--md-primary)',
                        }}
                      />
                      {!prog.isCompleted && (
                        <span
                          aria-hidden="true"
                          className="ml-auto mr-1 h-1.5 w-1.5 rounded-full bg-[var(--md-primary)] shrink-0"
                        />
                      )}
                    </div>
                  </div>

                  {/* Pace & Timeline Meta */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[var(--md-on-surface-variant)]">
                    <span className="font-num font-semibold text-[var(--md-on-surface)]">
                      {prog.isCompleted
                        ? 'Goal reached'
                        : `${formatCurrency(goal.monthlyAllocation, currency)}/mo`}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {prog.isCompleted ? (
                        <span className="font-semibold text-[var(--md-primary)]">100% funded</span>
                      ) : prog.monthsAway !== null ? (
                        <>
                          ~{prog.monthsAway} {prog.monthsAway === 1 ? 'mo' : 'mos'}
                          {prog.projectedMonthLabel ? ` · ${prog.projectedMonthLabel}` : ''}
                        </>
                      ) : (
                        'Assign monthly plan'
                      )}
                    </span>
                  </div>

                  {goal.targetDate && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--md-on-surface-variant)]">
                      <Calendar className="h-3 w-3" />
                      Target date: {formatTargetDate(goal.targetDate)}
                    </div>
                  )}
                </div>

                {/* Inline Quick Contribute / Withdraw */}
                <div className="pt-3 border-t m3-divider">
                  {!isContributing ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--md-on-surface-variant)]">
                        {prog.isCompleted
                          ? 'Target met'
                          : `${formatCurrency(prog.remaining, currency)} left`}
                      </span>
                      <button
                        type="button"
                        aria-label={`Update funds for ${goal.name}`}
                        onClick={() => {
                          setContributingGoalId(goal.id);
                          setContribMode('add');
                          setContribAmount('');
                        }}
                        className="m3-btn-tonal min-h-[34px] inline-flex items-center gap-1 px-3.5 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Funds
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setContribMode('add')}
                          className={`flex-1 min-h-[30px] text-xs font-semibold transition-all cursor-pointer ${
                            contribMode === 'add'
                              ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                              : 'rounded-[10px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]'
                          }`}
                        >
                          <Plus className="inline h-3 w-3 mr-0.5" />
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => setContribMode('withdraw')}
                          className={`flex-1 min-h-[30px] text-xs font-semibold transition-all cursor-pointer ${
                            contribMode === 'withdraw'
                              ? 'rounded-full bg-[var(--md-error)] text-white'
                              : 'rounded-[10px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]'
                          }`}
                        >
                          <Minus className="inline h-3 w-3 mr-0.5" />
                          Withdraw
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[100, 250, 500].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              onContribute(goal.id, contribMode === 'add' ? chip : -chip);
                              setContributingGoalId(null);
                              setContribAmount('');
                            }}
                            className="rounded-full bg-[var(--md-surface-highest)] px-2.5 py-1 text-[11px] font-num font-bold text-[var(--md-on-surface)] hover:brightness-95 cursor-pointer"
                          >
                            {contribMode === 'add' ? '+' : '-'}
                            {currencySymbol}
                            {chip}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          aria-label={`Amount to ${contribMode} for ${goal.name}`}
                          placeholder={`Amount (${currencySymbol})`}
                          value={contribAmount}
                          onChange={(e) => setContribAmount(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              submitContribution(goal);
                            }
                          }}
                          className="m3-input no-spin flex-1 min-h-[36px] px-3 font-num text-xs"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => submitContribution(goal)}
                          className="m3-btn-filled min-h-[36px] px-3.5 text-xs font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel fund update"
                          onClick={() => setContributingGoalId(null)}
                          className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recommended Emergency Fund Footnote */}
      <div className="pt-3 border-t m3-divider flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--md-on-surface-variant)]">
        <span>
          Recommended emergency cushion (6× bills):{' '}
          <span className="font-num font-bold text-[var(--md-on-surface)]">
            {formatCurrency(emergencyFundTarget, currency)}
          </span>
        </span>
        <span>
          Suggested savings pool:{' '}
          <span className="font-num font-bold text-[var(--md-primary)]">
            {formatCurrency(monthlySavingsAvailable, currency)}/mo
          </span>
        </span>
      </div>

      {modalOpen && (
        <GoalFormModal
          currency={currency}
          editingGoal={editingGoal}
          unallocatedMonthly={goalSummary.unallocatedMonthly}
          nextPriority={sortedGoals.length + 1}
          defaultEmergencyTarget={emergencyFundTarget}
          onSave={onSaveGoal}
          onClose={() => setModalOpen(false)}
        />
      )}
    </section>
  );
}

interface DashboardSavingsGoalsCardProps {
  currency: CurrencyCode;
  currentMonthKey: string;
  goals: SavingsGoal[];
  monthlySavingsAvailable: number;
  onManageGoals: () => void;
}

export function DashboardSavingsGoalsCard({
  currency,
  currentMonthKey,
  goals,
  monthlySavingsAvailable,
  onManageGoals,
}: DashboardSavingsGoalsCardProps) {
  const sortedGoals = sortSavingsGoals(goals);
  const summary = summarizeSavingsGoals(sortedGoals, monthlySavingsAvailable);
  const visibleGoals = sortedGoals.slice(0, 4);

  return (
    <section
      aria-label="Saving goals overview"
      data-testid="dashboard-saving-goals"
      className="m3-card p-6 sm:p-7"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
            Saving Goals
          </h2>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
            {sortedGoals.length === 0
              ? 'Create separate buckets for your emergency fund, travel, or big purchases.'
              : `${formatCurrency(summary.totalSaved, currency)} saved of ${formatCurrency(summary.totalTarget, currency)} across ${sortedGoals.length} ${sortedGoals.length === 1 ? 'goal' : 'goals'} (${summary.overallPercent}%)`}
          </p>
        </div>
        <button
          type="button"
          onClick={onManageGoals}
          className="text-xs font-bold text-[var(--md-primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {sortedGoals.length === 0 ? 'Add Goals' : 'Manage Goals'}
        </button>
      </div>

      {sortedGoals.length === 0 ? (
        <div className="m3-tile py-6 px-4 text-center">
          <button
            type="button"
            onClick={onManageGoals}
            className="m3-btn-tonal inline-flex min-h-[40px] items-center gap-1.5 px-5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            visibleGoals.length === 1
              ? 'lg:grid-cols-1'
              : visibleGoals.length === 2
              ? 'lg:grid-cols-2'
              : visibleGoals.length === 3
              ? 'lg:grid-cols-3'
              : 'lg:grid-cols-4'
          } gap-3.5`}
        >
          {visibleGoals.map((goal) => {
            const prog = calculateGoalProgress(goal, currentMonthKey);
            return (
              <div key={goal.id} className="m3-tile p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
                      {prog.isCompleted ? (
                        <Check className="h-4 w-4" strokeWidth={2.5} />
                      ) : (
                        <GoalCategoryIcon category={goal.category} className="h-4 w-4" />
                      )}
                    </span>
                    <span className="text-[13px] font-bold text-[var(--md-on-surface)] truncate">
                      {goal.name}
                    </span>
                  </div>
                  <span className="font-num text-xs font-bold text-[var(--md-primary)] shrink-0">
                    {prog.percent}%
                  </span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-[var(--md-surface-highest)] overflow-hidden flex items-center">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${prog.percent}%`,
                      backgroundColor: 'var(--md-primary)',
                    }}
                  />
                  {!prog.isCompleted && (
                    <span
                      aria-hidden="true"
                      className="ml-auto mr-1 h-1 w-1 rounded-full bg-[var(--md-primary)] shrink-0"
                    />
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="font-num font-semibold text-[var(--md-on-surface)]">
                    {formatCurrency(goal.currentAmount, currency)}{' '}
                    <span className="font-normal text-[var(--md-on-surface-variant)]">
                      / {formatCurrency(goal.targetAmount, currency)}
                    </span>
                  </span>
                  <span className="text-[var(--md-on-surface-variant)] whitespace-nowrap">
                    {prog.isCompleted
                      ? 'Reached'
                      : prog.monthsAway !== null
                      ? `~${prog.monthsAway} mo`
                      : 'Set plan'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
