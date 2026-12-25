import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { CURRENCY_META, type CurrencyCode } from '../types/finance';
import { formatCurrency, formatMonthLabel, validateIncomeStep } from '../utils/budget';

interface EditMonthIncomeModalProps {
  monthKey: string;
  currency: CurrencyCode;
  monthlyIncome: number;
  sideIncome: number;
  defaultMonthlyIncome: number;
  defaultSideIncome: number;
  isCustom: boolean;
  onSave: (monthKey: string, monthlyIncome: number, sideIncome: number) => void;
  onResetToDefault: (monthKey: string) => void;
  onClose: () => void;
}

export function EditMonthIncomeModal({
  monthKey,
  currency,
  monthlyIncome,
  sideIncome,
  defaultMonthlyIncome,
  defaultSideIncome,
  isCustom,
  onSave,
  onResetToDefault,
  onClose,
}: EditMonthIncomeModalProps) {
  const currencySymbol = CURRENCY_META[currency].symbol;
  const monthLabel = formatMonthLabel(monthKey, true);

  const [primaryText, setPrimaryText] = useState(monthlyIncome > 0 ? String(monthlyIncome) : '');
  const [sideText, setSideText] = useState(sideIncome > 0 ? String(sideIncome) : '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const primary = Number(primaryText);
    const side = sideText.trim() === '' ? 0 : Number(sideText);
    const err = validateIncomeStep(primary, side);
    if (err) {
      setError(err);
      return;
    }
    onSave(monthKey, Math.round(primary * 100) / 100, Math.round(side * 100) / 100);
    onClose();
  }

  const previewTotal = Math.max(0, Number(primaryText) || 0) + Math.max(0, Number(sideText) || 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="month-income-modal-title"
        className="m3-menu w-full max-w-md p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <span className="meta-tag block">{monthLabel}</span>
            <h2
              id="month-income-modal-title"
              className="mt-1 text-[20px] font-bold text-[var(--md-on-surface)]"
            >
              Edit Month Income
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Changes only apply to {monthLabel}. Other months keep their own income.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close income dialog"
            onClick={onClose}
            className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="month-income-primary"
              className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
            >
              Take-home salary ({currencySymbol})
            </label>
            <input
              id="month-income-primary"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="0"
              value={primaryText}
              onChange={(e) => {
                setPrimaryText(e.target.value);
                if (error) setError(null);
              }}
              className="m3-input no-spin w-full min-h-[50px] px-4 font-num text-base font-bold"
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="month-income-side"
              className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
            >
              Extra / side income ({currencySymbol}){' '}
              <span className="font-normal">(optional)</span>
            </label>
            <input
              id="month-income-side"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="0"
              value={sideText}
              onChange={(e) => {
                setSideText(e.target.value);
                if (error) setError(null);
              }}
              className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
            />
          </div>

          <div className="m3-tile px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-[var(--md-on-surface-variant)]">Total for {monthLabel}</span>
            <span className="font-num text-sm font-bold text-[var(--md-on-surface)]">
              {formatCurrency(previewTotal, currency)}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs font-semibold text-[var(--md-on-error-container)]"
            >
              {error}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
            {isCustom ? (
              <button
                type="button"
                onClick={() => {
                  onResetToDefault(monthKey);
                  onClose();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] cursor-pointer"
                title={`Reset to default (${formatCurrency(defaultMonthlyIncome + defaultSideIncome, currency)})`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Use default
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="m3-btn-outlined min-h-[42px] px-4 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="m3-btn-filled min-h-[42px] px-5 text-xs font-semibold cursor-pointer"
              >
                Save for {formatMonthLabel(monthKey)}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
