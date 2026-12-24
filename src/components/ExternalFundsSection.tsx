import React, { useEffect, useState } from 'react';
import {
  Building2,
  Coins,
  Landmark,
  Minus,
  Pencil,
  PiggyBank,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  CURRENCY_META,
  EXTERNAL_FUND_CATEGORIES,
  VALIDATION_LIMITS,
  type CurrencyCode,
  type ExternalFund,
  type ExternalFundCategory,
} from '../types/finance';
import {
  formatCurrency,
  roundMoney,
  summarizeExternalFunds,
  validateExternalFundInput,
} from '../utils/budget';
import { generateId } from '../data/demoData';

const QUICK_FUND_PRESETS: {
  name: string;
  institution: string;
  category: ExternalFundCategory;
  annualReturnRate: number;
  note: string;
}[] = [
  {
    name: 'ASB',
    institution: 'ASNB',
    category: 'asb',
    annualReturnRate: 5.25,
    note: 'Dividend reinvested annually',
  },
  {
    name: 'Tabung Haji',
    institution: 'Lembaga Tabung Haji',
    category: 'tabung_haji',
    annualReturnRate: 3.1,
    note: 'Hajj savings account',
  },
  {
    name: 'EPF / KWSP',
    institution: 'KWSP',
    category: 'epf',
    annualReturnRate: 5.5,
    note: 'Retirement savings balance',
  },
  {
    name: 'Fixed Deposit',
    institution: 'Bank FD',
    category: 'fixed_deposit',
    annualReturnRate: 3.5,
    note: 'Fixed-term deposit',
  },
];

const SHORT_FUND_LABELS: Record<ExternalFundCategory, string> = {
  asb: 'ASB',
  tabung_haji: 'Tabung Haji',
  epf: 'EPF / KWSP',
  fixed_deposit: 'Fixed Deposit',
  unit_trust: 'Unit Trust',
  bank: 'Bank',
  other: 'Other',
};

function FundCategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: ExternalFundCategory;
  className?: string;
}) {
  switch (category) {
    case 'asb':
      return <TrendingUp className={className} />;
    case 'tabung_haji':
      return <ShieldCheck className={className} />;
    case 'epf':
      return <Landmark className={className} />;
    case 'fixed_deposit':
      return <Building2 className={className} />;
    case 'unit_trust':
      return <Coins className={className} />;
    case 'bank':
      return <PiggyBank className={className} />;
    default:
      return <Wallet className={className} />;
  }
}

function getFundCategoryLabel(category: ExternalFundCategory): string {
  return EXTERNAL_FUND_CATEGORIES.find((c) => c.id === category)?.label ?? 'Other Fund';
}

interface FundFormModalProps {
  currency: CurrencyCode;
  editingFund: ExternalFund | null;
  onSave: (fund: ExternalFund, isNew: boolean) => void;
  onClose: () => void;
}

