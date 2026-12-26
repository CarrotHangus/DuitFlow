import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import type {
  AppView,
  BudgetProfile,
  Commitment,
  CommitmentDeleteMode,
  CurrencyCode,
  Expense,
  ExternalFund,
  FeedbackPage,
  FinanceState,
  InstallmentPlan,
  MonthlyIncome,
  MonthlySnapshot,
  PersonalDebt,
  SavingsGoal,
  StrategyId,
} from './types/finance';
import {
  autoAllocateMonthlySavings,
  buildCategoryAllocations,
  buildMonthlyChartSeries,
  buildProfileForMonth,
  buildSavingsProjection,
  calculateBudgetSummary,
  endCommitmentFromMonth,
  excludeCommitmentMonth,
  formatMonthLabel,
  getCurrentMonthKey,
  getEffectiveCurrentSavings,
  resolveCommitmentsForMonth,
  resolveMonthIncome,
  roundMoney,
  shiftMonthKey,
  syncProfileFromGoals,
  toggleCommitmentPaidMonths,
  toggleInstallmentPaidMonths,
} from './utils/budget';
import {
  createDemoState,
  createEmptyState,
} from './data/demoData';
import {
  clearLocalState,
  saveLocalState,
} from './lib/storage';
import {
  auth,
  deleteCommitmentFromCloud,
  deleteExpenseFromCloud,
  deleteExternalFundFromCloud,
  deleteInstallmentFromCloud,
  deleteMonthlyIncomeFromCloud,
  deletePersonalDebtFromCloud,
  deleteSavingsGoalFromCloud,
  endCommitmentFromMonthInCloud,
  eraseAllUserDataFromCloud,
  excludeCommitmentMonthInCloud,
  fetchUserFinanceData,
  isAdminUser,
  saveProfileToCloud,
  seedFullStateToCloud,
  signInWithGoogle,
  signOutUser,
  toggleCommitmentPaidInCloud,
  toggleInstallmentPaidInCloud,
  upsertCommitmentToCloud,
  upsertExpenseToCloud,
  upsertExternalFundToCloud,
  upsertInstallmentToCloud,
  upsertMonthlyIncomeToCloud,
  upsertMonthlySnapshotToCloud,
  upsertPersonalDebtToCloud,
  upsertSavingsGoalToCloud,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { CommitmentsView } from './components/CommitmentsView';
import { SpendingView } from './components/SpendingView';
import { ThemeProvider } from './lib/theme';
import { PlanView } from './components/PlanView';
import { AccountSettingsView } from './components/AccountSettingsView';
import { BrandMark } from './components/BrandMark';
import { SignInPage } from './components/SignInPage';
import { LegalPage, resolveLegalRoute, type LegalDoc } from './components/LegalPage';
import { FeedbackView } from './components/FeedbackView';
import { AdminFeedbackView } from './components/AdminFeedbackView';
import { DebtsView } from './components/DebtsView';

function DuitFlowApp() {
  const [state, setState] = useState<FinanceState>(() => createEmptyState());
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [currentMonthKey, setCurrentMonthKey] = useState<string>(() => getCurrentMonthKey());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(() =>
    resolveLegalRoute(window.location.pathname, window.location.hash),
  );
  const [feedbackOriginPage, setFeedbackOriginPage] = useState<FeedbackPage>('dashboard');

  const isAdmin = isAdminUser(user);

  function handleNavigate(nextView: AppView) {
    if (nextView === 'feedback' && activeView !== 'feedback' && activeView !== 'admin-feedback') {
      setFeedbackOriginPage(activeView);
    }
    setActiveView(nextView);
  }

  const cloudProfileExistsRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }

  // Only cache state locally while a user is signed in
  useEffect(() => {
    if (user) {
      saveLocalState(state);
    }
  }, [state, user]);

  // Reset scroll to top on screen, legal page, or tab transitions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView, user, legalDoc]);

  // Keep legal route synced with browser back/forward navigation and hash links
  useEffect(() => {
    function syncLegalRoute() {
      setLegalDoc(resolveLegalRoute(window.location.pathname, window.location.hash));
    }
    window.addEventListener('popstate', syncLegalRoute);
    window.addEventListener('hashchange', syncLegalRoute);
    return () => {
      window.removeEventListener('popstate', syncLegalRoute);
      window.removeEventListener('hashchange', syncLegalRoute);
    };
  }, []);

  // Update page title when viewing public legal pages
  useEffect(() => {
    if (legalDoc === 'privacy') {
      document.title = 'Privacy Policy — DuitFlow';
    } else if (legalDoc === 'terms') {
      document.title = 'Terms of Service — DuitFlow';
    } else {
      document.title = 'DuitFlow — Monthly Financial Tracker';
    }
  }, [legalDoc]);

  function navigateLegal(target: LegalDoc | 'home') {
    const nextPath = target === 'privacy' ? '/privacy' : target === 'terms' ? '/terms' : '/';
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState({}, '', nextPath);
    }
    setLegalDoc(target === 'home' ? null : target);
  }

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        cloudProfileExistsRef.current = false;
        clearLocalState();
        setState(createEmptyState());
        setActiveView('dashboard');
        setCurrentMonthKey(getCurrentMonthKey());
        setSyncBusy(false);
        setAuthReady(true);
        return;
      }

      // Always land on the current real-time month tracker page on sign in
      setCurrentMonthKey(getCurrentMonthKey());
      setActiveView('dashboard');
      setSyncBusy(true);
      try {
        const cloudData = await fetchUserFinanceData(nextUser.uid);
        if (cloudData) {
          cloudProfileExistsRef.current = true;
          setState(cloudData);
          showToast('Synced your saved budget from the cloud.');
        } else {
          cloudProfileExistsRef.current = false;
          setState(createEmptyState());
        }
      } catch (err) {
        console.error('Cloud load error:', err);
        showToast('Could not sync right now. Working locally.');
      } finally {
        setSyncBusy(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const monthIncomeInfo = useMemo(
    () => resolveMonthIncome(state.profile, state.monthlyIncomes ?? [], currentMonthKey),
    [state.profile, state.monthlyIncomes, currentMonthKey],
  );

  const effectiveProfile = useMemo<BudgetProfile>(
    () => ({
      ...state.profile,
      monthlyIncome: monthIncomeInfo.monthlyIncome,
      sideIncome: monthIncomeInfo.sideIncome,
    }),
    [state.profile, monthIncomeInfo],
  );

  const monthExpenses = useMemo(
    () => state.expenses.filter((e) => e.monthKey === currentMonthKey),
    [state.expenses, currentMonthKey],
  );

  const monthCommitments = useMemo(
    () => resolveCommitmentsForMonth(state.commitments, currentMonthKey),
    [state.commitments, currentMonthKey],
  );

  const summary = useMemo(
    () =>
      calculateBudgetSummary(
        effectiveProfile,
        monthCommitments,
        monthExpenses,
        currentMonthKey,
        state.installments ?? [],
      ),
    [effectiveProfile, monthCommitments, monthExpenses, currentMonthKey, state.installments],
  );

  const categoryAllocations = useMemo(
    () => buildCategoryAllocations(summary.suggestedSpending, monthExpenses),
    [summary.suggestedSpending, monthExpenses],
  );

  const monthlySeries = useMemo(
    () =>
      buildMonthlyChartSeries(
        state.monthlySnapshots,
        currentMonthKey,
        summary,
        6,
      ),
    [state.monthlySnapshots, currentMonthKey, summary],
  );

  const effectiveSavings = useMemo(
    () => getEffectiveCurrentSavings(state.profile, state.savingsGoals),
    [state.profile, state.savingsGoals],
  );

  const savingsProjection = useMemo(
    () =>
      buildSavingsProjection(
        effectiveSavings,
        summary.suggestedSavings,
        currentMonthKey,
        12,
      ),
    [effectiveSavings, summary.suggestedSavings, currentMonthKey],
  );

  function upsertSnapshotLocally(
    snapshots: MonthlySnapshot[],
    snapshot: MonthlySnapshot,
  ): MonthlySnapshot[] {
    const exists = snapshots.some((s) => s.monthKey === snapshot.monthKey);
    return exists
      ? snapshots.map((s) => (s.monthKey === snapshot.monthKey ? snapshot : s))
      : [...snapshots, snapshot];
  }

  function buildSnapshotForMonth(nextState: FinanceState, monthKey: string): MonthlySnapshot {
    const mExpenses = nextState.expenses.filter((e) => e.monthKey === monthKey);
    const mCommitments = resolveCommitmentsForMonth(nextState.commitments, monthKey);
    const mProfile = buildProfileForMonth(
      nextState.profile,
      nextState.monthlyIncomes ?? [],
      monthKey,
    );
    const mSummary = calculateBudgetSummary(
      mProfile,
      mCommitments,
      mExpenses,
      monthKey,
      nextState.installments ?? [],
    );
    return {
      monthKey,
      income: mSummary.totalIncome,
      commitmentsTotal: mSummary.totalCommitments,
      spendingTotal: mSummary.actualSpent,
      savingsActual: mSummary.projectedSavings,
    };
  }

  async function ensureCloudProfile(profileOverride?: BudgetProfile): Promise<boolean> {
    if (!user) return false;
    if (cloudProfileExistsRef.current) return true;
    const profileToSave: BudgetProfile = {
      ...(profileOverride ?? stateRef.current.profile),
      onboardingCompleted: true,
    };
    await saveProfileToCloud(user.uid, profileToSave);
    cloudProfileExistsRef.current = true;
    return true;
  }

  async function syncSnapshotIfSignedIn(nextState: FinanceState, monthKey: string) {
    if (!user || !cloudProfileExistsRef.current) return;
    const snapshot = buildSnapshotForMonth(nextState, monthKey);
    const isNew = !nextState.monthlySnapshots.some((s) => s.monthKey === monthKey);
    try {
      await upsertMonthlySnapshotToCloud(user.uid, snapshot, isNew);
    } catch (err) {
      console.error('Snapshot sync failed:', err);
    }
  }

  async function handleSaveMonthIncome(
    monthKey: string,
    monthlyIncome: number,
    sideIncome: number,
  ) {
    const existingList = state.monthlyIncomes ?? [];
    const isNew = !existingList.some((m) => m.monthKey === monthKey);
    const entry: MonthlyIncome = { monthKey, monthlyIncome, sideIncome };
    const nextMonthlyIncomes = isNew
      ? [...existingList, entry]
      : existingList.map((m) => (m.monthKey === monthKey ? entry : m));
    const draftState: FinanceState = { ...state, monthlyIncomes: nextMonthlyIncomes };
    const nextSnapshot = buildSnapshotForMonth(draftState, monthKey);
    const nextState: FinanceState = {
      ...draftState,
      monthlySnapshots: upsertSnapshotLocally(state.monthlySnapshots, nextSnapshot),
    };
    setState(nextState);
    showToast(`Saved income for ${formatMonthLabel(monthKey, true)}.`);
    if (user) {
      try {
        await ensureCloudProfile();
        await upsertMonthlyIncomeToCloud(user.uid, entry, isNew);
        await syncSnapshotIfSignedIn(nextState, monthKey);
      } catch (err) {
        console.error('Monthly income sync failed:', err);
      }
    }
  }

  async function handleResetMonthIncome(monthKey: string) {
    const existingList = state.monthlyIncomes ?? [];
    if (!existingList.some((m) => m.monthKey === monthKey)) return;
    const nextMonthlyIncomes = existingList.filter((m) => m.monthKey !== monthKey);
    const draftState: FinanceState = { ...state, monthlyIncomes: nextMonthlyIncomes };
    const nextSnapshot = buildSnapshotForMonth(draftState, monthKey);
    const nextState: FinanceState = {
      ...draftState,
      monthlySnapshots: upsertSnapshotLocally(state.monthlySnapshots, nextSnapshot),
    };
    setState(nextState);
    showToast(`Cleared income for ${formatMonthLabel(monthKey, true)} to 0.`);
    if (user && cloudProfileExistsRef.current) {
      try {
        await deleteMonthlyIncomeFromCloud(user.uid, monthKey);
        await syncSnapshotIfSignedIn(nextState, monthKey);
      } catch (err) {
        console.error('Reset monthly income failed:', err);
      }
    }
  }

  function handleLoadDemo() {
    const demo = createDemoState(currentMonthKey);
    setState(demo);
    setActiveView('dashboard');
    showToast('Loaded sample financial data.');
    if (user && !cloudProfileExistsRef.current) {
      void seedFullStateToCloud(user.uid, demo).then(() => {
        cloudProfileExistsRef.current = true;
      });
    }
  }

  async function handleChangeStrategy(strategyId: StrategyId, customPct?: number) {
    const nextCustom = customPct ?? state.profile.customSpendingPercent;
    const nextProfile: BudgetProfile = {
      ...state.profile,
      strategyId,
      customSpendingPercent: nextCustom,
      onboardingCompleted: true,
    };
    setState((prev) => ({ ...prev, profile: nextProfile }));
    if (user) {
      try {
        await saveProfileToCloud(user.uid, nextProfile);
        cloudProfileExistsRef.current = true;
      } catch (err) {
        console.error('Strategy sync failed:', err);
      }
    }
  }

  async function handleSaveGoal(goal: SavingsGoal, isNew: boolean) {
    const nextGoals = isNew
      ? [...state.savingsGoals, goal]
      : state.savingsGoals.map((g) => (g.id === goal.id ? goal : g));
    const nextProfile: BudgetProfile = {
      ...syncProfileFromGoals(state.profile, nextGoals),
      onboardingCompleted: true,
    };
    setState((prev) => ({ ...prev, profile: nextProfile, savingsGoals: nextGoals }));
    showToast(isNew ? `Added "${goal.name}".` : `Updated "${goal.name}".`);
    if (user) {
      try {
        await ensureCloudProfile(nextProfile);
        await upsertSavingsGoalToCloud(user.uid, goal, isNew);
        await saveProfileToCloud(user.uid, nextProfile);
        cloudProfileExistsRef.current = true;
      } catch (err) {
        console.error('Goal sync failed:', err);
      }
    }
  }

  async function handleDeleteGoal(goalId: string) {
    const target = state.savingsGoals.find((g) => g.id === goalId);
    const nextGoals = state.savingsGoals.filter((g) => g.id !== goalId);
    const nextProfile =
      nextGoals.length > 0
        ? syncProfileFromGoals(state.profile, nextGoals)
        : { ...state.profile, currentSavings: 0 };
    setState((prev) => ({ ...prev, profile: nextProfile, savingsGoals: nextGoals }));
    if (target) showToast(`Removed "${target.name}".`);
    if (user && cloudProfileExistsRef.current) {
      try {
        await deleteSavingsGoalFromCloud(user.uid, goalId);
        await saveProfileToCloud(user.uid, nextProfile, true);
      } catch (err) {
        console.error('Goal delete failed:', err);
      }
    }
  }

  async function handleContributeGoal(goalId: string, deltaAmount: number) {
    const target = state.savingsGoals.find((g) => g.id === goalId);
    if (!target) return;
    const nextAmount = roundMoney(Math.max(0, target.currentAmount + deltaAmount));
    const updatedGoal: SavingsGoal = { ...target, currentAmount: nextAmount };
    const nextGoals = state.savingsGoals.map((g) => (g.id === goalId ? updatedGoal : g));
    const nextProfile = syncProfileFromGoals(state.profile, nextGoals);
    setState((prev) => ({ ...prev, profile: nextProfile, savingsGoals: nextGoals }));
    showToast(
      deltaAmount >= 0
        ? `Added funds to "${target.name}".`
        : `Withdrew funds from "${target.name}".`,
    );
    if (user && cloudProfileExistsRef.current) {
      try {
        await upsertSavingsGoalToCloud(user.uid, updatedGoal, false);
        await saveProfileToCloud(user.uid, nextProfile, true);
      } catch (err) {
        console.error('Goal contribution sync failed:', err);
      }
    }
  }

  async function handleAutoSplitGoals() {
    const nextGoals = autoAllocateMonthlySavings(state.savingsGoals, summary.suggestedSavings);
    setState((prev) => ({ ...prev, savingsGoals: nextGoals }));
    showToast('Split monthly savings evenly across active goals.');
    if (user && cloudProfileExistsRef.current) {
      try {
        for (const g of nextGoals) {
          await upsertSavingsGoalToCloud(user.uid, g, false);
        }
      } catch (err) {
        console.error('Auto-split sync failed:', err);
      }
    }
  }

  async function handleSaveExternalFund(fund: ExternalFund, isNew: boolean) {
    const currentFunds = state.externalFunds ?? [];
    const nextFunds = isNew
      ? [...currentFunds, fund]
      : currentFunds.map((f) => (f.id === fund.id ? fund : f));
    setState((prev) => ({ ...prev, externalFunds: nextFunds }));
    showToast(isNew ? `Added "${fund.name}".` : `Updated "${fund.name}".`);
    if (user) {
      try {
        await ensureCloudProfile();
        await upsertExternalFundToCloud(user.uid, fund, isNew);
      } catch (err) {
        console.error('External fund sync failed:', err);
      }
    }
  }

  async function handleDeleteExternalFund(fundId: string) {
    const currentFunds = state.externalFunds ?? [];
    const target = currentFunds.find((f) => f.id === fundId);
    const nextFunds = currentFunds.filter((f) => f.id !== fundId);
    setState((prev) => ({ ...prev, externalFunds: nextFunds }));
    if (target) showToast(`Removed "${target.name}".`);
    if (user && cloudProfileExistsRef.current) {
      try {
        await deleteExternalFundFromCloud(user.uid, fundId);
      } catch (err) {
        console.error('External fund delete failed:', err);
      }
    }
  }

  async function handleAdjustExternalFundBalance(fundId: string, deltaAmount: number) {
    const currentFunds = state.externalFunds ?? [];
    const target = currentFunds.find((f) => f.id === fundId);
    if (!target) return;
    const nextBalance = roundMoney(Math.max(0, target.balance + deltaAmount));
    const updatedFund: ExternalFund = { ...target, balance: nextBalance };
    const nextFunds = currentFunds.map((f) => (f.id === fundId ? updatedFund : f));
    setState((prev) => ({ ...prev, externalFunds: nextFunds }));
    showToast(
      deltaAmount >= 0
        ? `Updated "${target.name}" (+deposit).`
        : `Updated "${target.name}" (withdrawal).`,
    );
    if (user && cloudProfileExistsRef.current) {
      try {
        await upsertExternalFundToCloud(user.uid, updatedFund, false);
      } catch (err) {
        console.error('External fund balance sync failed:', err);
      }
    }
  }

  async function handleSaveCommitment(commitment: Commitment, isNew: boolean) {
    const nextCommitments = isNew
      ? [...state.commitments, commitment]
      : state.commitments.map((c) => (c.id === commitment.id ? commitment : c));
    const nextState: FinanceState = { ...state, commitments: nextCommitments };
    setState(nextState);

    if (user) {
      try {
        await ensureCloudProfile();
        await upsertCommitmentToCloud(user.uid, commitment, isNew);
        await syncSnapshotIfSignedIn(nextState, currentMonthKey);
      } catch (err) {
        console.error('Commitment save failed:', err);
      }
    }
  }

  async function handleToggleCommitmentPaid(id: string) {
    const target = state.commitments.find((c) => c.id === id);
    if (!target) return;
    const { isPaid: nextPaid, paidMonths: nextPaidMonths } = toggleCommitmentPaidMonths(
      target,
      currentMonthKey,
    );
    setState((prev) => ({
      ...prev,
      commitments: prev.commitments.map((c) =>
        c.id === id
          ? {
              ...c,
              isPaid: nextPaid,
              monthKey: c.monthKey ?? '',
              paidMonths: nextPaidMonths,
            }
          : c,
      ),
    }));
    if (user && cloudProfileExistsRef.current) {
      try {
        await toggleCommitmentPaidInCloud(
          user.uid,
          id,
          nextPaid,
          nextPaidMonths,
          target.monthKey ?? '',
        );
      } catch (err) {
        console.error('Toggle paid failed:', err);
      }
    }
  }

  async function handleSaveInstallment(plan: InstallmentPlan, isNew: boolean) {
    const existing = state.installments ?? [];
    const nextInstallments = isNew
      ? [...existing, plan]
      : existing.map((p) => (p.id === plan.id ? plan : p));
    const nextState: FinanceState = { ...state, installments: nextInstallments };
    setState(nextState);
    showToast(isNew ? `Added "${plan.name}".` : `Updated "${plan.name}".`);
    if (user) {
      try {
        await ensureCloudProfile();
        await upsertInstallmentToCloud(user.uid, plan);
        await syncSnapshotIfSignedIn(nextState, currentMonthKey);
      } catch (err) {
        console.error('Installment save failed:', err);
      }
    }
  }

  async function handleToggleInstallmentPaid(id: string) {
    const existing = state.installments ?? [];
    const target = existing.find((p) => p.id === id);
    if (!target) return;
    const nextPaidKeys = toggleInstallmentPaidMonths(target, currentMonthKey);
    const nextInstallments = existing.map((p) =>
      p.id === id ? { ...p, paidMonthKeys: nextPaidKeys } : p,
    );
    setState((prev) => ({ ...prev, installments: nextInstallments }));
    if (user && cloudProfileExistsRef.current) {
      try {
        await toggleInstallmentPaidInCloud(user.uid, id, nextPaidKeys);
      } catch (err) {
        console.error('Installment toggle failed:', err);
      }
    }
  }

  async function handleDeleteInstallment(id: string) {
    const existing = state.installments ?? [];
    const target = existing.find((p) => p.id === id);
    const nextState: FinanceState = {
      ...state,
      installments: existing.filter((p) => p.id !== id),
    };
    setState(nextState);
    if (target) showToast(`Removed "${target.name}".`);
    if (user && cloudProfileExistsRef.current) {
      try {
        await deleteInstallmentFromCloud(user.uid, id);
        await syncSnapshotIfSignedIn(nextState, currentMonthKey);
      } catch (err) {
        console.error('Installment delete failed:', err);
      }
    }
  }

  async function handleDeleteCommitment(id: string, mode: CommitmentDeleteMode = 'month') {
    const target = state.commitments.find((c) => c.id === id);
    if (!target) return;

    if (!target.monthKey && mode === 'onwards') {
      const result = endCommitmentFromMonth(target, currentMonthKey);
      if (result.shouldDeleteAll) {
        const nextState: FinanceState = {
          ...state,
          commitments: state.commitments.filter((c) => c.id !== id),
        };
        setState(nextState);
        showToast(`Deleted "${target.name}".`);
        if (user && cloudProfileExistsRef.current) {
          try {
            await deleteCommitmentFromCloud(user.uid, id);
            await syncSnapshotIfSignedIn(nextState, currentMonthKey);
          } catch (err) {
            console.error('Delete commitment failed:', err);
          }
        }
        return;
      }

      const nextCommitments = state.commitments.map((c) =>
        c.id === id
          ? {
              ...c,
              isPaid: result.isPaid,
              endMonthKey: result.endMonthKey,
              paidMonths: result.paidMonths,
              excludedMonths: result.excludedMonths,
            }
          : c,
      );
      const nextState: FinanceState = { ...state, commitments: nextCommitments };
      setState(nextState);
      showToast(`Removed "${target.name}" from ${formatMonthLabel(currentMonthKey)} onwards.`);
      if (user && cloudProfileExistsRef.current) {
        try {
          await endCommitmentFromMonthInCloud(
            user.uid,
            id,
            result.isPaid,
            result.endMonthKey,
            result.paidMonths,
            result.excludedMonths,
          );
          await syncSnapshotIfSignedIn(nextState, currentMonthKey);
        } catch (err) {
          console.error('End commitment from month failed:', err);
        }
      }
      return;
    }

    if (!target.monthKey && mode === 'month') {
      const {
        isPaid: nextPaid,
        paidMonths: nextPaidMonths,
        excludedMonths: nextExcludedMonths,
      } = excludeCommitmentMonth(target, currentMonthKey);
      const nextCommitments = state.commitments.map((c) =>
        c.id === id
          ? {
              ...c,
              isPaid: nextPaid,
              paidMonths: nextPaidMonths,
              excludedMonths: nextExcludedMonths,
            }
          : c,
      );
      const nextState: FinanceState = { ...state, commitments: nextCommitments };
      setState(nextState);
      showToast(`Removed "${target.name}" for ${formatMonthLabel(currentMonthKey)}.`);
      if (user && cloudProfileExistsRef.current) {
        try {
          await excludeCommitmentMonthInCloud(
            user.uid,
            id,
            nextPaid,
            nextPaidMonths,
            nextExcludedMonths,
          );
          await syncSnapshotIfSignedIn(nextState, currentMonthKey);
        } catch (err) {
          console.error('Exclude commitment month failed:', err);
        }
      }
      return;
    }

    const nextState: FinanceState = {
      ...state,
      commitments: state.commitments.filter((c) => c.id !== id),
    };
    setState(nextState);
    showToast(
      target.monthKey
        ? `Removed "${target.name}".`
        : `Deleted "${target.name}" from all months.`,
    );
    if (user && cloudProfileExistsRef.current) {
      try {
        await deleteCommitmentFromCloud(user.uid, id);
        await syncSnapshotIfSignedIn(nextState, currentMonthKey);
      } catch (err) {
        console.error('Delete commitment failed:', err);
      }
    }
  }

  async function handleSaveExpense(expense: Expense, isNew: boolean) {
    const nextExpenses = isNew
      ? [expense, ...state.expenses]
      : state.expenses.map((e) => (e.id === expense.id ? expense : e));
    const nextState: FinanceState = { ...state, expenses: nextExpenses };
    setState(nextState);

    if (user) {
      try {
        await ensureCloudProfile();
        await upsertExpenseToCloud(user.uid, expense, isNew);
        await syncSnapshotIfSignedIn(nextState, expense.monthKey);
      } catch (err) {
        console.error('Expense save failed:', err);
      }
    }
  }

  async function handleDeleteExpense(id: string) {
    const target = state.expenses.find((e) => e.id === id);
    const nextState: FinanceState = {
      ...state,
      expenses: state.expenses.filter((e) => e.id !== id),
    };
    setState(nextState);
    if (user && cloudProfileExistsRef.current && target) {
      try {
        await deleteExpenseFromCloud(user.uid, id);
        await syncSnapshotIfSignedIn(nextState, target.monthKey);
      } catch (err) {
        console.error('Expense delete failed:', err);
      }
    }
  }

  async function handleSavePersonalDebt(debt: PersonalDebt, isNew: boolean) {
    const existingList = state.personalDebts ?? [];
    const nextDebts = isNew
      ? [debt, ...existingList]
      : existingList.map((d) => (d.id === debt.id ? debt : d));
    setState((prev) => ({ ...prev, personalDebts: nextDebts }));
    showToast(
      isNew
        ? `Added reminder for ${debt.personName}.`
        : debt.isSettled
        ? `Marked ${debt.personName} as settled.`
        : `Updated reminder for ${debt.personName}.`,
    );
    if (user) {
      try {
        await ensureCloudProfile();
        await upsertPersonalDebtToCloud(user.uid, debt);
      } catch (err) {
        console.error('Personal debt save failed:', err);
      }
    }
  }

  async function handleDeletePersonalDebt(debtId: string) {
    const target = (state.personalDebts ?? []).find((d) => d.id === debtId);
    setState((prev) => ({
      ...prev,
      personalDebts: (prev.personalDebts ?? []).filter((d) => d.id !== debtId),
    }));
    if (target) showToast(`Removed reminder for ${target.personName}.`);
    if (user && cloudProfileExistsRef.current) {
      try {
        await deletePersonalDebtFromCloud(user.uid, debtId);
      } catch (err) {
        console.error('Personal debt delete failed:', err);
      }
    }
  }

  async function handleResetAll() {
    setSyncBusy(true);
    try {
      if (user) {
        await eraseAllUserDataFromCloud(user.uid);
        cloudProfileExistsRef.current = false;
      }
      clearLocalState();
      setState(createEmptyState());
      setActiveView('dashboard');
      setCurrentMonthKey(getCurrentMonthKey());
      showToast(user ? 'Erased all local and cloud data.' : 'Cleared local financial figures.');
    } catch (err) {
      console.error('Full reset failed:', err);
      showToast('Could not erase cloud data right now. Please try again.');
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Sign in cancelled or failed:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in was cancelled. Click Continue with Google to try again.');
      } else {
        setAuthError('Could not sign in right now. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOutUser();
      clearLocalState();
      setState(createEmptyState());
      setActiveView('dashboard');
      setCurrentMonthKey(getCurrentMonthKey());
      showToast('Signed out.');
    } catch (err) {
      console.error('Sign out failed:', err);
      showToast('Could not sign out right now.');
    }
  }

  async function handleSyncNow() {
    if (!user) return;
    setSyncBusy(true);
    try {
      const cloudData = await fetchUserFinanceData(user.uid);
      if (cloudData) {
        cloudProfileExistsRef.current = true;
        setState(cloudData);
        showToast('Synced latest data from the cloud.');
      } else {
        const cur = stateRef.current;
        const hasLocalData =
          cur.commitments.length > 0 ||
          cur.expenses.length > 0 ||
          cur.savingsGoals.length > 0 ||
          (cur.externalFunds?.length ?? 0) > 0 ||
          (cur.installments?.length ?? 0) > 0 ||
          (cur.personalDebts?.length ?? 0) > 0 ||
          (cur.monthlyIncomes?.length ?? 0) > 0;
        if (hasLocalData) {
          await seedFullStateToCloud(user.uid, cur);
          cloudProfileExistsRef.current = true;
          showToast('Backed up your budget to the cloud.');
        } else {
          showToast('Already up to date.');
        }
      }
    } catch (err) {
      console.error('Manual sync failed:', err);
      showToast('Could not sync right now. Try again shortly.');
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleUpdatePreferences(patch: {
    currency?: CurrencyCode;
  }) {
    const nextProfile: BudgetProfile = {
      ...state.profile,
      ...patch,
      onboardingCompleted: true,
    };
    const nextState: FinanceState = { ...state, profile: nextProfile };
    setState(nextState);
    if (patch.currency) {
      showToast(`Display currency updated to ${patch.currency}.`);
    }
    if (user) {
      try {
        await saveProfileToCloud(user.uid, nextProfile);
        cloudProfileExistsRef.current = true;
      } catch (err) {
        console.error('Preference sync failed:', err);
      }
    }
  }

  function handleExportData() {
    try {
      const payload = JSON.stringify(
        {
          app: 'DuitFlow',
          exportedAt: new Date().toISOString(),
          ...state,
        },
        null,
        2,
      );
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `duitflow-backup-${currentMonthKey}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Downloaded JSON backup.');
    } catch (err) {
      console.error('Export failed:', err);
      showToast('Could not export backup.');
    }
  }

  // Public legal pages must always be accessible without requiring sign-in
  if (legalDoc) {
    return (
      <LegalPage
        doc={legalDoc}
        isSignedIn={Boolean(user)}
        onNavigate={navigateLegal}
      />
    );
  }

  if (!authReady) {
    return (
      <div
        role="status"
        aria-label="Checking your account"
        className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] flex flex-col items-center justify-center gap-4"
      >
        <BrandMark className="h-12 w-12" />
        <Loader2 className="h-5 w-5 animate-spin text-[var(--md-primary)]" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SignInPage
          busy={signingIn}
          error={authError}
          onSignIn={() => void handleSignIn()}
          onOpenLegal={(doc) => navigateLegal(doc)}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[var(--md-on-surface)] px-5 py-2.5 text-xs font-semibold text-[var(--md-bg)] shadow-lg whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <AppShell
        activeView={activeView}
        currentMonthKey={currentMonthKey}
        user={user}
        isAdmin={isAdmin}
        syncBusy={syncBusy}
        onNavigate={handleNavigate}
        onShiftMonth={(delta) => setCurrentMonthKey((m) => shiftMonthKey(m, delta))}
        onSignOut={handleSignOut}
      >
          {activeView === 'dashboard' && (
            <DashboardView
              profile={effectiveProfile}
              isCustomMonthIncome={monthIncomeInfo.isCustom}
              currentMonthKey={currentMonthKey}
              summary={summary}
              commitments={monthCommitments}
              monthExpenses={monthExpenses}
              monthlySeries={monthlySeries}
              categoryAllocations={categoryAllocations}
              savingsProjection={savingsProjection}
              savingsGoals={state.savingsGoals}
              onChangeStrategy={(s) => void handleChangeStrategy(s)}
              onToggleCommitmentPaid={(id) => void handleToggleCommitmentPaid(id)}
              onSaveMonthIncome={(mk, main, side) => void handleSaveMonthIncome(mk, main, side)}
              onResetMonthIncome={(mk) => void handleResetMonthIncome(mk)}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'commitments' && (
            <CommitmentsView
              currency={state.profile.currency}
              currentMonthKey={currentMonthKey}
              summary={summary}
              commitments={monthCommitments}
              installments={state.installments ?? []}
              onSaveCommitment={(c, isNew) => void handleSaveCommitment(c, isNew)}
              onTogglePaid={(id) => void handleToggleCommitmentPaid(id)}
              onDeleteCommitment={(id, mode) => void handleDeleteCommitment(id, mode)}
              onSaveInstallment={(p, isNew) => void handleSaveInstallment(p, isNew)}
              onToggleInstallmentPaid={(id) => void handleToggleInstallmentPaid(id)}
              onDeleteInstallment={(id) => void handleDeleteInstallment(id)}
            />
          )}

          {activeView === 'spending' && (
            <SpendingView
              currency={state.profile.currency}
              currentMonthKey={currentMonthKey}
              summary={summary}
              categoryAllocations={categoryAllocations}
              monthExpenses={monthExpenses}
              onSaveExpense={(e, isNew) => void handleSaveExpense(e, isNew)}
              onDeleteExpense={(id) => void handleDeleteExpense(id)}
            />
          )}

          {activeView === 'plan' && (
            <PlanView
              profile={effectiveProfile}
              currentMonthKey={currentMonthKey}
              summary={summary}
              savingsGoals={state.savingsGoals}
              externalFunds={state.externalFunds ?? []}
              onUpdateStrategy={(s, pct) => void handleChangeStrategy(s, pct)}
              onSaveGoal={(g, isNew) => void handleSaveGoal(g, isNew)}
              onDeleteGoal={(id) => void handleDeleteGoal(id)}
              onContributeGoal={(id, delta) => void handleContributeGoal(id, delta)}
              onAutoSplitGoals={() => void handleAutoSplitGoals()}
              onSaveFund={(f, isNew) => void handleSaveExternalFund(f, isNew)}
              onDeleteFund={(id) => void handleDeleteExternalFund(id)}
              onAdjustFundBalance={(id, delta) => void handleAdjustExternalFundBalance(id, delta)}
              onResetAll={() => void handleResetAll()}
            />
          )}

          {activeView === 'debts' && (
            <DebtsView
              currency={state.profile.currency}
              debts={state.personalDebts ?? []}
              onSaveDebt={(d, isNew) => void handleSavePersonalDebt(d, isNew)}
              onDeleteDebt={(id) => void handleDeletePersonalDebt(id)}
              onNotify={showToast}
            />
          )}

          {activeView === 'settings' && (
            <AccountSettingsView
              user={user}
              profile={state.profile}
              syncBusy={syncBusy}
              commitmentsCount={state.commitments.length}
              expensesCount={state.expenses.length}
              goalsCount={state.savingsGoals.length}
              onBack={() => setActiveView('dashboard')}
              onSignIn={() => void handleSignIn()}
              onSignOut={() => void handleSignOut()}
              onSyncNow={() => void handleSyncNow()}
              onUpdatePreferences={(patch) => void handleUpdatePreferences(patch)}
              onExportData={handleExportData}
              onLoadDemo={handleLoadDemo}
              onResetAll={() => void handleResetAll()}
              onOpenLegal={(doc) => navigateLegal(doc)}
            />
          )}

          {activeView === 'feedback' && (
            <FeedbackView
              user={user}
              isAdmin={isAdmin}
              defaultPage={feedbackOriginPage}
              onBack={() => handleNavigate('dashboard')}
              onOpenAdminInbox={() => handleNavigate('admin-feedback')}
              onNotify={showToast}
            />
          )}

          {activeView === 'admin-feedback' && (
            <AdminFeedbackView
              isAdmin={isAdmin}
              onBack={() => handleNavigate('dashboard')}
              onOpenSubmitForm={() => handleNavigate('feedback')}
              onNotify={showToast}
            />
          )}
      </AppShell>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[var(--md-on-surface)] px-5 py-2.5 text-xs font-semibold text-[var(--md-bg)] shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <DuitFlowApp />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
