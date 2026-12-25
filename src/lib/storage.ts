import type { FinanceState } from '../types/finance';
import { createEmptyState } from '../data/demoData';
import { migrateLegacyGoalIfNeeded } from '../utils/budget';

const STORAGE_KEY = 'clearledger_state_v1';

export function loadLocalState(): FinanceState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return null;
    }
    const base = createEmptyState();
    const profile = { ...base.profile, ...parsed.profile };
    const loadedGoals = Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [];
    const savingsGoals = migrateLegacyGoalIfNeeded(profile, loadedGoals);
    return {
      profile,
      commitments: Array.isArray(parsed.commitments) ? parsed.commitments : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      monthlySnapshots: Array.isArray(parsed.monthlySnapshots) ? parsed.monthlySnapshots : [],
      monthlyIncomes: Array.isArray(parsed.monthlyIncomes) ? parsed.monthlyIncomes : [],
      savingsGoals,
      externalFunds: Array.isArray(parsed.externalFunds) ? parsed.externalFunds : [],
      installments: Array.isArray(parsed.installments) ? parsed.installments : [],
    };
  } catch {
    return null;
  }
}

export function saveLocalState(state: FinanceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function clearLocalState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