function FundFormModal({ currency, editingFund, onSave, onClose }: FundFormModalProps) {
  const currencySymbol = CURRENCY_META[currency].symbol;
  const [name, setName] = useState(editingFund?.name ?? '');
  const [category, setCategory] = useState<ExternalFundCategory>(editingFund?.category ?? 'asb');
  const [institution, setInstitution] = useState(editingFund?.institution ?? 'ASNB');
  const [balance, setBalance] = useState(editingFund ? String(editingFund.balance) : '0');
  const [annualReturnRate, setAnnualReturnRate] = useState(
    editingFund && editingFund.annualReturnRate > 0 ? String(editingFund.annualReturnRate) : '',
  );
  const [note, setNote] = useState(editingFund?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  function handleSelectCategory(nextCategory: ExternalFundCategory) {
    setCategory(nextCategory);
    if (!editingFund) {
      const meta = EXTERNAL_FUND_CATEGORIES.find((c) => c.id === nextCategory);
      if (meta && (name.trim() === '' || EXTERNAL_FUND_CATEGORIES.some((c) => c.label === name.trim()))) {
        setName(nextCategory === 'other' ? '' : meta.label);
      }
      if (
        meta &&
        (institution.trim() === '' ||
          EXTERNAL_FUND_CATEGORIES.some((c) => c.defaultInstitution === institution.trim()))
      ) {
        setInstitution(meta.defaultInstitution);
      }
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const balanceNum = balance.trim() === '' ? 0 : Number(balance);
    const rateNum = annualReturnRate.trim() === '' ? 0 : Number(annualReturnRate);

    const validationError = validateExternalFundInput({
      name,
      institution,
      balance: balanceNum,
      annualReturnRate: rateNum,
      note,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    onSave(
      {
        id: editingFund?.id ?? generateId('f'),
        name: name.trim(),
        institution: institution.trim(),
        category,
        balance: roundMoney(balanceNum),
        annualReturnRate: roundMoney(rateNum),
        note: note.trim(),
      },
      !editingFund,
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
        aria-labelledby="fund-modal-title"
        className="m3-menu w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 id="fund-modal-title" className="text-[20px] font-bold text-[var(--md-on-surface)]">
              {editingFund ? 'Edit Saving Fund' : 'Add Saving Fund'}
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Track money held in external accounts such as ASB, Tabung Haji, EPF, or fixed deposits.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close saving fund dialog"
            onClick={onClose}
            className="m3-icon-btn h-9 w-9 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <span className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
              Fund type
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {EXTERNAL_FUND_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`min-h-[40px] px-2.5 flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border border-[var(--md-primary)]'
                        : 'rounded-[14px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] border border-transparent hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    <FundCategoryIcon category={cat.id} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{SHORT_FUND_LABELS[cat.id]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="fund-form-name"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Fund name
              </label>
              <input
                id="fund-form-name"
                type="text"
                maxLength={VALIDATION_LIMITS.maxNameLength}
                placeholder="e.g. ASB, Tabung Haji, EPF Account 1"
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
              <label
                htmlFor="fund-form-institution"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Institution <span className="font-normal">(optional)</span>
              </label>
              <input
                id="fund-form-institution"
                type="text"
                maxLength={VALIDATION_LIMITS.maxNameLength}
                placeholder="e.g. ASNB, KWSP, Maybank"
                value={institution}
                onChange={(e) => {
                  setInstitution(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input w-full min-h-[48px] px-4 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="fund-form-balance"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Current balance ({currencySymbol})
              </label>
              <input
                id="fund-form-balance"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={balance}
                onChange={(e) => {
                  setBalance(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="fund-form-rate"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Est. dividend / return (% p.a.){' '}
                <span className="font-normal">(optional)</span>
              </label>
              <input
                id="fund-form-rate"
                type="number"
                inputMode="decimal"
                min="0"
                max={VALIDATION_LIMITS.maxAnnualReturnRate}
                step="0.01"
                placeholder="e.g. 5.25"
                value={annualReturnRate}
                onChange={(e) => {
                  setAnnualReturnRate(e.target.value);
                  if (error) setError(null);
                }}
                className="m3-input no-spin w-full min-h-[48px] px-4 font-num text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="fund-form-note"
              className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
            >
              Note <span className="font-normal">(optional)</span>
            </label>
            <input
              id="fund-form-note"
              type="text"
              maxLength={VALIDATION_LIMITS.maxDescriptionLength}
              placeholder="e.g. Long-term dividend fund, matured in Dec"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError(null);
              }}
              className="m3-input w-full min-h-[48px] px-4 text-sm"
            />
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
              {editingFund ? 'Save Changes' : 'Add Fund'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ExternalFundsSectionProps {
  currency: CurrencyCode;
  funds: ExternalFund[];
  goalsTotalSaved: number;
  onSaveFund: (fund: ExternalFund, isNew: boolean) => void;
  onDeleteFund: (fundId: string) => void;
  onAdjustBalance: (fundId: string, deltaAmount: number) => void;
}

export function ExternalFundsSection({
  currency,
  funds,
  goalsTotalSaved,
  onSaveFund,
  onDeleteFund,
  onAdjustBalance,
}: ExternalFundsSectionProps) {
  const currencySymbol = CURRENCY_META[currency].symbol;
  const sortedFunds = [...funds].sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
  const summary = summarizeExternalFunds(sortedFunds);
  const combinedSavings = roundMoney(summary.totalBalance + Math.max(0, goalsTotalSaved));

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFund, setEditingFund] = useState<ExternalFund | null>(null);
  const [updatingFundId, setUpdatingFundId] = useState<string | null>(null);
  const [adjustMode, setAdjustMode] = useState<'add' | 'withdraw'>('add');
  const [adjustAmount, setAdjustAmount] = useState('');

  function openNewModal() {
    setEditingFund(null);
    setModalOpen(true);
  }

  function openEditModal(fund: ExternalFund) {
    setEditingFund(fund);
    setModalOpen(true);
  }

  function handlePresetClick(preset: (typeof QUICK_FUND_PRESETS)[number]) {
    onSaveFund(
      {
        id: generateId('f'),
        name: preset.name,
        institution: preset.institution,
        category: preset.category,
        balance: 0,
        annualReturnRate: preset.annualReturnRate,
        note: preset.note,
      },
      true,
    );
  }

  function submitAdjustment(fund: ExternalFund) {
    const val = Number(adjustAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    onAdjustBalance(fund.id, adjustMode === 'add' ? val : -val);
    setAdjustAmount('');
    setUpdatingFundId(null);
  }

  return (
    <section
      aria-label="Other saving funds"
      data-testid="external-funds-section"
      className="m3-card p-5 sm:p-7 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]">
            Other Saving Funds
          </h2>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
            Track balances kept outside your monthly budget — ASB, Tabung Haji, EPF, fixed deposits, and more.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="m3-btn-filled inline-flex min-h-[40px] items-center gap-1.5 px-5 text-xs font-semibold whitespace-nowrap self-start lg:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Add Fund
        </button>
      </div>

      {/* Totals Summary Bar */}
      {sortedFunds.length > 0 && (
        <div className="m3-tile p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <span className="meta-tag block">Total Tracked</span>
              <p
                data-testid="external-funds-total"
                className="mt-1 font-num text-lg sm:text-xl font-bold text-[var(--md-primary)]"
              >
                {formatCurrency(summary.totalBalance, currency)}
              </p>
            </div>
            <div>
              <span className="meta-tag block">Combined w/ Goals</span>
              <p className="mt-1 font-num text-lg sm:text-xl font-bold text-[var(--md-on-surface)]">
                {formatCurrency(combinedSavings, currency)}
              </p>
            </div>
            <div>
              <span className="meta-tag block">Est. Annual Dividend</span>
              <p className="mt-1 font-num text-lg sm:text-xl font-bold text-[var(--md-secondary)]">
                {summary.estimatedAnnualDividend > 0
                  ? `+${formatCurrency(summary.estimatedAnnualDividend, currency)}`
                  : '—'}
              </p>
            </div>
            <div>
              <span className="meta-tag block">Accounts Tracked</span>
              <p className="mt-1 font-num text-lg sm:text-xl font-bold text-[var(--md-on-surface)]">
                {summary.count}
                {summary.weightedReturnRate > 0 && (
                  <span className="ml-2 text-xs font-semibold text-[var(--md-on-surface-variant)]">
                    ~{summary.weightedReturnRate}% avg
                  </span>
                )}
              </p>
            </div>
          </div>

          {summary.totalBalance > 0 && summary.byCategory.length > 1 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-[var(--md-on-surface-variant)]">
                {summary.byCategory.map((item) => (
                  <span key={item.category}>
                    <strong className="text-[var(--md-on-surface)]">
                      {SHORT_FUND_LABELS[item.category]}
                    </strong>{' '}
                    <span className="font-num">
                      {formatCurrency(item.total, currency)} ({Math.round(item.sharePercent)}%)
                    </span>
                  </span>
                ))}
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--md-surface-highest)] overflow-hidden flex">
                {summary.byCategory.map((item, idx) => {
                  const paletteVars = [
                    'var(--md-primary)',
                    'var(--md-secondary)',
                    'var(--md-tertiary)',
                    'var(--md-outline)',
                  ];
                  return (
                    <div
                      key={item.category}
                      style={{
                        width: `${item.sharePercent}%`,
                        backgroundColor: paletteVars[idx % paletteVars.length],
                      }}
                      title={`${SHORT_FUND_LABELS[item.category]}: ${Math.round(item.sharePercent)}%`}
                      className="h-full transition-all duration-300"
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fund Cards or Empty State */}
      {sortedFunds.length === 0 ? (
        <div className="m3-tile px-6 py-10 text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
            <Landmark className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold text-[var(--md-on-surface)]">
              No external saving funds yet
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
              Keep tabs on your ASB, Tabung Haji, EPF, or fixed deposit balances in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_FUND_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className="m3-btn-tonal min-h-[38px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          data-testid="external-funds-grid"
          className={`grid grid-cols-1 md:grid-cols-2 ${
            sortedFunds.length === 2 || sortedFunds.length === 4 ? '' : 'xl:grid-cols-3'
          } gap-4`}
        >
          {sortedFunds.map((fund) => {
            const isUpdating = updatingFundId === fund.id;
            const sharePercent =
              summary.totalBalance > 0
                ? Math.round((Math.max(0, fund.balance) / summary.totalBalance) * 100)
                : 0;
            const estDividend =
              fund.balance > 0 && fund.annualReturnRate > 0
                ? roundMoney((fund.balance * fund.annualReturnRate) / 100)
                : 0;

            return (
              <article
                key={fund.id}
                data-testid={`fund-card-${fund.id}`}
                className="m3-card-tonal p-4 sm:p-5 flex flex-col justify-between gap-4 border border-[var(--md-outline-variant)]/40"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
                        <FundCategoryIcon category={fund.category} className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[14px] sm:text-[15px] font-bold text-[var(--md-on-surface)] truncate">
                          {fund.name}
                        </h3>
                        <p className="text-[11px] font-medium text-[var(--md-on-surface-variant)] truncate">
                          {fund.institution || getFundCategoryLabel(fund.category)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${fund.name}`}
                        onClick={() => openEditModal(fund)}
                        className="m3-icon-btn h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${fund.name}`}
                        onClick={() => onDeleteFund(fund.id)}
                        className="m3-icon-btn h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center hover:!bg-[var(--md-error-container)] hover:!text-[var(--md-on-error-container)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-num text-xl font-bold text-[var(--md-on-surface)]">
                        {formatCurrency(fund.balance, currency)}
                      </span>
                      {summary.totalBalance > 0 && (
                        <span className="font-num text-xs font-semibold text-[var(--md-on-surface-variant)]">
                          {sharePercent}% of total
                        </span>
                      )}
                    </div>

                    {fund.annualReturnRate > 0 && (
                      <p className="mt-1 text-xs text-[var(--md-primary)] font-num font-semibold">
                        {fund.annualReturnRate}% p.a.
                        {estDividend > 0 && (
                          <span className="text-[var(--md-on-surface-variant)] font-medium">
                            {' '}
                            · ~{formatCurrency(estDividend, currency)}/yr est.
                          </span>
                        )}
                      </p>
                    )}

                    {fund.note && (
                      <p className="mt-1.5 text-[11px] text-[var(--md-on-surface-variant)] line-clamp-2">
                        {fund.note}
                      </p>
                    )}
                  </div>
                </div>

                {/* Inline Quick Add / Withdraw */}
                <div className="pt-3 border-t m3-divider">
                  {!isUpdating ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--md-on-surface-variant)]">
                        {getFundCategoryLabel(fund.category)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Update balance for ${fund.name}`}
                        onClick={() => {
                          setUpdatingFundId(fund.id);
                          setAdjustMode('add');
                          setAdjustAmount('');
                        }}
                        className="m3-btn-tonal min-h-[34px] inline-flex items-center gap-1 px-3.5 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Update
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setAdjustMode('add')}
                          className={`flex-1 min-h-[30px] text-xs font-semibold transition-all cursor-pointer ${
                            adjustMode === 'add'
                              ? 'rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                              : 'rounded-[10px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]'
                          }`}
                        >
                          <Plus className="inline h-3 w-3 mr-0.5" />
                          Deposit
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdjustMode('withdraw')}
                          className={`flex-1 min-h-[30px] text-xs font-semibold transition-all cursor-pointer ${
                            adjustMode === 'withdraw'
                              ? 'rounded-full bg-[var(--md-error)] text-white'
                              : 'rounded-[10px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]'
                          }`}
                        >
                          <Minus className="inline h-3 w-3 mr-0.5" />
                          Withdraw
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[100, 500, 1000].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              onAdjustBalance(fund.id, adjustMode === 'add' ? chip : -chip);
                              setUpdatingFundId(null);
                              setAdjustAmount('');
                            }}
                            className="rounded-full bg-[var(--md-surface-highest)] px-2.5 py-1 text-[11px] font-num font-bold text-[var(--md-on-surface)] hover:brightness-95 cursor-pointer"
                          >
                            {adjustMode === 'add' ? '+' : '-'}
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
                          aria-label={`Amount to ${adjustMode} for ${fund.name}`}
                          placeholder={`Amount (${currencySymbol})`}
                          value={adjustAmount}
                          onChange={(e) => setAdjustAmount(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              submitAdjustment(fund);
                            }
                          }}
                          className="m3-input no-spin flex-1 min-h-[36px] px-3 font-num text-xs"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => submitAdjustment(fund)}
                          className="m3-btn-filled min-h-[36px] px-3.5 text-xs font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel balance update"
                          onClick={() => setUpdatingFundId(null)}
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

      {modalOpen && (
        <FundFormModal
          currency={currency}
          editingFund={editingFund}
          onSave={onSaveFund}
          onClose={() => setModalOpen(false)}
        />
      )}
    </section>
  );
}
