import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  CURRENCY_META,
  INSTALLMENT_CATEGORIES,
  VALIDATION_LIMITS,
  type CurrencyCode,
  type InstallmentCategory,
  type InstallmentPlan,
} from '../types/finance';
import {
  formatCurrency,
  formatMonthLabel,
  summarizeInstallmentsForMonth,
  validateInstallmentInput,
} from '../utils/budget';
import { generateId } from '../data/demoData';

const QUICK_INSTALLMENT_PRESETS: {
  name: string;
  provider: string;
  category: InstallmentCategory;
  totalMonths: number;
}[] = [
  { name: 'SPayLater Plan', provider: 'Shopee SPayLater', category: 'bnpl', totalMonths: 6 },
  { name: 'Atome Purchase', provider: 'Atome', category: 'bnpl', totalMonths: 3 },
  { name: 'Grab PayLater', provider: 'Grab PayLater', category: 'bnpl', totalMonths: 4 },
  { name: 'Credit Card EPP', provider: 'Card 0% EPP', category: 'credit_card', totalMonths: 12 },
];

interface InstallmentsSectionProps {
  currency: CurrencyCode;
  currentMonthKey: string;
  installments: InstallmentPlan[];
  onSaveInstallment: (plan: InstallmentPlan, isNew: boolean) => void;
  onTogglePaid: (installmentId: string) => void;
  onDeleteInstallment: (installmentId: string) => void;
}

