import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoAllocateMonthlySavings,
  buildCategoryAllocations,
  buildMonthlyChartSeries,
  buildProfileForMonth,
  buildSavingsProjection,
  buildStrategySuggestions,
  calculateBudgetSummary,
  calculateGoalProgress,
  endCommitmentFromMonth,
  excludeCommitmentMonth,
  formatCurrency,
  getCurrentDateKey,
  getCurrentMonthKey,
  getEffectiveCurrentSavings,
  getHealthGuidance,
  getInstallmentMonthStatus,
  isCommitmentPaidForMonth,
  migrateLegacyGoalIfNeeded,
  resolveCommitmentsForMonth,
  resolveMonthIncome,
  shiftMonthKey,
  summarizeExternalFunds,
  summarizeInstallmentsForMonth,
  summarizeSavingsGoals,
  syncProfileFromGoals,
  toggleCommitmentPaidMonths,
  toggleInstallmentPaidMonths,
  buildDebtReminderMessage,
  getDebtRemaining,
  getDebtReminderStatus,
  summarizePersonalDebts,
  validateCommitmentInput,
  validateExpenseInput,
  validateExternalFundInput,
  validateIncomeStep,
  validateInstallmentInput,
  validatePersonalDebtInput,
  validateSavingsGoalInput,
} from './budget';
import type {
  BudgetProfile,
  Commitment,
  Expense,
  ExternalFund,
  InstallmentPlan,
  MonthlyIncome,
  MonthlySnapshot,
  PersonalDebt,
  SavingsGoal,
} from '../types/finance';

const baseProfile: BudgetProfile = {
  currency: 'MYR',
  monthlyIncome: 6500,
  sideIncome: 500,
  strategyId: 'balanced',
  customSpendingPercent: 50,
  currentSavings: 10000,
  savingsGoalName: 'Emergency Fund',
  savingsGoalTarget: 25000,
  onboardingCompleted: true,
};

const sampleCommitments: Commitment[] = [
  { id: 'c1', name: 'Rent', amount: 1800, category: 'housing', dueDay: 1, isPaid: true },
  { id: 'c2', name: 'Car Loan', amount: 750, category: 'transport', dueDay: 5, isPaid: false },
];

const sampleExpenses: Expense[] = [
  { id: 'e1', description: 'Groceries', amount: 300, category: 'groceries', date: '2026-12-03', monthKey: '2026-12' },
  { id: 'e2', description: 'Dinner', amount: 150, category: 'food', date: '2026-12-05', monthKey: '2026-12' },
];

test('calculateBudgetSummary computes exact leftover, split, and daily allowance', () => {
  const summary = calculateBudgetSummary(baseProfile, sampleCommitments, sampleExpenses, '2026-12');
  assert.equal(summary.totalIncome, 7000);
  assert.equal(summary.totalCommitments, 2550);
  assert.equal(summary.paidCommitments, 1800);
  assert.equal(summary.unpaidCommitments, 750);
  assert.equal(summary.leftAfterCommitments, 4450);
  assert.equal(summary.suggestedSpending, 2225);
  assert.equal(summary.suggestedSavings, 2225);
  assert.equal(summary.actualSpent, 450);
  assert.equal(summary.remainingToSpend, 1775);
  assert.equal(summary.projectedSavings, 4000);
  assert.equal(summary.commitmentHealth, 'healthy');
  assert.equal(summary.emergencyFundTarget, 15300);
  assert.equal(summary.emergencyFundMonthsAway, 3);
  assert.equal(summary.goalMonthsAway, 7);
});

test('calculateBudgetSummary handles deficit when commitments exceed income', () => {
  const tightProfile: BudgetProfile = { ...baseProfile, monthlyIncome: 2000, sideIncome: 0 };
  const summary = calculateBudgetSummary(tightProfile, sampleCommitments, [], '2026-12');
  assert.equal(summary.leftAfterCommitments, -550);
  assert.equal(summary.commitmentHealth, 'deficit');
  assert.equal(summary.suggestedSpending, 0);
  assert.equal(summary.suggestedSavings, 0);
  assert.equal(summary.emergencyFundMonthsAway, null);
});

