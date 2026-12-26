import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CalendarClock,
  Check,
  Copy,
  HandCoins,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CURRENCY_META,
  type CurrencyCode,
  type PersonalDebt,
  type PersonalDebtDirection,
} from '../types/finance';
import {
  buildDebtReminderMessage,
  formatCurrency,
  getCurrentDateKey,
  getDebtRemaining,
  getDebtReminderStatus,
  roundMoney,
  summarizePersonalDebts,
  validatePersonalDebtInput,
} from '../utils/budget';
import { generateId } from '../data/demoData';

interface DebtsViewProps {
  currency: CurrencyCode;
  debts: PersonalDebt[];
  onSaveDebt: (debt: PersonalDebt, isNew: boolean) => void;
  onDeleteDebt: (id: string) => void;
  onNotify: (message: string) => void;
}

type DebtFilter = 'all' | 'i_owe' | 'owed_to_me' | 'settled';

export function DebtsView({
  currency,
  debts,
  onSaveDebt,
  onDeleteDebt,
  onNotify,
}: DebtsViewProps) {
  const [direction, setDirection] = useState<PersonalDebtDirection>('i_owe');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState<DebtFilter>('all');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<PersonalDebt | null>(null);
  const [paymentInput, setPaymentInput] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const todayDateKey = getCurrentDateKey();
  const currencySymbol = CURRENCY_META[currency].symbol;

  useEffect(() => {
    if (!paymentTarget && !formOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (paymentTarget) setPaymentTarget(null);
        else if (formOpen) closeForm();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paymentTarget, formOpen]);

  const summary = useMemo(
    () => summarizePersonalDebts(debts, todayDateKey),
    [debts, todayDateKey],
  );

  const urgentReminders = useMemo(() => {
    return debts
      .filter((d) => !d.isSettled && d.dueDate)
      .map((debt) => ({ debt, status: getDebtReminderStatus(debt, todayDateKey) }))
      .filter(
        ({ status }) =>
          status.state === 'overdue' ||
          status.state === 'due_today' ||
          status.state === 'due_soon',
      )
      .sort((a, b) => (a.status.daysDiff ?? 999) - (b.status.daysDiff ?? 999));
  }, [debts, todayDateKey]);

  const filteredDebts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = debts.filter((d) => {
      if (filter === 'settled' && !d.isSettled) return false;
      if (filter === 'i_owe' && (d.isSettled || d.direction !== 'i_owe')) return false;
      if (filter === 'owed_to_me' && (d.isSettled || d.direction !== 'owed_to_me')) return false;
      if (q) {
        return (
          d.personName.toLowerCase().includes(q) ||
          d.reason.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return list.sort((a, b) => {
      if (a.isSettled !== b.isSettled) return a.isSettled ? 1 : -1;
      const aHasDue = Boolean(a.dueDate);
      const bHasDue = Boolean(b.dueDate);
      if (aHasDue !== bHasDue) return aHasDue ? -1 : 1;
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      return a.personName.localeCompare(b.personName);
    });
  }, [debts, filter, search]);

  function resetForm() {
    setDirection('i_owe');
    setPersonName('');
    setAmount('');
    setReason('');
    setDueDate('');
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
    const existing = editingId ? debts.find((d) => d.id === editingId) : undefined;
    const paidAmount = existing ? Math.min(existing.paidAmount, Math.max(0, amountVal || 0)) : 0;

    const err = validatePersonalDebtInput({
      personName,
      direction,
      amount: amountVal,
      paidAmount,
      reason,
      dueDate,
    });
    if (err) {
      setError(err);
      return;
    }

    const roundedAmount = roundMoney(amountVal);
    const roundedPaid = roundMoney(paidAmount);
    const isSettled = roundedPaid >= roundedAmount;

    const item: PersonalDebt = {
      id: existing ? existing.id : generateId('d'),
      personName: personName.trim(),
      direction,
      amount: roundedAmount,
      paidAmount: roundedPaid,
      reason: reason.trim(),
      dueDate: dueDate.trim(),
      isSettled,
      settledDate: isSettled ? existing?.settledDate || todayDateKey : '',
    };

    onSaveDebt(item, !existing);
    closeForm();
  }

  function handleStartEdit(debt: PersonalDebt) {
    setEditingId(debt.id);
    setDirection(debt.direction);
    setPersonName(debt.personName);
    setAmount(String(debt.amount));
    setReason(debt.reason);
    setDueDate(debt.dueDate);
    setError(null);
    setFormOpen(true);
  }

  function handleToggleSettled(debt: PersonalDebt) {
    const nextSettled = !debt.isSettled;
    const updated: PersonalDebt = {
      ...debt,
      isSettled: nextSettled,
      paidAmount: nextSettled ? debt.amount : debt.paidAmount >= debt.amount ? 0 : debt.paidAmount,
      settledDate: nextSettled ? todayDateKey : '',
    };
    onSaveDebt(updated, false);
  }

  function openPaymentModal(debt: PersonalDebt) {
    setPaymentTarget(debt);
    setPaymentInput(String(getDebtRemaining(debt)));
    setPaymentError(null);
  }

  function handleApplyPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentTarget) return;
    const addAmount = Number(paymentInput);
    const remaining = getDebtRemaining(paymentTarget);
    if (!Number.isFinite(addAmount) || addAmount <= 0) {
      setPaymentError('Enter a payment amount greater than 0.');
      return;
    }
    if (addAmount > remaining + 0.001) {
      setPaymentError(`Amount cannot exceed the remaining ${formatCurrency(remaining, currency)}.`);
      return;
    }
    const nextPaid = roundMoney(Math.min(paymentTarget.amount, paymentTarget.paidAmount + addAmount));
    const isSettled = nextPaid >= paymentTarget.amount - 0.001;
    onSaveDebt(
      {
        ...paymentTarget,
        paidAmount: isSettled ? paymentTarget.amount : nextPaid,
        isSettled,
        settledDate: isSettled ? todayDateKey : '',
      },
      false,
    );
    setPaymentTarget(null);
    setPaymentInput('');
    setPaymentError(null);
  }

  async function handleCopyReminder(debt: PersonalDebt) {
    const text = buildDebtReminderMessage(debt, currency);
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Copied reminder for ${debt.personName}.`);
    } catch {
      onNotify('Could not access clipboard. Please copy manually.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="meta-tag block">Reminders · Friends &amp; Family</span>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
            Debts &amp; IOUs
          </h1>
        </div>
        <button
          type="button"
          data-testid="open-add-debt-btn"
          onClick={openAddModal}
          className="m3-btn-filled min-h-[44px] px-5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Add Debt
        </button>
      </div>

      {/* Summary Hero Card */}
      <section className="m3-card p-6 sm:p-7">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-5 border-b m3-divider">
          <div>
            <span className="meta-tag block">Net Balance</span>
            <p
              data-testid="debts-net-balance"
              className={`mt-1.5 font-num text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] ${
                summary.netBalance > 0
                  ? 'text-[var(--md-secondary)]'
                  : summary.netBalance < 0
                  ? 'text-[var(--md-error)]'
                  : 'text-[var(--md-on-surface)]'
              }`}
            >
              {summary.netBalance > 0 ? '+' : ''}
              {formatCurrency(summary.netBalance, currency)}
            </p>
            <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
              {summary.netBalance > 0
                ? 'More is owed to you overall'
                : summary.netBalance < 0
                ? 'You owe more overall'
                : 'All even right now'}
            </p>
          </div>

          <div>
            <span className="meta-tag block flex items-center gap-1.5">
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--md-error)]" />
              You Owe
            </span>
            <p
              data-testid="debts-i-owe-total"
              className="mt-1.5 font-num text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[var(--md-on-surface)]"
            >
              {formatCurrency(summary.totalIOwe, currency)}
            </p>
            <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
              {summary.openIOweCount} open {summary.openIOweCount === 1 ? 'reminder' : 'reminders'}
            </p>
          </div>

          <div>
            <span className="meta-tag block flex items-center gap-1.5">
              <ArrowDownLeft className="h-3.5 w-3.5 text-[var(--md-secondary)]" />
              Owed to You
            </span>
            <p
              data-testid="debts-owed-to-me-total"
              className="mt-1.5 font-num text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[var(--md-on-surface)]"
            >
              {formatCurrency(summary.totalOwedToMe, currency)}
            </p>
            <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
              {summary.openOwedToMeCount} open {summary.openOwedToMeCount === 1 ? 'reminder' : 'reminders'}
            </p>
          </div>
        </div>

        <p className="pt-4 text-xs text-[var(--md-on-surface-variant)]">
          Personal reminders are kept separate from your monthly bills and budget calculations so your cashflow stays accurate.
        </p>
      </section>

      {/* Upcoming & Overdue Reminder Banner */}
      {urgentReminders.length > 0 && (
        <section
          aria-label="Due reminders"
          className="m3-card-tonal p-5 sm:p-6 border border-[var(--md-outline-variant)]/50"
        >
          <div className="flex items-center gap-2 mb-3">
            <Bell className="h-4 w-4 text-[var(--md-tertiary)] shrink-0" />
            <h2 className="text-sm font-bold text-[var(--md-on-surface)]">
              {summary.overdueCount > 0
                ? `${summary.overdueCount} overdue`
                : ''}
              {summary.overdueCount > 0 && summary.dueSoonCount > 0 ? ' · ' : ''}
              {summary.dueSoonCount > 0
                ? `${summary.dueSoonCount} due within 7 days`
                : ''}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {urgentReminders.slice(0, 6).map(({ debt, status }) => {
              const isOverdue = status.state === 'overdue';
              const rem = getDebtRemaining(debt);
              return (
                <button
                  key={debt.id}
                  type="button"
                  onClick={() => openPaymentModal(debt)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    isOverdue
                      ? 'bg-[var(--md-error-container)] text-[var(--md-on-error-container)]'
                      : 'bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                  }`}
                >
                  <span>
                    {debt.direction === 'i_owe' ? 'Pay' : 'Remind'} {debt.personName}
                  </span>
                  <span className="font-num font-bold">{formatCurrency(rem, currency)}</span>
                  <span className="opacity-80">· {status.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filters & List */}
      <section className="m3-card p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b m3-divider">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${debts.length})` },
                { id: 'i_owe', label: `I owe (${summary.openIOweCount})` },
                { id: 'owed_to_me', label: `Owed to me (${summary.openOwedToMeCount})` },
                { id: 'settled', label: `Settled (${summary.settledCount})` },
              ] as { id: DebtFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  filter === opt.id
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="h-4 w-4 text-[var(--md-on-surface-variant)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Search person or note"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="m3-input w-full min-h-[38px] pl-9 pr-3 text-xs"
            />
          </div>
        </div>

        {filteredDebts.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-[var(--md-surface-low)] inline-flex items-center justify-center text-[var(--md-on-surface-variant)]">
              <HandCoins className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-[var(--md-on-surface)]">
              {debts.length === 0 ? 'No personal debts recorded yet' : 'No matching reminders'}
            </p>
            <p className="mt-1 text-xs text-[var(--md-on-surface-variant)] max-w-sm mx-auto">
              {debts.length === 0
                ? 'Keep track of dinner splits, family loans, or cash borrowed from friends — with optional due dates and partial payments.'
                : 'Try switching filters or clearing your search.'}
            </p>
          </div>
        ) : (
          <div className="m3-divide-soft">
            {filteredDebts.map((debt) => {
              const rem = getDebtRemaining(debt);
              const status = getDebtReminderStatus(debt, todayDateKey);
              const pctPaid =
                debt.amount > 0 ? Math.min(100, Math.round((debt.paidAmount / debt.amount) * 100)) : 0;
              const isIOwe = debt.direction === 'i_owe';

              return (
                <div
                  key={debt.id}
                  data-testid={`debt-row-${debt.id}`}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      aria-label={
                        debt.isSettled
                          ? `Reopen debt with ${debt.personName}`
                          : `Mark debt with ${debt.personName} as settled`
                      }
                      onClick={() => handleToggleSettled(debt)}
                      className={`mt-0.5 h-6 w-6 rounded-full shrink-0 inline-flex items-center justify-center border-2 transition-colors cursor-pointer ${
                        debt.isSettled
                          ? 'bg-[var(--md-secondary)] border-[var(--md-secondary)] text-[var(--md-on-secondary)]'
                          : 'border-[var(--md-outline)] hover:border-[var(--md-primary)]'
                      }`}
                    >
                      {debt.isSettled && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-bold truncate ${
                            debt.isSettled
                              ? 'line-through text-[var(--md-on-surface-variant)]'
                              : 'text-[var(--md-on-surface)]'
                          }`}
                        >
                          {debt.personName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            debt.isSettled
                              ? 'bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]'
                              : isIOwe
                              ? 'bg-[var(--md-error-container)] text-[var(--md-on-error-container)]'
                              : 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
                          }`}
                        >
                          {debt.isSettled
                            ? 'Settled'
                            : isIOwe
                            ? 'I owe'
                            : 'Owed to me'}
                        </span>
                        {!debt.isSettled && debt.dueDate && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              status.state === 'overdue'
                                ? 'text-[var(--md-error)]'
                                : status.state === 'due_today' || status.state === 'due_soon'
                                ? 'text-[var(--md-tertiary)]'
                                : 'text-[var(--md-on-surface-variant)]'
                            }`}
                          >
                            <CalendarClock className="h-3 w-3" />
                            {status.label}
                          </span>
                        )}
                      </div>

                      {debt.reason && (
                        <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)] truncate">
                          {debt.reason}
                        </p>
                      )}

                      {!debt.isSettled && debt.paidAmount > 0 && (
                        <div className="mt-2 max-w-[240px]">
                          <div className="flex items-center justify-between text-[11px] text-[var(--md-on-surface-variant)] mb-1">
                            <span>Paid {formatCurrency(debt.paidAmount, currency)}</span>
                            <span className="font-num font-semibold">{pctPaid}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--md-surface-high)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--md-primary)] transition-all"
                              style={{ width: `${pctPaid}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-9 sm:pl-0 shrink-0">
                    <div className="text-left sm:text-right">
                      <p
                        className={`font-num text-base font-bold ${
                          debt.isSettled
                            ? 'text-[var(--md-on-surface-variant)]'
                            : isIOwe
                            ? 'text-[var(--md-error)]'
                            : 'text-[var(--md-secondary)]'
                        }`}
                      >
                        {formatCurrency(debt.isSettled ? debt.amount : rem, currency)}
                      </p>
                      {!debt.isSettled && debt.paidAmount > 0 && (
                        <p className="text-[11px] font-num text-[var(--md-on-surface-variant)]">
                          of {formatCurrency(debt.amount, currency)}
                        </p>
                      )}
                      {debt.isSettled && debt.settledDate && (
                        <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                          Settled {debt.settledDate}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {!debt.isSettled && (
                        <>
                          <button
                            type="button"
                            onClick={() => openPaymentModal(debt)}
                            className="m3-btn-tonal min-h-[34px] px-3 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Record pay
                          </button>
                          <button
                            type="button"
                            title="Copy reminder message"
                            aria-label={`Copy reminder message for ${debt.personName}`}
                            onClick={() => void handleCopyReminder(debt)}
                            className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        title="Edit"
                        aria-label={`Edit debt with ${debt.personName}`}
                        onClick={() => handleStartEdit(debt)}
                        className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        aria-label={`Delete debt with ${debt.personName}`}
                        onClick={() => onDeleteDebt(debt.id)}
                        className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center hover:text-[var(--md-error)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Debt Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          role="presentation"
          onClick={closeForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="debt-modal-title"
            data-testid="debt-form-modal"
            className="m3-menu w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="meta-tag block">Reminders · Friends &amp; Family</span>
                <h2
                  id="debt-modal-title"
                  className="mt-1 text-[20px] font-bold text-[var(--md-on-surface)]"
                >
                  {editingId ? 'Edit debt note' : 'Add a debt or IOU'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close debt dialog"
                onClick={closeForm}
                className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Direction toggle */}
              <div className="inline-flex rounded-full bg-[var(--md-surface-low)] p-1 border border-[var(--md-outline-variant)]/50">
                <button
                  type="button"
                  data-testid="debt-direction-i-owe"
                  onClick={() => setDirection('i_owe')}
                  className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    direction === 'i_owe'
                      ? 'bg-[var(--md-error-container)] text-[var(--md-on-error-container)]'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  I owe them
                </button>
                <button
                  type="button"
                  data-testid="debt-direction-owed-to-me"
                  onClick={() => setDirection('owed_to_me')}
                  className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    direction === 'owed_to_me'
                      ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                  They owe me
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="debt-person"
                    className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
                  >
                    Person
                  </label>
                  <input
                    id="debt-person"
                    data-testid="debt-person-input"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Bob, Nur"
                    value={personName}
                    onChange={(e) => {
                      setPersonName(e.target.value);
                      if (error) setError(null);
                    }}
                    autoFocus
                    className="m3-input w-full min-h-[46px] px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="debt-amount"
                    className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
                  >
                    Amount ({currencySymbol})
                  </label>
                  <input
                    id="debt-amount"
                    data-testid="debt-amount-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input no-spin w-full min-h-[46px] px-3.5 font-num text-sm font-semibold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="debt-reason"
                    className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
                  >
                    Note / Reason <span className="font-normal">(optional)</span>
                  </label>
                  <input
                    id="debt-reason"
                    data-testid="debt-reason-input"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Dinner split"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input w-full min-h-[46px] px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="debt-due-date"
                    className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
                  >
                    Reminder date <span className="font-normal">(optional)</span>
                  </label>
                  <input
                    id="debt-due-date"
                    data-testid="debt-due-input"
                    type="date"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      if (error) setError(null);
                    }}
                    className="m3-input w-full min-h-[46px] px-3.5 text-sm"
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

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeForm}
                  className="m3-btn-outlined min-h-[42px] px-4 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="debt-submit-btn"
                  className="m3-btn-filled min-h-[42px] px-5 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                  {editingId ? 'Save changes' : 'Add Debt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Partial Payment Modal */}
      {paymentTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          role="presentation"
          onClick={() => setPaymentTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="debt-payment-title"
            className="m3-menu w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="meta-tag block">
                  {paymentTarget.direction === 'i_owe' ? 'Repayment to' : 'Received from'}
                </span>
                <h2
                  id="debt-payment-title"
                  className="mt-1 text-lg font-bold text-[var(--md-on-surface)]"
                >
                  {paymentTarget.personName}
                </h2>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
                  Remaining: {formatCurrency(getDebtRemaining(paymentTarget), currency)} of{' '}
                  {formatCurrency(paymentTarget.amount, currency)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close payment modal"
                onClick={() => setPaymentTarget(null)}
                className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleApplyPayment} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="debt-pay-amount"
                  className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
                >
                  Payment amount ({currencySymbol})
                </label>
                <input
                  id="debt-pay-amount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={paymentInput}
                  onChange={(e) => {
                    setPaymentInput(e.target.value);
                    if (paymentError) setPaymentError(null);
                  }}
                  className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-base font-bold"
                  autoFocus
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    { label: '25%', mult: 0.25 },
                    { label: '50%', mult: 0.5 },
                    { label: 'Full remaining', mult: 1 },
                  ].map((q) => {
                    const val = roundMoney(getDebtRemaining(paymentTarget) * q.mult);
                    return (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => {
                          setPaymentInput(String(val));
                          setPaymentError(null);
                        }}
                        className="m3-btn-outlined min-h-[32px] px-3 text-[11px] font-semibold cursor-pointer"
                      >
                        {q.label} ({formatCurrency(val, currency)})
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentError && (
                <p
                  role="alert"
                  className="rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs font-semibold text-[var(--md-on-error-container)]"
                >
                  {paymentError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPaymentTarget(null)}
                  className="m3-btn-outlined min-h-[40px] px-4 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="m3-btn-filled min-h-[40px] px-5 text-xs font-semibold cursor-pointer"
                >
                  Save payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
