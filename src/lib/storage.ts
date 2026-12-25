import type { FinanceState } from '../types/finance';

const STORAGE_KEY = 'clearledger_state_v1';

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