test('buildStrategySuggestions returns three distinct strategies summing to leftover', () => {
  const list = buildStrategySuggestions(7000, 4450, '2026-12');
  assert.equal(list.length, 3);
  for (const s of list) {
    assert.equal(Math.round(s.recommendedSpending + s.recommendedSavings), 4450);
  }
  const saver = list.find((s) => s.id === 'saver')!;
  assert.ok(saver.recommendedSavings > list.find((s) => s.id === 'balanced')!.recommendedSavings);
});

test('buildCategoryAllocations sums suggested shares and tracks actual spend', () => {
  const allocations = buildCategoryAllocations(2000, sampleExpenses);
  const totalSuggested = allocations.reduce((sum, a) => sum + a.suggestedAmount, 0);
  assert.equal(Math.round(totalSuggested), 2000);
  assert.equal(allocations.find((a) => a.category === 'groceries')!.actualAmount, 300);
  assert.equal(allocations.find((a) => a.category === 'food')!.actualAmount, 150);
});

test('buildMonthlyChartSeries replaces current month with live summary', () => {
  const snapshots: MonthlySnapshot[] = [
    { monthKey: '2026-11', income: 6800, commitmentsTotal: 2500, spendingTotal: 1900, savingsActual: 2400 },
  ];
  const live = calculateBudgetSummary(baseProfile, sampleCommitments, sampleExpenses, '2026-12');
  const series = buildMonthlyChartSeries(snapshots, '2026-12', live, 6);
  assert.equal(series.length, 6);
  assert.equal(series[4].monthKey, '2026-11');
  assert.equal(series[4].savings, 2400);
  assert.equal(series[5].monthKey, '2026-12');
  assert.equal(series[5].spending, 450);
});

test('buildSavingsProjection compounds linearly over 12 months', () => {
  const proj = buildSavingsProjection(10000, 1500, '2026-12', 12);
  assert.equal(proj.length, 13);
  assert.equal(proj[0].projectedTotal, 10000);
  assert.equal(proj[12].projectedTotal, 28000);
});

test('validators and helpers enforce strict boundaries', () => {
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(formatCurrency(1250, 'MYR'), 'RM1,250');
  assert.equal(formatCurrency(-45.5, 'USD'), '-$45.50');
  assert.ok(validateIncomeStep(0, 0) !== null);
  assert.equal(validateIncomeStep(5000, 500), null);
  assert.ok(validateCommitmentInput('', 100, 5) !== null);
  assert.ok(validateCommitmentInput('Rent', -10, 5) !== null);
  assert.equal(validateCommitmentInput('Rent', 1500, 1), null);
  assert.ok(validateExpenseInput('Coffee', 12, 'bad-date') !== null);
  assert.equal(validateExpenseInput('Coffee', 12, '2026-12-24'), null);
});

test('getHealthGuidance pairs suggestedSavings with targetSavingsRate', () => {
  const summary = calculateBudgetSummary(baseProfile, sampleCommitments, [], '2026-12');
  assert.equal(summary.targetSavingsRate, Math.round((2225 / 7000) * 10000) / 100);
  const g = getHealthGuidance(summary, 'MYR');
  assert.ok(g.detail.includes('RM2,225'));
  assert.ok(g.detail.includes('32% planned savings rate'));
});

test('calculateGoalProgress tracks active, completed, and unallocated goals', () => {
  const activeGoal: SavingsGoal = {
    id: 'g1',
    name: 'Emergency Fund',
    targetAmount: 10000,
    currentAmount: 4000,
    monthlyAllocation: 500,
    category: 'emergency',
    targetDate: '',
    priority: 1,
  };
  const prog = calculateGoalProgress(activeGoal, '2026-12');
  assert.equal(prog.percent, 40);
  assert.equal(prog.remaining, 6000);
  assert.equal(prog.isCompleted, false);
  assert.equal(prog.monthsAway, 12);
  assert.equal(prog.projectedMonthLabel, 'Dec 2027');

  const doneGoal: SavingsGoal = { ...activeGoal, currentAmount: 12000 };
  const doneProg = calculateGoalProgress(doneGoal, '2026-12');
  assert.equal(doneProg.percent, 100);
  assert.equal(doneProg.remaining, 0);
  assert.equal(doneProg.isCompleted, true);
  assert.equal(doneProg.monthsAway, 0);

  const idleGoal: SavingsGoal = { ...activeGoal, monthlyAllocation: 0 };
  const idleProg = calculateGoalProgress(idleGoal, '2026-12');
  assert.equal(idleProg.monthsAway, null);
  assert.equal(idleProg.projectedMonthLabel, null);
});

