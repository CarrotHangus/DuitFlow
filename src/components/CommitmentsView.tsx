import React, { useEffect, useMemo, useState } from 'react';
import { CalendarMinus, CalendarX2, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  COMMITMENT_CATEGORIES,
  COMMITMENT_PRESETS,
  CURRENCY_META,
  type Commitment,
  type CommitmentCategory,
  type CommitmentDeleteMode,
  type CurrencyCode,
  type InstallmentPlan,
} from '../types/finance';
import {
  formatCurrency,
  formatMonthLabel,
  summarizeInstallmentsForMonth,
  validateCommitmentInput,
  type BudgetSummary,
} from '../utils/budget';
import { generateId } from '../data/demoData';
import { InstallmentsSection } from './InstallmentsSection';

interface CommitmentsViewProps {
  currency: CurrencyCode;
  currentMonthKey: string;
  summary: BudgetSummary;
  commitments: Commitment[];
  installments: InstallmentPlan[];
  onSaveCommitment: (commitment: Commitment, isNew: boolean) => void;
  onTogglePaid: (id: string) => void;
  onDeleteCommitment: (id: string, mode: CommitmentDeleteMode) => void;
  onSaveInstallment: (plan: InstallmentPlan, isNew: boolean) => void;
  onToggleInstallmentPaid: (id: string) => void;
  onDeleteInstallment: (id: string) => void;
}

