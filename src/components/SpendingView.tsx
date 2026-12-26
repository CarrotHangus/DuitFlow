import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  CURRENCY_META,
  EXPENSE_CATEGORIES,
  type CurrencyCode,
  type Expense,
  type ExpenseCategory,
} from '../types/finance';
import {
  formatCurrency,
  formatMonthLabel,
  getCurrentDateKey,
  getCurrentMonthKey,
  validateExpenseInput,
  type BudgetSummary,
  type CategoryBudgetAllocation,
} from '../utils/budget';
import { generateId } from '../data/demoData';

interface SpendingViewProps {
  currency: CurrencyCode;
  currentMonthKey: string;
  summary: BudgetSummary;
  categoryAllocations: CategoryBudgetAllocation[];
  monthExpenses: Expense[];
  onSaveExpense: (expense: Expense, isNew: boolean) => void;
  onDeleteExpense: (id: string) => void;
}

export function SpendingView({
  currency,
  currentMonthKey,
  summary,
  categoryAllocations,
  monthExpenses,
  onSaveExpense,
  onDeleteExpense,
}: SpendingViewProps) {
  const defaultDate =
    currentMonthKey === getCurrentMonthKey() ? getCurrentDateKey() : `${currentMonthKey}-01`;
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [date, setDate] = useState(defaultDate);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDate(
      currentMonthKey === getCurrentMonthKey() ? getCurrentDateKey() : `${currentMonthKey}-01`,
    );
  }, [currentMonthKey]);

  useEffect(() => {
    if (!formOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeForm();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formOpen]);

  const currencySymbol = CURRENCY_META[currency].symbol;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...monthExpenses]
      .filter((e) => {
        if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
        if (q && !e.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [monthExpenses, searchQuery, categoryFilter]);

  function resetForm() {
    setDescription('');
    setAmount('');
    setCategory('food');
    setDate(
      currentMonthKey === getCurrentMonthKey() ? getCurrentDateKey() : `${currentMonthKey}-01`,
    );
    setEditingId(null);
    setError(null);
  }

  function closeForm() {
    setFormOpen(false);
    resetForm();
  }

  function openAddModal() {
    resetForm();
    setFormOpen(true);
  }

  function handleStartEdit(exp: Expense) {
    setEditingId(exp.id);
    setDescription(exp.description);
    setAmount(String(exp.amount));
    setCategory(exp.category);
    setDate(exp.date);
    setError(null);
    setFormOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountVal = Number(amount);
    const err = validateExpenseInput(description, amountVal, date);
    if (err) {
      setError(err);
      return;
    }
    const derivedMonthKey = date.slice(0, 7);
    const existing = editingId ? monthExpenses.find((x) => x.id === editingId) : undefined;
    onSaveExpense(
      {
        id: existing ? existing.id : generateId('e'),
        description: description.trim(),
        amount: amountVal,
        category,
        date,
        monthKey: derivedMonthKey,
      },
      !existing,
    );
    closeForm();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="meta-tag block">{formatMonthLabel(currentMonthKey, true)}</span>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
            Spending Log
          </h1>
        </div>
        <button
          type="button"
          data-testid="open-add-expense-btn"
          onClick={openAddModal}
          className="m3-btn-filled min-h-[44px] px-5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Log Expense
        </button>
      </div>

      <section className="m3-card p-6 sm:p-7">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-5 border-b m3-divider">
          <div>
            <span className="meta-tag block">Remaining Safe to Spend</span>
            <p
              data-testid="spending-remaining"
              className={`mt-1.5 font-num text-2xl sm:text-[26px] font-bold ${
                summary.remainingToSpend < 0
                  ? 'text-[var(--md-error)]'
                  : 'text-[var(--md-secondary)]'
              }`}
            >
              {formatCurrency(summary.remainingToSpend, currency)}
            </p>
          </div>
          <div>
            <span className="meta-tag block">Total Spent This Month</span>
            <p className="mt-1.5 font-num text-2xl sm:text-[26px] font-bold text-[var(--md-tertiary)]">
              {formatCurrency(summary.actualSpent, currency)}
            </p>
          </div>
          <div>
            <span className="meta-tag block">Suggested Daily Limit</span>
            <p className="mt-1.5 font-num text-2xl sm:text-[26px] font-bold text-[var(--md-primary)]">
              {formatCurrency(summary.dailyAllowance, currency)}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[var(--md-on-surface-variant)]">
              Budget used:{' '}
              <span className="font-num font-bold text-[var(--md-on-surface)]">
                {Math.round(summary.spendUtilizationPercent)}%
              </span>
            </span>
            <span className="font-num text-[var(--md-on-surface-variant)]">
              Target {formatCurrency(summary.suggestedSpending, currency)}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-[var(--md-surface-high)] overflow-hidden flex items-center">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, summary.spendUtilizationPercent)}%`,
                backgroundColor:
                  summary.actualSpent > summary.suggestedSpending && summary.suggestedSpending > 0
                    ? 'var(--md-error)'
                    : summary.spendUtilizationPercent > 80
                    ? 'var(--md-tertiary)'
                    : 'var(--md-primary)',
              }}
            />
            <span
              aria-hidden="true"
              className="ml-auto mr-1 h-1.5 w-1.5 rounded-full bg-[var(--md-primary)] shrink-0"
            />
          </div>
        </div>
      </section>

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

      <section className="m3-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">
            Transactions ({filtered.length})
            </h2>
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:w-44">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--md-on-surface-variant)]" />
                <input
                  type="search"
                  aria-label="Search expenses"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="m3-input w-full min-h-[40px] !rounded-full pl-9 pr-3.5 text-xs"
                />
              </div>
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ExpenseCategory)}
                className="m3-input min-h-[40px] !rounded-full px-3.5 text-xs"
              >
                <option value="all">All categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--md-on-surface-variant)]">
              {monthExpenses.length === 0
                ? 'No spending logged yet for this month.'
                : 'No expenses match your search.'}
            </p>
          ) : (
            <ul className="m3-divide-soft" data-testid="expenses-list">
              {filtered.map((exp) => {
                const cat = EXPENSE_CATEGORIES.find((c) => c.id === exp.category);
                return (
                  <li key={exp.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
                        {exp.description}
                      </p>
                      <p className="text-xs text-[var(--md-on-surface-variant)]">
                        {cat?.label ?? 'Other'} · {exp.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-num text-sm font-bold text-[var(--md-tertiary)] mr-1">
                        -{formatCurrency(exp.amount, currency)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${exp.description}`}
                        onClick={() => handleStartEdit(exp)}
                        className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${exp.description}`}
                        onClick={() => onDeleteExpense(exp.id)}
                        className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center hover:!bg-[var(--md-error-container)] hover:!text-[var(--md-on-error-container)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
      </section>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          role="presentation"
          onClick={closeForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-modal-title"
            data-testid="expense-form-modal"
            className="m3-menu w-full max-w-md max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="meta-tag block">{formatMonthLabel(currentMonthKey, true)}</span>
                <h2
                  id="expense-modal-title"
                  className="mt-1 text-[20px] font-bold text-[var(--md-on-surface)]"
                >
                  {editingId ? 'Edit Expense' : 'Log Expense'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close expense dialog"
                onClick={closeForm}
                className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="e-desc" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                  Description
                </label>
                <input
                  id="e-desc"
                  type="text"
                  placeholder="e.g. Weekly groceries"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (error) setError(null);
                  }}
                  autoFocus
                  className="m3-input w-full min-h-[48px] px-4 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="e-amount" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Amount ({currencySymbol})
                  </label>
                  <input
                    id="e-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="45.00"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="e-date" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Date
                  </label>
                  <input
                    id="e-date"
                    type="date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input w-full min-h-[48px] px-4 font-num text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="e-cat" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                  Category
                </label>
                <select
                  id="e-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="m3-input w-full min-h-[48px] px-4 text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold text-[var(--md-error)]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeForm}
                  className="m3-btn-outlined min-h-[44px] px-4 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="m3-btn-filled min-h-[44px] inline-flex items-center justify-center gap-2 px-5 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  {editingId ? 'Save Changes' : 'Add Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