test('summarizeSavingsGoals aggregates totals and flags over-allocation', () => {
  const goals: SavingsGoal[] = [
    { id: 'g1', name: 'Emergency', targetAmount: 10000, currentAmount: 5000, monthlyAllocation: 600, category: 'emergency', targetDate: '', priority: 1 },
    { id: 'g2', name: 'Japan Trip', targetAmount: 5000, currentAmount: 5000, monthlyAllocation: 0, category: 'travel', targetDate: '', priority: 2 },
    { id: 'g3', name: 'Car', targetAmount: 15000, currentAmount: 2000, monthlyAllocation: 800, category: 'vehicle', targetDate: '', priority: 3 },
  ];
  const s = summarizeSavingsGoals(goals, 1200);
  assert.equal(s.totalSaved, 12000);
  assert.equal(s.totalTarget, 30000);
  assert.equal(s.totalRemaining, 18000);
  assert.equal(s.overallPercent, 40);
  assert.equal(s.totalMonthlyAllocated, 1400);
  assert.equal(s.unallocatedMonthly, -200);
  assert.equal(s.isOverAllocated, true);
  assert.equal(s.activeGoalsCount, 2);
  assert.equal(s.completedGoalsCount, 1);
});

test('autoAllocateMonthlySavings splits available savings across incomplete goals only', () => {
  const goals: SavingsGoal[] = [
    { id: 'g1', name: 'Emergency', targetAmount: 10000, currentAmount: 2000, monthlyAllocation: 0, category: 'emergency', targetDate: '', priority: 1 },
    { id: 'g2', name: 'Done Goal', targetAmount: 3000, currentAmount: 3000, monthlyAllocation: 500, category: 'tech', targetDate: '', priority: 2 },
    { id: 'g3', name: 'Home', targetAmount: 50000, currentAmount: 5000, monthlyAllocation: 0, category: 'home', targetDate: '', priority: 3 },
    { id: 'g4', name: 'Trip', targetAmount: 8000, currentAmount: 1000, monthlyAllocation: 0, category: 'travel', targetDate: '', priority: 4 },
  ];
  const updated = autoAllocateMonthlySavings(goals, 1000);
  assert.equal(updated.find((g) => g.id === 'g1')!.monthlyAllocation, 334);
  assert.equal(updated.find((g) => g.id === 'g2')!.monthlyAllocation, 0);
  assert.equal(updated.find((g) => g.id === 'g3')!.monthlyAllocation, 333);
  assert.equal(updated.find((g) => g.id === 'g4')!.monthlyAllocation, 333);
  assert.equal(updated.reduce((s, g) => s + g.monthlyAllocation, 0), 1000);
});

test('validateSavingsGoalInput, migration, and profile sync work cleanly', () => {
  assert.ok(validateSavingsGoalInput({ name: '', targetAmount: 1000, currentAmount: 0, monthlyAllocation: 100 }) !== null);
  assert.ok(validateSavingsGoalInput({ name: 'Trip', targetAmount: 0, currentAmount: 0, monthlyAllocation: 100 }) !== null);
  assert.ok(validateSavingsGoalInput({ name: 'Trip', targetAmount: 5000, currentAmount: -10, monthlyAllocation: 100 }) !== null);
  assert.ok(validateSavingsGoalInput({ name: 'Trip', targetAmount: 5000, currentAmount: 0, monthlyAllocation: 100, targetDate: 'invalid' }) !== null);
  assert.equal(validateSavingsGoalInput({ name: 'Trip', targetAmount: 5000, currentAmount: 500, monthlyAllocation: 250, targetDate: '2027-06-01' }), null);

  const migrated = migrateLegacyGoalIfNeeded(baseProfile, []);
  assert.equal(migrated.length, 1);
  assert.equal(migrated[0].name, 'Emergency Fund');
  assert.equal(migrated[0].currentAmount, 10000);
  assert.equal(migrated[0].targetAmount, 25000);
  assert.equal(migrated[0].category, 'emergency');

  const synced = syncProfileFromGoals(baseProfile, [
    { id: 'g2', name: 'Second', targetAmount: 5000, currentAmount: 1000, monthlyAllocation: 200, category: 'travel', targetDate: '', priority: 2 },
    { id: 'g1', name: 'First', targetAmount: 12000, currentAmount: 3500, monthlyAllocation: 400, category: 'home', targetDate: '', priority: 1 },
  ]);
  assert.equal(synced.currentSavings, 4500);
  assert.equal(synced.savingsGoalName, 'First');
  assert.equal(synced.savingsGoalTarget, 12000);
  assert.equal(getEffectiveCurrentSavings(baseProfile, []), 10000);
});

