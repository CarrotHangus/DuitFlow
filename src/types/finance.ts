export type CurrencyCode = 'MYR' | 'USD' | 'SGD' | 'GBP' | 'EUR';

export type StrategyId = 'balanced' | 'saver' | 'flexible' | 'custom';

export type CommitmentCategory =
  | 'housing'
  | 'transport'
  | 'utilities'
  | 'insurance'
  | 'subscriptions'
  | 'debt'
  | 'education'
  | 'family'
  | 'other';

export type ExpenseCategory =
  | 'food'
  | 'groceries'
  | 'transport'
  | 'lifestyle'
  | 'health'
  | 'shopping'
  | 'other';

export type SavingsGoalCategory =
  | 'emergency'
  | 'home'
  | 'travel'
  | 'vehicle'
  | 'education'
  | 'investment'
  | 'tech'
  | 'other';

export type ExternalFundCategory =
  | 'asb'
  | 'tabung_haji'
  | 'epf'
  | 'fixed_deposit'
  | 'unit_trust'
  | 'bank'
  | 'other';

export type AppView = 'dashboard' | 'commitments' | 'spending' | 'plan' | 'settings';

export interface BudgetProfile {
  currency: CurrencyCode;
  monthlyIncome: number;
  sideIncome: number;
  strategyId: StrategyId;
  customSpendingPercent: number;
  currentSavings: number;
  savingsGoalName: string;
  savingsGoalTarget: number;
  onboardingCompleted: boolean;
}

export type InstallmentCategory =
  | 'bnpl'
  | 'credit_card'
  | 'device'
  | 'furniture'
  | 'vehicle'
  | 'personal_loan'
  | 'other';

export interface Commitment {
  id: string;
  name: string;
  amount: number;
  category: CommitmentCategory;
  dueDay: number;
  isPaid: boolean;
  monthKey?: string; // '' = recurring every month, 'YYYY-MM' = only that specific month
  paidMonths?: string[]; // list of 'YYYY-MM' month keys marked paid
}

export interface InstallmentPlan {
  id: string;
  name: string;
  provider: string;
  category: InstallmentCategory;
  monthlyAmount: number;
  totalMonths: number;
  priorPaidMonths: number; // months already paid before tracking here
  startMonthKey: string; // YYYY-MM when the installment begins
  dueDay: number;
  paidMonthKeys: string[]; // 'YYYY-MM' month keys ticked paid in DuitFlow
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

export interface MonthlySnapshot {
  monthKey: string; // YYYY-MM
  income: number;
  commitmentsTotal: number;
  spendingTotal: number;
  savingsActual: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  monthlyAllocation: number;
  category: SavingsGoalCategory;
  targetDate: string; // YYYY-MM-DD or ''
  priority: number; // 1 = highest
}

export interface ExternalFund {
  id: string;
  name: string;
  institution: string;
  category: ExternalFundCategory;
  balance: number;
  annualReturnRate: number; // 0..100, e.g. 5.25 for 5.25% p.a.
  note: string;
}

export interface MonthlyIncome {
  monthKey: string; // YYYY-MM
  monthlyIncome: number;
  sideIncome: number;
}

export interface FinanceState {
  profile: BudgetProfile;
  commitments: Commitment[];
  expenses: Expense[];
  monthlySnapshots: MonthlySnapshot[];
  monthlyIncomes: MonthlyIncome[];
  savingsGoals: SavingsGoal[];
  externalFunds: ExternalFund[];
  installments: InstallmentPlan[];
}

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string; locale: string }> = {
  MYR: { symbol: 'RM', label: 'Malaysian Ringgit', locale: 'en-MY' },
  USD: { symbol: '$', label: 'US Dollar', locale: 'en-US' },
  SGD: { symbol: 'S$', label: 'Singapore Dollar', locale: 'en-SG' },
  GBP: { symbol: '£', label: 'British Pound', locale: 'en-GB' },
  EUR: { symbol: '€', label: 'Euro', locale: 'en-IE' },
};

