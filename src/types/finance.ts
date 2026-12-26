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

export type AppView =
  | 'dashboard'
  | 'commitments'
  | 'spending'
  | 'plan'
  | 'debts'
  | 'settings'
  | 'feedback'
  | 'admin-feedback';

export type FeedbackType = 'bug' | 'feedback' | 'feature';
export type FeedbackPage =
  | 'dashboard'
  | 'commitments'
  | 'spending'
  | 'plan'
  | 'debts'
  | 'settings'
  | 'general';
export type FeedbackStatus = 'open' | 'in_review' | 'resolved' | 'closed';

export interface FeedbackItem {
  id: string;
  ownerId: string;
  userEmail: string;
  userName: string;
  type: FeedbackType;
  title: string;
  description: string;
  page: FeedbackPage;
  status: FeedbackStatus;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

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

export type CommitmentDeleteMode = 'month' | 'onwards' | 'all';

export interface Commitment {
  id: string;
  name: string;
  amount: number;
  category: CommitmentCategory;
  dueDay: number;
  isPaid: boolean;
  monthKey?: string; // '' = recurring, 'YYYY-MM' = only that specific month
  startMonthKey?: string; // '' = legacy all months, 'YYYY-MM' = recurring from this month onwards
  endMonthKey?: string; // '' = open-ended, 'YYYY-MM' = last active month
  paidMonths?: string[]; // list of 'YYYY-MM' month keys marked paid
  excludedMonths?: string[]; // list of 'YYYY-MM' month keys removed for only that month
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

export type PersonalDebtDirection = 'i_owe' | 'owed_to_me';

export interface PersonalDebt {
  id: string;
  personName: string;
  direction: PersonalDebtDirection;
  amount: number;
  paidAmount: number;
  reason: string;
  dueDate: string; // YYYY-MM-DD or ''
  isSettled: boolean;
  settledDate: string; // YYYY-MM-DD or ''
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
  personalDebts?: PersonalDebt[];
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
  maxFeedbackTitleLength: 100,
  maxFeedbackDescriptionLength: 2000,
  maxFeedbackAdminNoteLength: 1000,
  maxFeedbackEmailLength: 160,
} as const;

export const ADMIN_EMAIL = 'harith.shariffudin@gmail.com';

export const FEEDBACK_TYPES: { id: FeedbackType; label: string; hint: string }[] = [
  { id: 'bug', label: 'Bug Report', hint: 'Something broke or looks wrong' },
  { id: 'feedback', label: 'Feedback', hint: 'Share your thoughts or UX notes' },
  { id: 'feature', label: 'Feature Idea', hint: 'Suggest something new to add' },
];

export const FEEDBACK_PAGES: { id: FeedbackPage; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'commitments', label: 'Commitments' },
  { id: 'spending', label: 'Spending' },
  { id: 'plan', label: 'Savings Plan' },
  { id: 'debts', label: 'Debts & IOUs' },
  { id: 'settings', label: 'Account Settings' },
  { id: 'general', label: 'General / Other' },
];

export const FEEDBACK_STATUSES: { id: FeedbackStatus; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'in_review', label: 'In Review' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'closed', label: 'Closed' },
];