test('summarizeExternalFunds computes total balance, dividend estimate, and category shares', () => {
  const empty = summarizeExternalFunds([]);
  assert.equal(empty.totalBalance, 0);
  assert.equal(empty.estimatedAnnualDividend, 0);
  assert.equal(empty.weightedReturnRate, 0);
  assert.equal(empty.count, 0);
  assert.deepEqual(empty.byCategory, []);

  const funds: ExternalFund[] = [
    { id: 'f1', name: 'ASB', institution: 'ASNB', category: 'asb', balance: 20000, annualReturnRate: 5.25, note: 'Long-term' },
    { id: 'f2', name: 'Tabung Haji', institution: 'Lembaga Tabung Haji', category: 'tabung_haji', balance: 10000, annualReturnRate: 3.1, note: 'Hajj savings' },
    { id: 'f3', name: 'EPF Account 1', institution: 'KWSP', category: 'epf', balance: 50000, annualReturnRate: 5.5, note: '' },
  ];
  const s = summarizeExternalFunds(funds);
  assert.equal(s.count, 3);
  assert.equal(s.totalBalance, 80000);
  // 20000 * 5.25% = 1050; 10000 * 3.1% = 310; 50000 * 5.5% = 2750 => total = 4110
  assert.equal(s.estimatedAnnualDividend, 4110);
  assert.equal(s.weightedReturnRate, 5.14);
  assert.equal(s.byCategory[0].category, 'epf');
  assert.equal(s.byCategory[0].sharePercent, 62.5);
  assert.equal(s.byCategory[1].category, 'asb');
  assert.equal(s.byCategory[1].sharePercent, 25);
});

test('validateExternalFundInput rejects invalid names, balances, rates, and notes', () => {
  assert.ok(validateExternalFundInput({ name: '   ', balance: 1000, annualReturnRate: 5 }) !== null);
  assert.ok(validateExternalFundInput({ name: 'A'.repeat(81), balance: 1000, annualReturnRate: 5 }) !== null);
  assert.ok(validateExternalFundInput({ name: 'ASB', balance: -1, annualReturnRate: 5 }) !== null);
  assert.ok(validateExternalFundInput({ name: 'ASB', balance: 1000, annualReturnRate: -0.5 }) !== null);
  assert.ok(validateExternalFundInput({ name: 'ASB', balance: 1000, annualReturnRate: 105 }) !== null);
  assert.ok(validateExternalFundInput({ name: 'ASB', balance: 1000, annualReturnRate: 5, note: 'N'.repeat(121) }) !== null);
  assert.equal(
    validateExternalFundInput({
      name: 'ASB',
      institution: 'ASNB',
      balance: 15000,
      annualReturnRate: 5.25,
      note: 'Dividend reinvested annually',
    }),
    null,
  );
  assert.equal(validateExternalFundInput({ name: 'Tabung Haji', balance: 0, annualReturnRate: 0 }), null);
});

test('getCurrentMonthKey and getCurrentDateKey format real-time local dates', () => {
  const d = new Date(2026, 0, 7); // Jan 7, 2026 local
  assert.equal(getCurrentMonthKey(d), '2026-01');
  assert.equal(getCurrentDateKey(d), '2026-01-07');
  assert.match(getCurrentMonthKey(), /^\d{4}-\d{2}$/);
});