export function CommitmentsView({
  currency,
  currentMonthKey,
  summary,
  commitments,
  installments,
  onSaveCommitment,
  onTogglePaid,
  onDeleteCommitment,
  onSaveInstallment,
  onToggleInstallmentPaid,
  onDeleteInstallment,
}: CommitmentsViewProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CommitmentCategory>('housing');
  const [dueDay, setDueDay] = useState('1');
  const [scope, setScope] = useState<'recurring' | 'month'>('recurring');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Commitment | null>(null);

  useEffect(() => {
    if (!pendingDelete && !formOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (pendingDelete) setPendingDelete(null);
        else if (formOpen) closeForm();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete, formOpen]);

  const currencySymbol = CURRENCY_META[currency].symbol;
  const installmentSummary = useMemo(
    () => summarizeInstallmentsForMonth(installments, currentMonthKey),
    [installments, currentMonthKey],
  );

  const filtered = useMemo(() => {
    const base = [...commitments].sort((a, b) => a.dueDay - b.dueDay || a.name.localeCompare(b.name));
    if (filterStatus === 'paid') return base.filter((c) => c.isPaid);
    if (filterStatus === 'unpaid') return base.filter((c) => !c.isPaid);
    return base;
  }, [commitments, filterStatus]);

  function resetForm() {
    setName('');
    setAmount('');
    setCategory('housing');
    setDueDay('1');
    setScope('recurring');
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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountVal = Number(amount);
    const dueVal = Number(dueDay);
    const err = validateCommitmentInput(name, amountVal, dueVal);
    if (err) {
      setError(err);
      return;
    }
    const existing = editingId ? commitments.find((c) => c.id === editingId) : undefined;
    const isRecurring = scope === 'recurring';
    const nextStartMonthKey = isRecurring
      ? existing && !existing.monthKey
        ? existing.startMonthKey ?? ''
        : currentMonthKey
      : '';
    const item: Commitment = {
      id: existing ? existing.id : generateId('c'),
      name: name.trim(),
      amount: amountVal,
      category,
      dueDay: dueVal,
      isPaid: existing ? existing.isPaid : false,
      monthKey: isRecurring ? '' : currentMonthKey,
      startMonthKey: nextStartMonthKey,
      endMonthKey: isRecurring && existing && !existing.monthKey ? existing.endMonthKey ?? '' : '',
      paidMonths: existing?.paidMonths ?? [],
      excludedMonths: existing?.excludedMonths ?? [],
    };
    onSaveCommitment(item, !existing);
    closeForm();
  }

  function handleStartEdit(item: Commitment) {
    setEditingId(item.id);
    setName(item.name);
    setAmount(String(item.amount));
    setCategory(item.category);
    setDueDay(String(item.dueDay));
    setScope(item.monthKey ? 'month' : 'recurring');
    setError(null);
    setFormOpen(true);
  }

  function handleQuickPreset(preset: (typeof COMMITMENT_PRESETS)[number]) {
    if (commitments.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())) return;
    const baseAmount =
      summary.totalIncome > 0
        ? Math.max(20, Math.round((summary.totalIncome * preset.suggestedRatio) / 10) * 10)
        : 100;
    onSaveCommitment(
      {
        id: generateId('c'),
        name: preset.name,
        amount: baseAmount,
        category: preset.category,
        dueDay: preset.dueDay,
        isPaid: false,
        monthKey: '',
        startMonthKey: currentMonthKey,
        endMonthKey: '',
        paidMonths: [],
        excludedMonths: [],
      },
      true,
    );
  }

  const ratioLabel =
    summary.commitmentHealth === 'deficit'
      ? 'Over income'
      : summary.commitmentHealth === 'high'
      ? 'High load (>70%)'
      : summary.commitmentHealth === 'moderate'
      ? 'Moderate (50–70%)'
      : 'Healthy (≤50%)';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="meta-tag block">{formatMonthLabel(currentMonthKey, true)} · Bills &amp; Installments</span>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
            Commitments
          </h1>
        </div>
        <button
          type="button"
          data-testid="open-add-commitment-btn"
          onClick={openAddModal}
          className="m3-btn-filled min-h-[44px] px-5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Add Commitment
        </button>
      </div>

      <section className="m3-card p-6 sm:p-7">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-5 border-b m3-divider">
          <div>
            <span className="meta-tag block">Total Monthly Commitments</span>
            <p className="mt-1.5 font-num text-2xl sm:text-[26px] font-bold text-[var(--md-on-surface)]" data-testid="commitments-total">
              {formatCurrency(summary.totalCommitments, currency)}
            </p>
            {installmentSummary.activeMonthlyTotal > 0 && (
              <p className="mt-0.5 text-[11px] text-[var(--md-on-surface-variant)]">
                Includes {formatCurrency(installmentSummary.activeMonthlyTotal, currency)} in installments
              </p>
            )}
          </div>
          <div>
            <span className="meta-tag block">Paid This Month</span>
            <p className="mt-1.5 font-num text-2xl sm:text-[26px] font-bold text-[var(--md-primary)]">
              {formatCurrency(summary.paidCommitments, currency)}
            </p>
          </div>
          <div>
            <span className="meta-tag block">Left After Commitments</span>
            <p
              className={`mt-1.5 font-num text-2xl sm:text-[26px] font-bold ${
                summary.leftAfterCommitments < 0
                  ? 'text-[var(--md-error)]'
                  : 'text-[var(--md-on-surface)]'
              }`}
            >
              {formatCurrency(summary.leftAfterCommitments, currency)}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[var(--md-on-surface-variant)]">
              Commitment-to-income ratio:{' '}
              <span className="font-num font-bold text-[var(--md-on-surface)]">
                {Math.round(summary.commitmentRatio)}%
              </span>
            </span>
            <span
              className={`font-bold ${
                summary.commitmentHealth === 'deficit'
                  ? 'text-[var(--md-error)]'
                  : summary.commitmentHealth === 'high'
                  ? 'text-[var(--md-tertiary)]'
                  : 'text-[var(--md-primary)]'
              }`}
            >
              {ratioLabel}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-[var(--md-surface-high)] overflow-hidden flex items-center">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, summary.commitmentRatio)}%`,
                backgroundColor:
                  summary.commitmentHealth === 'deficit'
                    ? 'var(--md-error)'
                    : summary.commitmentHealth === 'high'
                    ? 'var(--md-tertiary)'
                    : 'var(--md-commit)',
              }}
            />
            <span
              aria-hidden="true"
              className="ml-auto mr-1 h-1.5 w-1.5 rounded-full bg-[var(--md-commit)] shrink-0"
            />
          </div>
        </div>
      </section>

      <section className="m3-card p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">
              Bills for {formatMonthLabel(currentMonthKey)} ({filtered.length})
            </h2>
            <div className="flex items-center gap-1">
              {(['all', 'unpaid', 'paid'] as const).map((tab) => {
                const active = filterStatus === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterStatus(tab)}
                    className={`min-h-[34px] px-4 text-xs font-semibold capitalize transition-all cursor-pointer ${
                      active
                        ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                        : 'rounded-[10px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--md-on-surface-variant)]">
              No commitments match this filter.
            </p>
          ) : (
            <ul className="m3-divide-soft" data-testid="commitments-list">
              {filtered.map((item) => {
                const catLabel =
                  COMMITMENT_CATEGORIES.find((c) => c.id === item.category)?.label ?? 'Other';
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                    <button
                      type="button"
                      aria-label={
                        item.isPaid ? `Mark ${item.name} unpaid` : `Mark ${item.name} paid`
                      }
                      onClick={() => onTogglePaid(item.id)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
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
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate ${
                            item.isPaid
                              ? 'text-[var(--md-on-surface-variant)] line-through opacity-75'
                              : 'text-[var(--md-on-surface)]'
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="text-xs text-[var(--md-on-surface-variant)]">
                          {catLabel} · Due day {item.dueDay}
                          {item.monthKey
                            ? ` · Only ${formatMonthLabel(item.monthKey)}`
                            : item.startMonthKey && item.endMonthKey
                            ? ` · ${formatMonthLabel(item.startMonthKey)}–${formatMonthLabel(item.endMonthKey)}`
                            : item.endMonthKey
                            ? ` · Until ${formatMonthLabel(item.endMonthKey)}`
                            : item.startMonthKey
                            ? ` · From ${formatMonthLabel(item.startMonthKey)}`
                            : ''}{' '}
                          · {item.isPaid ? 'Paid' : 'Unpaid'}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-num text-sm font-bold text-[var(--md-on-surface)] mr-1">
                        {formatCurrency(item.amount, currency)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${item.name}`}
                        onClick={() => handleStartEdit(item)}
                        className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.name}`}
                        title={item.monthKey ? `Delete ${item.name}` : `Delete options for ${item.name}`}
                        onClick={() => {
                          if (item.monthKey) {
                            onDeleteCommitment(item.id, 'all');
                          } else {
                            setPendingDelete(item);
                          }
                        }}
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

      <InstallmentsSection
        currency={currency}
        currentMonthKey={currentMonthKey}
        installments={installments}
        onSaveInstallment={onSaveInstallment}
        onTogglePaid={onToggleInstallmentPaid}
        onDeleteInstallment={onDeleteInstallment}
      />

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          role="presentation"
          onClick={closeForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="commitment-modal-title"
            data-testid="commitment-form-modal"
            className="m3-menu w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="meta-tag block">{formatMonthLabel(currentMonthKey, true)}</span>
                <h2
                  id="commitment-modal-title"
                  className="mt-1 text-[20px] font-bold text-[var(--md-on-surface)]"
                >
                  {editingId ? 'Edit Commitment' : 'Add Commitment'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close commitment dialog"
                onClick={closeForm}
                className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="c-form-name" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                  Name
                </label>
                <input
                  id="c-form-name"
                  type="text"
                  placeholder="e.g. Gym Membership"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  autoFocus
                  className="m3-input w-full min-h-[48px] px-4 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="c-form-amount" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Monthly amount ({currencySymbol})
                  </label>
                  <input
                    id="c-form-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="120"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="c-form-due" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Due day (1–31)
                  </label>
                  <input
                    id="c-form-due"
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="m3-input w-full min-h-[48px] px-4 font-num text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-form-cat" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                  Category
                </label>
                <select
                  id="c-form-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CommitmentCategory)}
                  className="m3-input w-full min-h-[48px] px-4 text-sm"
                >
                  {COMMITMENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                  Applies to
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScope('recurring')}
                    className={`min-h-[40px] px-3 text-xs font-semibold transition-all cursor-pointer ${
                      scope === 'recurring'
                        ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                        : 'rounded-[12px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)]'
                    }`}
                  >
                    From {formatMonthLabel(currentMonthKey)} onwards
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('month')}
                    className={`min-h-[40px] px-3 text-xs font-semibold transition-all cursor-pointer ${
                      scope === 'month'
                        ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                        : 'rounded-[12px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)]'
                    }`}
                  >
                    Only {formatMonthLabel(currentMonthKey)}
                  </button>
                </div>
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
                  {editingId ? 'Save Changes' : 'Add Commitment'}
                </button>
              </div>
            </form>

            {!editingId && (
              <div className="pt-4 border-t m3-divider">
                <span className="meta-tag block mb-2.5">Quick add presets</span>
                <div className="flex flex-wrap gap-2">
                  {COMMITMENT_PRESETS.map((preset) => {
                    const exists = commitments.some(
                      (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
                    );
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        disabled={exists}
                        onClick={() => {
                          handleQuickPreset(preset);
                          closeForm();
                        }}
                        className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                          exists
                            ? 'bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)] opacity-55 cursor-default'
                            : 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] hover:brightness-95 cursor-pointer'
                        }`}
                      >
                        + {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          role="presentation"
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-commitment-dialog-title"
            data-testid="delete-commitment-dialog"
            className="m3-menu w-full max-w-md p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="meta-tag block">Remove Recurring Bill</span>
                <h2
                  id="delete-commitment-dialog-title"
                  className="mt-1 text-[19px] font-bold text-[var(--md-on-surface)]"
                >
                  Delete &ldquo;{pendingDelete.name}&rdquo;?
                </h2>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
                  Choose which months should be affected.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close delete dialog"
                onClick={() => setPendingDelete(null)}
                className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                data-testid="delete-commitment-month"
                onClick={() => {
                  const id = pendingDelete.id;
                  setPendingDelete(null);
                  onDeleteCommitment(id, 'month');
                }}
                className="w-full p-3.5 rounded-[16px] bg-[var(--md-surface-low)] hover:bg-[var(--md-surface-high)] transition-colors text-left flex items-start gap-3 cursor-pointer"
              >
                <CalendarMinus className="h-4 w-4 mt-0.5 text-[var(--md-primary)] shrink-0" />
                <span>
                  <span className="block text-sm font-bold text-[var(--md-on-surface)]">
                    Only {formatMonthLabel(currentMonthKey, true)}
                  </span>
                  <span className="block text-xs text-[var(--md-on-surface-variant)]">
                    Removes this bill from {formatMonthLabel(currentMonthKey)} only. Other months stay unchanged.
                  </span>
                </span>
              </button>

              <button
                type="button"
                data-testid="delete-commitment-onwards"
                onClick={() => {
                  const id = pendingDelete.id;
                  setPendingDelete(null);
                  onDeleteCommitment(id, 'onwards');
                }}
                className="w-full p-3.5 rounded-[16px] bg-[var(--md-surface-low)] hover:bg-[var(--md-surface-high)] transition-colors text-left flex items-start gap-3 cursor-pointer"
              >
                <CalendarX2 className="h-4 w-4 mt-0.5 text-[var(--md-tertiary)] shrink-0" />
                <span>
                  <span className="block text-sm font-bold text-[var(--md-on-surface)]">
                    From {formatMonthLabel(currentMonthKey, true)} onwards
                  </span>
                  <span className="block text-xs text-[var(--md-on-surface-variant)]">
                    {pendingDelete.startMonthKey && currentMonthKey <= pendingDelete.startMonthKey
                      ? `Starts in ${formatMonthLabel(pendingDelete.startMonthKey)} — removes it from this month and all future months.`
                      : `Stops this bill starting ${formatMonthLabel(currentMonthKey)}. Earlier months remain intact.`}
                  </span>
                </span>
              </button>

              <button
                type="button"
                data-testid="delete-commitment-all"
                onClick={() => {
                  const id = pendingDelete.id;
                  setPendingDelete(null);
                  onDeleteCommitment(id, 'all');
                }}
                className="w-full p-3.5 rounded-[16px] bg-[var(--md-error-container)]/60 hover:bg-[var(--md-error-container)] transition-colors text-left flex items-start gap-3 cursor-pointer"
              >
                <Trash2 className="h-4 w-4 mt-0.5 text-[var(--md-error)] shrink-0" />
                <span>
                  <span className="block text-sm font-bold text-[var(--md-on-error-container)]">
                    Delete all months
                  </span>
                  <span className="block text-xs text-[var(--md-on-error-container)]/85">
                    Permanently deletes this bill from past, current, and future months.
                  </span>
                </span>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="m3-btn-outlined min-h-[38px] px-4 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