export function InstallmentsSection({
  currency,
  currentMonthKey,
  installments,
  onSaveInstallment,
  onTogglePaid,
  onDeleteInstallment,
}: InstallmentsSectionProps) {
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState<InstallmentCategory>('bnpl');
  const [monthlyAmount, setMonthlyAmount] = useState('');
  const [totalMonths, setTotalMonths] = useState('6');
  const [priorPaidMonths, setPriorPaidMonths] = useState('0');
  const [startMonthKey, setStartMonthKey] = useState(currentMonthKey);
  const [dueDay, setDueDay] = useState('15');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'active' | 'all'>('active');
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!formOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeForm();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formOpen]);

  const currencySymbol = CURRENCY_META[currency].symbol;
  const summary = useMemo(
    () => summarizeInstallmentsForMonth(installments, currentMonthKey),
    [installments, currentMonthKey],
  );

  const visibleStatuses = useMemo(() => {
    if (viewMode === 'all') return summary.statuses;
    return summary.statuses.filter((s) => s.isActive);
  }, [summary.statuses, viewMode]);

  function resetForm() {
    setName('');
    setProvider('');
    setCategory('bnpl');
    setMonthlyAmount('');
    setTotalMonths('6');
    setPriorPaidMonths('0');
    setStartMonthKey(currentMonthKey);
    setDueDay('15');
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

  function handleApplyPreset(preset: (typeof QUICK_INSTALLMENT_PRESETS)[number]) {
    setEditingId(null);
    setName(preset.name);
    setProvider(preset.provider);
    setCategory(preset.category);
    setTotalMonths(String(preset.totalMonths));
    setPriorPaidMonths('0');
    setStartMonthKey(currentMonthKey);
    setError(null);
  }

  function handleStartEdit(plan: InstallmentPlan) {
    setEditingId(plan.id);
    setName(plan.name);
    setProvider(plan.provider);
    setCategory(plan.category);
    setMonthlyAmount(String(plan.monthlyAmount));
    setTotalMonths(String(plan.totalMonths));
    setPriorPaidMonths(String(plan.priorPaidMonths || 0));
    setStartMonthKey(plan.startMonthKey || currentMonthKey);
    setDueDay(String(plan.dueDay || 15));
    setError(null);
    setFormOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountVal = Number(monthlyAmount);
    const totalVal = Number(totalMonths);
    const priorVal = priorPaidMonths.trim() === '' ? 0 : Number(priorPaidMonths);
    const dueVal = Number(dueDay);
    const err = validateInstallmentInput({
      name,
      provider,
      category,
      monthlyAmount: amountVal,
      totalMonths: totalVal,
      priorPaidMonths: priorVal,
      startMonthKey,
      dueDay: dueVal,
    });
    if (err) {
      setError(err);
      return;
    }

    const existing = editingId ? installments.find((p) => p.id === editingId) : undefined;
    const plan: InstallmentPlan = {
      id: existing ? existing.id : generateId('inst'),
      name: name.trim(),
      provider: provider.trim(),
      category,
      monthlyAmount: Math.round(amountVal * 100) / 100,
      totalMonths: totalVal,
      priorPaidMonths: priorVal,
      startMonthKey,
      dueDay: dueVal,
      paidMonthKeys: existing ? existing.paidMonthKeys : [],
    };
    onSaveInstallment(plan, !existing);
    closeForm();
  }

  return (
    <section className="space-y-5 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="meta-tag block">BNPL &amp; Credit Card EPP</span>
          <h2 className="mt-1 text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
            Installment Plans
          </h2>
          <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
            Track SPayLater, Atome, Grab PayLater, and credit card installments. Active plans automatically count toward {formatMonthLabel(currentMonthKey, true)} commitments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div>
            <span className="meta-tag block">Active this month</span>
            <span className="font-num text-base font-bold text-[var(--md-on-surface)]">
              {formatCurrency(summary.activeMonthlyTotal, currency)}
            </span>
          </div>
          <div className="h-8 w-px bg-[var(--md-outline-variant)] hidden sm:block" />
          <div>
            <span className="meta-tag block">Remaining balance</span>
            <span className="font-num text-base font-bold text-[var(--md-tertiary)]">
              {formatCurrency(summary.totalRemainingBalance, currency)}
            </span>
          </div>
          <button
            type="button"
            data-testid="open-add-installment-btn"
            onClick={openAddModal}
            className="m3-btn-tonal min-h-[40px] px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Add Installment
          </button>
        </div>
      </div>

      <div className="m3-card p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4.5 w-4.5 text-[var(--md-primary)]" />
              <h3 className="text-[18px] font-bold text-[var(--md-on-surface)]">
                {viewMode === 'active'
                  ? `Active in ${formatMonthLabel(currentMonthKey)} (${visibleStatuses.length})`
                  : `All Plans (${visibleStatuses.length})`}
              </h3>
            </div>
            <div className="flex items-center gap-1">
              {(['active', 'all'] as const).map((mode) => {
                const active = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`min-h-[32px] px-3.5 text-xs font-semibold capitalize transition-all cursor-pointer ${
                      active
                        ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                        : 'rounded-[10px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    {mode === 'active' ? 'This month' : 'All'}
                  </button>
                );
              })}
            </div>
          </div>

          {visibleStatuses.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--md-on-surface-variant)]">
              {installments.length === 0
                ? 'No installment plans added yet. Click "Add Installment" to track BNPL or credit card EPP plans.'
                : `No installment plans scheduled for ${formatMonthLabel(currentMonthKey, true)}.`}
            </p>
          ) : (
            <ul className="m3-divide-soft" data-testid="installments-list">
              {visibleStatuses.map((status) => {
                const { plan } = status;
                const catLabel =
                  INSTALLMENT_CATEGORIES.find((c) => c.id === plan.category)?.label ?? 'Installment';
                const paidThisMonth = status.isPaidForMonth;
                return (
                  <li key={plan.id} className="py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={!status.isActive}
                        aria-label={
                          paidThisMonth
                            ? `Mark ${plan.name} unpaid for ${formatMonthLabel(currentMonthKey, true)}`
                            : `Mark ${plan.name} paid for ${formatMonthLabel(currentMonthKey, true)}`
                        }
                        onClick={() => onTogglePaid(plan.id)}
                        className={`flex items-center gap-3.5 min-w-0 flex-1 text-left ${
                          status.isActive ? 'cursor-pointer' : 'cursor-default opacity-75'
                        }`}
                      >
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-all ${
                            paidThisMonth
                              ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                              : status.isActive
                              ? 'border-2 border-[var(--md-outline)] bg-transparent'
                              : 'border border-dashed border-[var(--md-outline-variant)] bg-transparent'
                          }`}
                        >
                          {paidThisMonth && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              paidThisMonth || status.isCompleted
                                ? 'text-[var(--md-on-surface-variant)] line-through opacity-80'
                                : 'text-[var(--md-on-surface)]'
                            }`}
                          >
                            {plan.name}
                          </p>
                          <p className="text-xs text-[var(--md-on-surface-variant)] truncate">
                            {plan.provider ? `${plan.provider} · ` : ''}
                            {catLabel} · Due day {plan.dueDay}
                            {status.isUpcoming
                              ? ` · Starts ${formatMonthLabel(plan.startMonthKey, true)}`
                              : status.isActive
                              ? ` · Month ${status.currentInstallmentNumber}/${plan.totalMonths} · ${paidThisMonth ? 'Paid' : 'Unpaid'}`
                              : ` · Ended ${formatMonthLabel(status.endMonthKey, true)}`}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right mr-1">
                          <span className="font-num text-sm font-bold text-[var(--md-on-surface)] block leading-tight">
                            {formatCurrency(plan.monthlyAmount, currency)}
                          </span>
                          <span className="font-num text-[11px] text-[var(--md-on-surface-variant)] block">
                            /mo
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={`Edit ${plan.name}`}
                          onClick={() => handleStartEdit(plan)}
                          className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${plan.name}`}
                          onClick={() => onDeleteInstallment(plan.id)}
                          className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center hover:!bg-[var(--md-error-container)] hover:!text-[var(--md-on-error-container)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="pl-8 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--md-on-surface-variant)]">
                        <span>
                          {status.paidCount}/{plan.totalMonths} paid · Ends{' '}
                          {formatMonthLabel(status.endMonthKey, true)}
                        </span>
                        <span className="font-num font-semibold text-[var(--md-on-surface)]">
                          {status.isCompleted
                            ? 'Settled'
                            : `${formatCurrency(status.remainingBalance, currency)} left`}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--md-surface-high)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, status.progressPercent)}%`,
                            backgroundColor: status.isCompleted
                              ? 'var(--md-secondary)'
                              : 'var(--md-primary)',
                          }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
      </div>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          role="presentation"
          onClick={closeForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="installment-modal-title"
            data-testid="installment-form-modal"
            className="m3-menu w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="meta-tag block">BNPL &amp; Credit Card EPP</span>
                <h3
                  id="installment-modal-title"
                  className="mt-1 text-[20px] font-bold text-[var(--md-on-surface)]"
                >
                  {editingId ? 'Edit Installment' : 'Add Installment Plan'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close installment dialog"
                onClick={closeForm}
                className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!editingId && (
              <div className="flex flex-wrap gap-1.5">
                {QUICK_INSTALLMENT_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="min-h-[30px] px-3 rounded-full bg-[var(--md-secondary-container)] text-[11px] font-semibold text-[var(--md-on-secondary-container)] hover:brightness-95 transition-all whitespace-nowrap cursor-pointer"
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="inst-name" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                  Item / Plan name
                </label>
                <input
                  id="inst-name"
                  type="text"
                  maxLength={VALIDATION_LIMITS.maxNameLength}
                  placeholder="e.g. iPhone 16 Pro, Sofa Set"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  autoFocus
                  className="m3-input w-full min-h-[46px] px-4 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="inst-category" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Type
                  </label>
                  <select
                    id="inst-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as InstallmentCategory)}
                    className="m3-input w-full min-h-[46px] px-4 text-sm"
                  >
                    {INSTALLMENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="inst-provider" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Provider (optional)
                  </label>
                  <input
                    id="inst-provider"
                    type="text"
                    maxLength={VALIDATION_LIMITS.maxNameLength}
                    placeholder="e.g. Atome, Maybank"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="m3-input w-full min-h-[46px] px-4 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="inst-amount" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Monthly ({currencySymbol})
                  </label>
                  <input
                    id="inst-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="150"
                    value={monthlyAmount}
                    onChange={(e) => {
                      setMonthlyAmount(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input no-spin w-full min-h-[46px] px-4 font-num text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inst-due" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Due day (1–31)
                  </label>
                  <input
                    id="inst-due"
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="m3-input w-full min-h-[46px] px-4 font-num text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="inst-total-months" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Tenure (mo)
                  </label>
                  <input
                    id="inst-total-months"
                    type="number"
                    min="1"
                    max={VALIDATION_LIMITS.maxInstallmentMonths}
                    value={totalMonths}
                    onChange={(e) => {
                      setTotalMonths(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input w-full min-h-[46px] px-3 font-num text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inst-prior" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Prior paid
                  </label>
                  <input
                    id="inst-prior"
                    type="number"
                    min="0"
                    max={VALIDATION_LIMITS.maxInstallmentMonths}
                    value={priorPaidMonths}
                    onChange={(e) => {
                      setPriorPaidMonths(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input w-full min-h-[46px] px-3 font-num text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inst-start" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Start month
                  </label>
                  <input
                    id="inst-start"
                    type="month"
                    value={startMonthKey}
                    onChange={(e) => {
                      setStartMonthKey(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input w-full min-h-[46px] px-2.5 font-num text-xs"
                  />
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
                  className="m3-btn-outlined min-h-[42px] px-4 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="m3-btn-filled min-h-[42px] inline-flex items-center justify-center gap-2 px-5 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  {editingId ? 'Save Plan' : 'Add Installment Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