test('resolveMonthIncome and buildProfileForMonth isolate income edits per month', () => {
  const overrides: MonthlyIncome[] = [
    { monthKey: '2026-11', monthlyIncome: 5800, sideIncome: 200 },
    { monthKey: '2026-12', monthlyIncome: 8200, sideIncome: 1000 },
  ];

  const nov = resolveMonthIncome(baseProfile, overrides, '2026-11');
  assert.deepEqual(nov, { monthlyIncome: 5800, sideIncome: 200, isCustom: true });

  const dec = resolveMonthIncome(baseProfile, overrides, '2026-12');
  assert.deepEqual(dec, { monthlyIncome: 8200, sideIncome: 1000, isCustom: true });

  const jan = resolveMonthIncome(baseProfile, overrides, '2027-01');
  assert.deepEqual(jan, { monthlyIncome: 0, sideIncome: 0, isCustom: false });

  const novSummary = calculateBudgetSummary(
    buildProfileForMonth(baseProfile, overrides, '2026-11'),
    sampleCommitments,
    [],
    '2026-11',
  );
  const decSummary = calculateBudgetSummary(
    buildProfileForMonth(baseProfile, overrides, '2026-12'),
    sampleCommitments,
    [],
    '2026-12',
  );
  assert.equal(novSummary.totalIncome, 6000);
  assert.equal(decSummary.totalIncome, 9200);
  assert.notEqual(novSummary.suggestedSpending, decSummary.suggestedSpending);
});

test('per-month commitment paid status and filtering isolate months independently', () => {
  const list: Commitment[] = [
    { id: 'c1', name: 'Rent', amount: 1500, category: 'housing', dueDay: 1, isPaid: false, monthKey: '', paidMonths: ['2026-11'] },
    { id: 'c2', name: 'Road Tax', amount: 400, category: 'transport', dueDay: 10, isPaid: false, monthKey: '2026-12', paidMonths: [] },
  ];

  assert.equal(isCommitmentPaidForMonth(list[0], '2026-11'), true);
  assert.equal(isCommitmentPaidForMonth(list[0], '2026-12'), false);

  const toggledDec = toggleCommitmentPaidMonths(list[0], '2026-12');
  assert.equal(toggledDec.isPaid, true);
  assert.deepEqual(toggledDec.paidMonths, ['2026-11', '2026-12']);

  const untoggledNov = toggleCommitmentPaidMonths({ ...list[0], paidMonths: toggledDec.paidMonths }, '2026-11');
  assert.equal(untoggledNov.isPaid, false);
  assert.deepEqual(untoggledNov.paidMonths, ['2026-12']);

  const novItems = resolveCommitmentsForMonth(list, '2026-11');
  assert.equal(novItems.length, 1);
  assert.equal(novItems[0].id, 'c1');
  assert.equal(novItems[0].isPaid, true);

  const decItems = resolveCommitmentsForMonth(list, '2026-12');
  assert.equal(decItems.length, 2);
  assert.equal(decItems[0].isPaid, false);
  assert.equal(decItems[1].id, 'c2');

  // Recurring commitment added in 2026-12 only affects 2026-12 and onwards
  const forwardRecurring: Commitment = {
    id: 'c3',
    name: 'Gym',
    amount: 150,
    category: 'subscriptions',
    dueDay: 5,
    isPaid: false,
    monthKey: '',
    startMonthKey: '2026-12',
    paidMonths: [],
    excludedMonths: [],
  };
  assert.equal(resolveCommitmentsForMonth([forwardRecurring], '2026-11').length, 0);
  assert.equal(resolveCommitmentsForMonth([forwardRecurring], '2026-12').length, 1);
  assert.equal(resolveCommitmentsForMonth([forwardRecurring], '2027-01').length, 1);

  // Deleting a recurring commitment in 2026-12 only excludes 2026-12
  const excludedDec = excludeCommitmentMonth(
    { ...forwardRecurring, paidMonths: ['2026-12', '2027-01'] },
    '2026-12',
  );
  assert.equal(excludedDec.isPaid, false);
  assert.deepEqual(excludedDec.paidMonths, ['2027-01']);
  assert.deepEqual(excludedDec.excludedMonths, ['2026-12']);

  const updatedForward: Commitment = { ...forwardRecurring, ...excludedDec };
  assert.equal(resolveCommitmentsForMonth([updatedForward], '2026-11').length, 0);
  assert.equal(resolveCommitmentsForMonth([updatedForward], '2026-12').length, 0);
  assert.equal(resolveCommitmentsForMonth([updatedForward], '2027-01').length, 1);

  // Ending a recurring commitment from Dec onwards when it started in Oct preserves Oct-Nov and hides Dec+
  const multiMonthRecurring: Commitment = {
    id: 'c4',
    name: 'Streaming',
    amount: 50,
    category: 'subscriptions',
    dueDay: 12,
    isPaid: false,
    monthKey: '',
    startMonthKey: '2026-10',
    endMonthKey: '',
    paidMonths: ['2026-10', '2026-12', '2027-01'],
    excludedMonths: ['2026-11', '2027-02'],
  };
  const endedDec = endCommitmentFromMonth(multiMonthRecurring, '2026-12');
  assert.equal(endedDec.shouldDeleteAll, false);
  assert.equal(endedDec.endMonthKey, '2026-11');
  assert.deepEqual(endedDec.paidMonths, ['2026-10']);
  assert.deepEqual(endedDec.excludedMonths, ['2026-11']);

  const afterEnd: Commitment = { ...multiMonthRecurring, ...endedDec };
  assert.equal(resolveCommitmentsForMonth([afterEnd], '2026-10').length, 1);
  assert.equal(resolveCommitmentsForMonth([afterEnd], '2026-11').length, 0); // still excluded
  assert.equal(resolveCommitmentsForMonth([afterEnd], '2026-12').length, 0);
  assert.equal(resolveCommitmentsForMonth([afterEnd], '2027-01').length, 0);

  // Ending on startMonthKey leaves zero months so it signals full deletion
  const endedAtStart = endCommitmentFromMonth(forwardRecurring, '2026-12');
  assert.equal(endedAtStart.shouldDeleteAll, true);
});