export const COMMITMENT_CATEGORIES: { id: CommitmentCategory; label: string; color: string }[] = [
  { id: 'housing', label: 'Housing & Rent', color: '#0f172a' },
  { id: 'transport', label: 'Car & Loan', color: '#334155' },
  { id: 'utilities', label: 'Utilities & Internet', color: '#475569' },
  { id: 'insurance', label: 'Insurance', color: '#0f766e' },
  { id: 'debt', label: 'Debt & Financing', color: '#b45309' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#64748b' },
  { id: 'education', label: 'Education', color: '#1d4ed8' },
  { id: 'family', label: 'Family Support', color: '#7c3aed' },
  { id: 'other', label: 'Other Fixed', color: '#94a3b8' },
];

export const EXPENSE_CATEGORIES: { id: ExpenseCategory; label: string; color: string; suggestedShare: number }[] = [
  { id: 'food', label: 'Food & Dining', color: '#0f766e', suggestedShare: 0.30 },
  { id: 'groceries', label: 'Groceries', color: '#0d9488', suggestedShare: 0.25 },
  { id: 'transport', label: 'Fuel & Transit', color: '#334155', suggestedShare: 0.15 },
  { id: 'lifestyle', label: 'Lifestyle & Fun', color: '#b45309', suggestedShare: 0.12 },
  { id: 'shopping', label: 'Shopping', color: '#64748b', suggestedShare: 0.08 },
  { id: 'health', label: 'Health & Care', color: '#2563eb', suggestedShare: 0.05 },
  { id: 'other', label: 'Misc & Buffer', color: '#94a3b8', suggestedShare: 0.05 },
];

export const SAVINGS_GOAL_CATEGORIES: { id: SavingsGoalCategory; label: string }[] = [
  { id: 'emergency', label: 'Emergency Fund' },
  { id: 'home', label: 'Home & Property' },
  { id: 'travel', label: 'Travel & Holiday' },
  { id: 'vehicle', label: 'Vehicle' },
  { id: 'education', label: 'Education' },
  { id: 'investment', label: 'Investment' },
  { id: 'tech', label: 'Tech & Gear' },
  { id: 'other', label: 'Other Goal' },
];

export const EXTERNAL_FUND_CATEGORIES: {
  id: ExternalFundCategory;
  label: string;
  defaultInstitution: string;
}[] = [
  { id: 'asb', label: 'ASB', defaultInstitution: 'ASNB' },
  { id: 'tabung_haji', label: 'Tabung Haji', defaultInstitution: 'Lembaga Tabung Haji' },
  { id: 'epf', label: 'EPF / KWSP', defaultInstitution: 'KWSP' },
  { id: 'fixed_deposit', label: 'Fixed Deposit', defaultInstitution: 'Bank FD' },
  { id: 'unit_trust', label: 'Unit Trust / ETF', defaultInstitution: 'Fund Manager' },
  { id: 'bank', label: 'Bank Savings', defaultInstitution: 'Savings Account' },
  { id: 'other', label: 'Other Fund', defaultInstitution: '' },
];

export const COMMITMENT_PRESETS: { name: string; category: CommitmentCategory; dueDay: number; suggestedRatio: number }[] = [
  { name: 'Rent / Mortgage', category: 'housing', dueDay: 1, suggestedRatio: 0.25 },
  { name: 'Car Loan', category: 'transport', dueDay: 5, suggestedRatio: 0.12 },
  { name: 'Electricity & Water', category: 'utilities', dueDay: 15, suggestedRatio: 0.03 },
  { name: 'Internet & Mobile', category: 'utilities', dueDay: 18, suggestedRatio: 0.025 },
  { name: 'Medical Insurance', category: 'insurance', dueDay: 10, suggestedRatio: 0.04 },
  { name: 'Gym / Subscriptions', category: 'subscriptions', dueDay: 20, suggestedRatio: 0.015 },
];

export const INSTALLMENT_CATEGORIES: {
  id: InstallmentCategory;
  label: string;
  defaultProvider: string;
}[] = [
  { id: 'bnpl', label: 'BNPL', defaultProvider: 'SPayLater' },
  { id: 'credit_card', label: 'Credit Card Installment', defaultProvider: 'Card EPP' },
  { id: 'device', label: 'Device & Tech', defaultProvider: '0% EPP' },
  { id: 'furniture', label: 'Home & Furniture', defaultProvider: 'Store Plan' },
  { id: 'vehicle', label: 'Vehicle / Financing', defaultProvider: 'Auto Finance' },
  { id: 'personal_loan', label: 'Personal Loan', defaultProvider: 'Bank' },
  { id: 'other', label: 'Other Installment', defaultProvider: '' },
];

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  monthKeyPattern: /^[0-9]{4}-[0-9]{2}$/,
  dateKeyPattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  maxIncome: 100000000,
  maxAmount: 10000000,
  maxSavings: 1000000000,
  maxAnnualReturnRate: 100,
  maxInstallmentMonths: 360,
  maxPaidMonthsList: 120,
  maxNameLength: 80,
  maxDescriptionLength: 120,
} as const;
