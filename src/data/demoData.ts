import type { FinanceState } from '../types/finance';
import { getCurrentMonthKey, shiftMonthKey } from '../utils/budget';

export function createEmptyState(): FinanceState {
  return {
    profile: {
      currency: 'MYR',
      monthlyIncome: 0,
      sideIncome: 0,
      strategyId: 'balanced',
      customSpendingPercent: 50,
      currentSavings: 0,
      savingsGoalName: 'Emergency Fund',
      savingsGoalTarget: 15000,
      onboardingCompleted: false,
    },
    commitments: [],
    expenses: [],
    monthlySnapshots: [],
    monthlyIncomes: [],
    savingsGoals: [],
    externalFunds: [],
    installments: [],
  };
}

export function createDemoState(currentMonthKey = getCurrentMonthKey()): FinanceState {
  return {
    profile: {
      currency: 'MYR',
      monthlyIncome: 6200,
      sideIncome: 800,
      strategyId: 'balanced',
      customSpendingPercent: 50,
      currentSavings: 14500,
      savingsGoalName: 'Home Down Payment',
      savingsGoalTarget: 45000,
      onboardingCompleted: true,
    },
    commitments: [
      { id: 'c_rent', name: 'Apartment Rent', amount: 1650, category: 'housing', dueDay: 1, isPaid: true, monthKey: '', paidMonths: [currentMonthKey] },
      { id: 'c_car', name: 'Car Loan', amount: 780, category: 'transport', dueDay: 5, isPaid: true, monthKey: '', paidMonths: [currentMonthKey] },
      { id: 'c_utilities', name: 'Electricity & Water', amount: 190, category: 'utilities', dueDay: 12, isPaid: true, monthKey: '', paidMonths: [currentMonthKey] },
      { id: 'c_internet', name: 'Fibre Internet & Mobile', amount: 189, category: 'utilities', dueDay: 18, isPaid: false, monthKey: '', paidMonths: [] },
      { id: 'c_insurance', name: 'Medical & Life Insurance', amount: 310, category: 'insurance', dueDay: 10, isPaid: true, monthKey: '', paidMonths: [currentMonthKey] },
      { id: 'c_subs', name: 'Cloud & Streaming', amount: 65, category: 'subscriptions', dueDay: 22, isPaid: false, monthKey: '', paidMonths: [] },
    ],
    expenses: [
      { id: 'e_1', description: 'Weekly groceries at Jaya Grocer', amount: 265, category: 'groceries', date: `${currentMonthKey}-04`, monthKey: currentMonthKey },
      { id: 'e_2', description: 'Weekday lunches & coffee', amount: 185, category: 'food', date: `${currentMonthKey}-07`, monthKey: currentMonthKey },
      { id: 'e_3', description: 'Petrol refill & toll top-up', amount: 140, category: 'transport', date: `${currentMonthKey}-09`, monthKey: currentMonthKey },
      { id: 'e_4', description: 'Weekend family dinner', amount: 168, category: 'food', date: `${currentMonthKey}-13`, monthKey: currentMonthKey },
      { id: 'e_5', description: 'Fresh produce & pantry restock', amount: 192, category: 'groceries', date: `${currentMonthKey}-16`, monthKey: currentMonthKey },
      { id: 'e_6', description: 'Running shoes', amount: 249, category: 'shopping', date: `${currentMonthKey}-19`, monthKey: currentMonthKey },
      { id: 'e_7', description: 'Cinema & bowling night', amount: 96, category: 'lifestyle', date: `${currentMonthKey}-21`, monthKey: currentMonthKey },
      { id: 'e_8', description: 'Dental checkup', amount: 110, category: 'health', date: `${currentMonthKey}-22`, monthKey: currentMonthKey },
    ],
    monthlySnapshots: [
      { monthKey: shiftMonthKey(currentMonthKey, -5), income: 6400, commitmentsTotal: 3100, spendingTotal: 1950, savingsActual: 1350 },
      { monthKey: shiftMonthKey(currentMonthKey, -4), income: 6500, commitmentsTotal: 3100, spendingTotal: 1820, savingsActual: 1580 },
      { monthKey: shiftMonthKey(currentMonthKey, -3), income: 6800, commitmentsTotal: 3184, spendingTotal: 2140, savingsActual: 1476 },
      { monthKey: shiftMonthKey(currentMonthKey, -2), income: 6750, commitmentsTotal: 3184, spendingTotal: 1710, savingsActual: 1856 },
      { monthKey: shiftMonthKey(currentMonthKey, -1), income: 7000, commitmentsTotal: 3184, spendingTotal: 1890, savingsActual: 1926 },
    ],
    monthlyIncomes: [
      { monthKey: shiftMonthKey(currentMonthKey, -2), monthlyIncome: 6200, sideIncome: 550 },
      { monthKey: shiftMonthKey(currentMonthKey, -1), monthlyIncome: 6200, sideIncome: 800 },
      { monthKey: currentMonthKey, monthlyIncome: 6200, sideIncome: 800 },
    ],
    savingsGoals: [
      {
        id: 'g_emergency',
        name: 'Emergency Fund',
        targetAmount: 19104,
        currentAmount: 8000,
        monthlyAllocation: 600,
        category: 'emergency',
        targetDate: '',
        priority: 1,
      },
      {
        id: 'g_home',
        name: 'Home Down Payment',
        targetAmount: 45000,
        currentAmount: 5000,
        monthlyAllocation: 950,
        category: 'home',
        targetDate: '',
        priority: 2,
      },
      {
        id: 'g_japan',
        name: 'Japan Autumn Trip',
        targetAmount: 8000,
        currentAmount: 1500,
        monthlyAllocation: 358,
        category: 'travel',
        targetDate: '2027-10-15',
        priority: 3,
      },
    ],
    externalFunds: [
      {
        id: 'f_asb',
        name: 'ASB',
        institution: 'ASNB',
        category: 'asb',
        balance: 28500,
        annualReturnRate: 5.25,
        note: 'Core long-term dividend fund',
      },
      {
        id: 'f_th',
        name: 'Tabung Haji',
        institution: 'Lembaga Tabung Haji',
        category: 'tabung_haji',
        balance: 12400,
        annualReturnRate: 3.1,
        note: 'Hajj savings account',
      },
      {
        id: 'f_epf',
        name: 'EPF / KWSP',
        institution: 'KWSP',
        category: 'epf',
        balance: 46800,
        annualReturnRate: 5.5,
        note: 'Retirement savings balance',
      },
    ],
    installments: [
      {
        id: 'i_spay',
        name: 'Wireless Earbuds',
        provider: 'SPayLater',
        category: 'bnpl',
        monthlyAmount: 85,
        totalMonths: 6,
        priorPaidMonths: 0,
        startMonthKey: shiftMonthKey(currentMonthKey, -2),
        dueDay: 15,
        paidMonthKeys: [shiftMonthKey(currentMonthKey, -2), shiftMonthKey(currentMonthKey, -1)],
      },
      {
        id: 'i_epp',
        name: 'Laptop 0% EPP',
        provider: 'Maybank EzyPay',
        category: 'credit_card',
        monthlyAmount: 220,
        totalMonths: 12,
        priorPaidMonths: 2,
        startMonthKey: shiftMonthKey(currentMonthKey, -4),
        dueDay: 20,
        paidMonthKeys: [shiftMonthKey(currentMonthKey, -2), shiftMonthKey(currentMonthKey, -1), currentMonthKey],
      },
    ],
  };
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}