test('installment plan status, toggling, validation, and summary integration work accurately', () => {
  const plans: InstallmentPlan[] = [
    {
      id: 'i1',
      name: 'Earbuds',
      provider: 'SPayLater',
      category: 'bnpl',
      monthlyAmount: 100,
      totalMonths: 3,
      priorPaidMonths: 0,
      startMonthKey: '2026-11',
      dueDay: 15,
      paidMonthKeys: ['2026-11'],
    },
    {
      id: 'i2',
      name: 'Laptop EPP',
      provider: 'Maybank EzyPay',
      category: 'credit_card',
      monthlyAmount: 250,
      totalMonths: 12,
      priorPaidMonths: 2,
      startMonthKey: '2026-09',
      dueDay: 20,
      paidMonthKeys: ['2026-11', '2026-12'],
    },
  ];

  const st1 = getInstallmentMonthStatus(plans[0], '2026-12');
  assert.equal(st1.isActive, true);
  assert.equal(st1.currentInstallmentNumber, 2);
  assert.equal(st1.isPaidForMonth, false);
  assert.equal(st1.paidCount, 1);
  assert.equal(st1.remainingMonths, 2);
  assert.equal(st1.remainingBalance, 200);
  assert.equal(st1.endMonthKey, '2027-01');

  const stAfterEnd = getInstallmentMonthStatus(plans[0], '2027-02');
  assert.equal(stAfterEnd.isActive, false);

  const nextKeys = toggleInstallmentPaidMonths(plans[0], '2026-12');
  assert.deepEqual(nextKeys, ['2026-11', '2026-12']);

  const instSummary = summarizeInstallmentsForMonth(plans, '2026-12');
  assert.equal(instSummary.activeMonthlyTotal, 350);
  assert.equal(instSummary.activePaidTotal, 250);
  assert.equal(instSummary.totalRemainingBalance, 200 + 8 * 250);

  const budgetWithInst = calculateBudgetSummary(baseProfile, sampleCommitments, [], '2026-12', plans);
  const budgetWithoutInst = calculateBudgetSummary(baseProfile, sampleCommitments, [], '2026-12');
  assert.equal(budgetWithInst.totalCommitments, budgetWithoutInst.totalCommitments + 350);
  assert.equal(budgetWithInst.paidCommitments, budgetWithoutInst.paidCommitments + 250);

  assert.ok(validateInstallmentInput({ name: '', monthlyAmount: 100, totalMonths: 6, priorPaidMonths: 0, startMonthKey: '2026-12', dueDay: 15 }) !== null);
  assert.ok(validateInstallmentInput({ name: 'Phone', monthlyAmount: 0, totalMonths: 6, priorPaidMonths: 0, startMonthKey: '2026-12', dueDay: 15 }) !== null);
  assert.ok(validateInstallmentInput({ name: 'Phone', monthlyAmount: 100, totalMonths: 6, priorPaidMonths: 7, startMonthKey: '2026-12', dueDay: 15 }) !== null);
  assert.equal(validateInstallmentInput({ name: 'Phone', provider: 'Atome', monthlyAmount: 150, totalMonths: 3, priorPaidMonths: 1, startMonthKey: '2026-11', dueDay: 10 }), null);
});

test('personal debt helpers compute balances, reminder statuses, messages, and validation', () => {
  const debts: PersonalDebt[] = [
    {
      id: 'd1',
      personName: 'Ali',
      direction: 'owed_to_me',
      amount: 120,
      paidAmount: 40,
      reason: 'Dinner split',
      dueDate: '2026-12-20',
      isSettled: false,
      settledDate: '',
    },
    {
      id: 'd2',
      personName: 'Aina',
      direction: 'i_owe',
      amount: 100,
      paidAmount: 0,
      reason: 'Concert ticket',
      dueDate: '2026-12-26',
      isSettled: false,
      settledDate: '',
    },
    {
      id: 'd3',
      personName: 'Mom',
      direction: 'i_owe',
      amount: 50,
      paidAmount: 0,
      reason: 'Groceries',
      dueDate: '2026-12-30',
      isSettled: false,
      settledDate: '',
    },
    {
      id: 'd4',
      personName: 'Danish',
      direction: 'owed_to_me',
      amount: 60,
      paidAmount: 60,
      reason: 'Petrol',
      dueDate: '2026-12-10',
      isSettled: true,
      settledDate: '2026-12-11',
    },
  ];

  assert.equal(getDebtRemaining(debts[0]), 80);
  assert.equal(getDebtRemaining(debts[3]), 0);

  assert.equal(getDebtReminderStatus(debts[0], '2026-12-26').state, 'overdue');
  assert.equal(getDebtReminderStatus(debts[0], '2026-12-26').label, 'Overdue by 6 days');
  assert.equal(getDebtReminderStatus(debts[1], '2026-12-26').state, 'due_today');
  assert.equal(getDebtReminderStatus(debts[2], '2026-12-26').state, 'due_soon');
  assert.equal(getDebtReminderStatus(debts[3], '2026-12-26').state, 'settled');

  const summary = summarizePersonalDebts(debts, '2026-12-26');
  assert.equal(summary.totalOwedToMe, 80);
  assert.equal(summary.totalIOwe, 150);
  assert.equal(summary.netBalance, -70);
  assert.equal(summary.openOwedToMeCount, 1);
  assert.equal(summary.openIOweCount, 2);
  assert.equal(summary.settledCount, 1);
  assert.equal(summary.overdueCount, 1);
  assert.equal(summary.dueSoonCount, 2);

  assert.ok(buildDebtReminderMessage(debts[0], 'MYR').includes('RM80'));
  assert.ok(buildDebtReminderMessage(debts[0], 'MYR').includes('Ali'));

  assert.ok(validatePersonalDebtInput({ personName: '', direction: 'i_owe', amount: 10, paidAmount: 0 }) !== null);
  assert.ok(validatePersonalDebtInput({ personName: 'Ali', direction: 'i_owe', amount: 0, paidAmount: 0 }) !== null);
  assert.ok(validatePersonalDebtInput({ personName: 'Ali', direction: 'i_owe', amount: 50, paidAmount: 60 }) !== null);
  assert.ok(validatePersonalDebtInput({ personName: 'Ali', direction: 'owed_to_me', amount: 50, paidAmount: 0, dueDate: '26-12-2026' }) !== null);
  assert.equal(validatePersonalDebtInput({ personName: 'Ali', direction: 'owed_to_me', amount: 50, paidAmount: 10, reason: 'Lunch', dueDate: '2026-12-30' }), null);
});




