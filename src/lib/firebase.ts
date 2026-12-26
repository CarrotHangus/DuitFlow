import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ADMIN_EMAIL,
  VALIDATION_LIMITS,
  type BudgetProfile,
  type Commitment,
  type Expense,
  type ExternalFund,
  type FeedbackItem,
  type FeedbackPage,
  type FeedbackStatus,
  type FeedbackType,
  type FinanceState,
  type InstallmentPlan,
  type MonthlyIncome,
  type MonthlySnapshot,
  type PersonalDebt,
  type PersonalDebtDirection,
  type SavingsGoal,
} from '../types/finance';
import { migrateLegacyGoalIfNeeded, sanitizeString } from '../utils/budget';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export async function fetchUserFinanceData(uid: string): Promise<FinanceState | null> {
  const userPath = `users/${uid}`;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (!profileSnap.exists()) {
      return null;
    }
    const raw = profileSnap.data();
    const profile: BudgetProfile = {
      currency: raw.currency,
      monthlyIncome: Number(raw.monthlyIncome) || 0,
      sideIncome: Number(raw.sideIncome) || 0,
      strategyId: raw.strategyId,
      customSpendingPercent: Number(raw.customSpendingPercent) ?? 50,
      currentSavings: Number(raw.currentSavings) || 0,
      savingsGoalName: String(raw.savingsGoalName || ''),
      savingsGoalTarget: Number(raw.savingsGoalTarget) || 0,
      onboardingCompleted: Boolean(raw.onboardingCompleted),
    };

    const commitmentsPath = `users/${uid}/commitments`;
    const commitmentsSnap = await getDocs(
      query(
        collection(db, commitmentsPath),
        where('ownerId', '==', uid),
        limit(100),
      ),
    );
    const commitments: Commitment[] = commitmentsSnap.docs.map((d) => {
      const c = d.data();
      return {
        id: d.id,
        name: String(c.name || ''),
        amount: Number(c.amount) || 0,
        category: c.category,
        dueDay: Number(c.dueDay) || 1,
        isPaid: Boolean(c.isPaid),
        monthKey: typeof c.monthKey === 'string' ? c.monthKey : '',
        startMonthKey: typeof c.startMonthKey === 'string' ? c.startMonthKey : '',
        endMonthKey: typeof c.endMonthKey === 'string' ? c.endMonthKey : '',
        paidMonths: Array.isArray(c.paidMonths)
          ? c.paidMonths.filter((mk): mk is string => typeof mk === 'string')
          : [],
        excludedMonths: Array.isArray(c.excludedMonths)
          ? c.excludedMonths.filter((mk): mk is string => typeof mk === 'string')
          : [],
      };
    });

    const expensesPath = `users/${uid}/expenses`;
    const expensesSnap = await getDocs(
      query(
        collection(db, expensesPath),
        where('ownerId', '==', uid),
        limit(300),
      ),
    );
    const expenses: Expense[] = expensesSnap.docs.map((d) => {
      const e = d.data();
      return {
        id: d.id,
        description: String(e.description || ''),
        amount: Number(e.amount) || 0,
        category: e.category,
        date: String(e.date || ''),
        monthKey: String(e.monthKey || ''),
      };
    });

    const snapshotsPath = `users/${uid}/monthlySnapshots`;
    const snapshotsSnap = await getDocs(
      query(
        collection(db, snapshotsPath),
        where('ownerId', '==', uid),
        limit(24),
      ),
    );
    const monthlySnapshots: MonthlySnapshot[] = snapshotsSnap.docs.map((d) => {
      const s = d.data();
      return {
        monthKey: String(s.monthKey || d.id),
        income: Number(s.income) || 0,
        commitmentsTotal: Number(s.commitmentsTotal) || 0,
        spendingTotal: Number(s.spendingTotal) || 0,
        savingsActual: Number(s.savingsActual) || 0,
      };
    });

    const goalsPath = `users/${uid}/savingsGoals`;
    const goalsSnap = await getDocs(
      query(
        collection(db, goalsPath),
        where('ownerId', '==', uid),
        limit(50),
      ),
    );
    const loadedGoals: SavingsGoal[] = goalsSnap.docs.map((d) => {
      const g = d.data();
      return {
        id: d.id,
        name: String(g.name || ''),
        targetAmount: Number(g.targetAmount) || 0,
        currentAmount: Number(g.currentAmount) || 0,
        monthlyAllocation: Number(g.monthlyAllocation) || 0,
        category: g.category,
        targetDate: String(g.targetDate || ''),
        priority: Number(g.priority) || 1,
      };
    });
    const savingsGoals = migrateLegacyGoalIfNeeded(profile, loadedGoals);

    const fundsPath = `users/${uid}/externalFunds`;
    const fundsSnap = await getDocs(
      query(
        collection(db, fundsPath),
        where('ownerId', '==', uid),
        limit(50),
      ),
    );
    const externalFunds: ExternalFund[] = fundsSnap.docs.map((d) => {
      const f = d.data();
      return {
        id: d.id,
        name: String(f.name || ''),
        institution: String(f.institution || ''),
        category: f.category,
        balance: Number(f.balance) || 0,
        annualReturnRate: Number(f.annualReturnRate) || 0,
        note: String(f.note || ''),
      };
    });

    const monthlyIncomesPath = `users/${uid}/monthlyIncomes`;
    const monthlyIncomesSnap = await getDocs(
      query(
        collection(db, monthlyIncomesPath),
        where('ownerId', '==', uid),
        limit(60),
      ),
    );
    const monthlyIncomes: MonthlyIncome[] = monthlyIncomesSnap.docs.map((d) => {
      const m = d.data();
      return {
        monthKey: String(m.monthKey || d.id),
        monthlyIncome: Number(m.monthlyIncome) || 0,
        sideIncome: Number(m.sideIncome) || 0,
      };
    });

    const installmentsPath = `users/${uid}/installments`;
    const installmentsSnap = await getDocs(
      query(
        collection(db, installmentsPath),
        where('ownerId', '==', uid),
        limit(100),
      ),
    );
    const installments: InstallmentPlan[] = installmentsSnap.docs.map((d) => {
      const p = d.data();
      return {
        id: d.id,
        name: String(p.name || ''),
        provider: String(p.provider || ''),
        category: p.category,
        monthlyAmount: Number(p.monthlyAmount) || 0,
        totalMonths: Number(p.totalMonths) || 1,
        priorPaidMonths: Number(p.priorPaidMonths) || 0,
        startMonthKey: String(p.startMonthKey || ''),
        dueDay: Number(p.dueDay) || 1,
        paidMonthKeys: Array.isArray(p.paidMonthKeys)
          ? p.paidMonthKeys.filter((mk): mk is string => typeof mk === 'string')
          : [],
      };
    });

    const personalDebtsPath = `users/${uid}/personalDebts`;
    const personalDebtsSnap = await getDocs(
      query(
        collection(db, personalDebtsPath),
        where('ownerId', '==', uid),
        limit(150),
      ),
    );
    const personalDebts: PersonalDebt[] = personalDebtsSnap.docs.map((d) => {
      const p = d.data();
      const direction: PersonalDebtDirection = p.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe';
      return {
        id: d.id,
        personName: String(p.personName || ''),
        direction,
        amount: Number(p.amount) || 0,
        paidAmount: Number(p.paidAmount) || 0,
        reason: String(p.reason || ''),
        dueDate: String(p.dueDate || ''),
        isSettled: Boolean(p.isSettled),
        settledDate: String(p.settledDate || ''),
      };
    });

    return {
      profile,
      commitments,
      expenses,
      monthlySnapshots,
      monthlyIncomes,
      savingsGoals,
      externalFunds,
      installments,
      personalDebts,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function saveProfileToCloud(
  uid: string,
  profile: BudgetProfile,
  _existsAlready?: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const safePayload = {
    ownerId: uid,
    currency: profile.currency,
    monthlyIncome: clampNum(profile.monthlyIncome, 0, VALIDATION_LIMITS.maxIncome),
    sideIncome: clampNum(profile.sideIncome, 0, VALIDATION_LIMITS.maxIncome),
    strategyId: profile.strategyId,
    customSpendingPercent: clampNum(Math.round(profile.customSpendingPercent), 0, 100),
    currentSavings: clampNum(profile.currentSavings, 0, VALIDATION_LIMITS.maxSavings),
    savingsGoalName: sanitizeString(profile.savingsGoalName, VALIDATION_LIMITS.maxNameLength),
    savingsGoalTarget: clampNum(profile.savingsGoalTarget, 0, VALIDATION_LIMITS.maxSavings),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
    updatedAt: serverTimestamp(),
  };

  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, {
        currency: safePayload.currency,
        monthlyIncome: safePayload.monthlyIncome,
        sideIncome: safePayload.sideIncome,
        strategyId: safePayload.strategyId,
        customSpendingPercent: safePayload.customSpendingPercent,
        currentSavings: safePayload.currentSavings,
        savingsGoalName: safePayload.savingsGoalName,
        savingsGoalTarget: safePayload.savingsGoalTarget,
        onboardingCompleted: safePayload.onboardingCompleted,
        updatedAt: safePayload.updatedAt,
      });
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ...safePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function upsertCommitmentToCloud(
  uid: string,
  commitment: Commitment,
  _isNew?: boolean,
): Promise<void> {
  const path = `users/${uid}/commitments/${commitment.id}`;
  const docRef = doc(db, 'users', uid, 'commitments', commitment.id);
  const safePaidMonths = Array.isArray(commitment.paidMonths)
    ? Array.from(new Set(commitment.paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
        .sort()
        .slice(-VALIDATION_LIMITS.maxPaidMonthsList)
    : [];
  const safeExcludedMonths = Array.isArray(commitment.excludedMonths)
    ? Array.from(new Set(commitment.excludedMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
        .sort()
        .slice(-VALIDATION_LIMITS.maxPaidMonthsList)
    : [];
  const safeMonthKey =
    typeof commitment.monthKey === 'string' &&
    (commitment.monthKey === '' || VALIDATION_LIMITS.monthKeyPattern.test(commitment.monthKey))
      ? commitment.monthKey
      : '';
  const safeStartMonthKey =
    typeof commitment.startMonthKey === 'string' &&
    (commitment.startMonthKey === '' || VALIDATION_LIMITS.monthKeyPattern.test(commitment.startMonthKey))
      ? commitment.startMonthKey
      : '';
  const safeEndMonthKey =
    typeof commitment.endMonthKey === 'string' &&
    (commitment.endMonthKey === '' || VALIDATION_LIMITS.monthKeyPattern.test(commitment.endMonthKey))
      ? commitment.endMonthKey
      : '';
  const mutablePayload = {
    name: sanitizeString(commitment.name, VALIDATION_LIMITS.maxNameLength),
    amount: clampNum(commitment.amount, 0.01, VALIDATION_LIMITS.maxAmount),
    category: commitment.category,
    dueDay: clampNum(Math.round(commitment.dueDay), 1, 31),
    isPaid: Boolean(commitment.isPaid),
    monthKey: safeMonthKey,
    startMonthKey: safeStartMonthKey,
    endMonthKey: safeEndMonthKey,
    paidMonths: safePaidMonths,
    excludedMonths: safeExcludedMonths,
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function toggleCommitmentPaidInCloud(
  uid: string,
  commitmentId: string,
  isPaid: boolean,
  paidMonths: string[],
  monthKey = '',
): Promise<void> {
  const path = `users/${uid}/commitments/${commitmentId}`;
  const safePaidMonths = Array.from(
    new Set(paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))),
  )
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  const safeMonthKey = VALIDATION_LIMITS.monthKeyPattern.test(monthKey) ? monthKey : '';
  try {
    await updateDoc(doc(db, 'users', uid, 'commitments', commitmentId), {
      isPaid: Boolean(isPaid),
      paidMonths: safePaidMonths,
      monthKey: safeMonthKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function excludeCommitmentMonthInCloud(
  uid: string,
  commitmentId: string,
  isPaid: boolean,
  paidMonths: string[],
  excludedMonths: string[],
): Promise<void> {
  const path = `users/${uid}/commitments/${commitmentId}`;
  const safePaidMonths = Array.from(
    new Set(paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))),
  )
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  const safeExcludedMonths = Array.from(
    new Set(excludedMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))),
  )
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  try {
    await updateDoc(doc(db, 'users', uid, 'commitments', commitmentId), {
      isPaid: Boolean(isPaid),
      paidMonths: safePaidMonths,
      excludedMonths: safeExcludedMonths,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function endCommitmentFromMonthInCloud(
  uid: string,
  commitmentId: string,
  isPaid: boolean,
  endMonthKey: string,
  paidMonths: string[],
  excludedMonths: string[],
): Promise<void> {
  const path = `users/${uid}/commitments/${commitmentId}`;
  const safePaidMonths = Array.from(
    new Set(paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))),
  )
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  const safeExcludedMonths = Array.from(
    new Set(excludedMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))),
  )
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  const safeEndMonthKey = VALIDATION_LIMITS.monthKeyPattern.test(endMonthKey) ? endMonthKey : '';
  try {
    await updateDoc(doc(db, 'users', uid, 'commitments', commitmentId), {
      isPaid: Boolean(isPaid),
      endMonthKey: safeEndMonthKey,
      paidMonths: safePaidMonths,
      excludedMonths: safeExcludedMonths,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCommitmentFromCloud(uid: string, commitmentId: string): Promise<void> {
  const path = `users/${uid}/commitments/${commitmentId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'commitments', commitmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertExpenseToCloud(
  uid: string,
  expense: Expense,
  _isNew?: boolean,
): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  const docRef = doc(db, 'users', uid, 'expenses', expense.id);
  const mutablePayload = {
    description: sanitizeString(expense.description, VALIDATION_LIMITS.maxDescriptionLength),
    amount: clampNum(expense.amount, 0.01, VALIDATION_LIMITS.maxAmount),
    category: expense.category,
    date: expense.date,
    monthKey: expense.monthKey,
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function deleteExpenseFromCloud(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertMonthlySnapshotToCloud(
  uid: string,
  snapshot: MonthlySnapshot,
  _isNew?: boolean,
): Promise<void> {
  const path = `users/${uid}/monthlySnapshots/${snapshot.monthKey}`;
  const docRef = doc(db, 'users', uid, 'monthlySnapshots', snapshot.monthKey);
  const mutablePayload = {
    income: clampNum(snapshot.income, 0, VALIDATION_LIMITS.maxIncome),
    commitmentsTotal: clampNum(snapshot.commitmentsTotal, 0, VALIDATION_LIMITS.maxIncome),
    spendingTotal: clampNum(snapshot.spendingTotal, 0, VALIDATION_LIMITS.maxIncome),
    savingsActual: clampNum(snapshot.savingsActual, -VALIDATION_LIMITS.maxIncome, VALIDATION_LIMITS.maxIncome),
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        monthKey: snapshot.monthKey,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function upsertSavingsGoalToCloud(
  uid: string,
  goal: SavingsGoal,
  _isNew?: boolean,
): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goal.id}`;
  const docRef = doc(db, 'users', uid, 'savingsGoals', goal.id);
  const mutablePayload = {
    name: sanitizeString(goal.name, VALIDATION_LIMITS.maxNameLength),
    targetAmount: clampNum(goal.targetAmount, 0.01, VALIDATION_LIMITS.maxSavings),
    currentAmount: clampNum(goal.currentAmount, 0, VALIDATION_LIMITS.maxSavings),
    monthlyAllocation: clampNum(goal.monthlyAllocation, 0, VALIDATION_LIMITS.maxIncome),
    category: goal.category,
    targetDate: goal.targetDate || '',
    priority: clampNum(Math.round(goal.priority), 1, 999),
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function deleteSavingsGoalFromCloud(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savingsGoals', goalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertExternalFundToCloud(
  uid: string,
  fund: ExternalFund,
  _isNew?: boolean,
): Promise<void> {
  const path = `users/${uid}/externalFunds/${fund.id}`;
  const docRef = doc(db, 'users', uid, 'externalFunds', fund.id);
  const payload = {
    name: sanitizeString(fund.name, VALIDATION_LIMITS.maxNameLength),
    institution: sanitizeString(fund.institution, VALIDATION_LIMITS.maxNameLength),
    category: fund.category,
    balance: clampNum(fund.balance, 0, VALIDATION_LIMITS.maxSavings),
    annualReturnRate: clampNum(fund.annualReturnRate, 0, VALIDATION_LIMITS.maxAnnualReturnRate),
    note: sanitizeString(fund.note, VALIDATION_LIMITS.maxDescriptionLength),
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, payload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function deleteExternalFundFromCloud(uid: string, fundId: string): Promise<void> {
  const path = `users/${uid}/externalFunds/${fundId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'externalFunds', fundId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertMonthlyIncomeToCloud(
  uid: string,
  entry: MonthlyIncome,
  _isNew?: boolean,
): Promise<void> {
  const path = `users/${uid}/monthlyIncomes/${entry.monthKey}`;
  const docRef = doc(db, 'users', uid, 'monthlyIncomes', entry.monthKey);
  const mutablePayload = {
    monthlyIncome: clampNum(entry.monthlyIncome, 0, VALIDATION_LIMITS.maxIncome),
    sideIncome: clampNum(entry.sideIncome, 0, VALIDATION_LIMITS.maxIncome),
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        monthKey: entry.monthKey,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function deleteMonthlyIncomeFromCloud(uid: string, monthKey: string): Promise<void> {
  const path = `users/${uid}/monthlyIncomes/${monthKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'monthlyIncomes', monthKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedFullStateToCloud(uid: string, state: FinanceState): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid), {
      ownerId: uid,
      currency: state.profile.currency,
      monthlyIncome: clampNum(state.profile.monthlyIncome, 0, VALIDATION_LIMITS.maxIncome),
      sideIncome: clampNum(state.profile.sideIncome, 0, VALIDATION_LIMITS.maxIncome),
      strategyId: state.profile.strategyId,
      customSpendingPercent: clampNum(Math.round(state.profile.customSpendingPercent), 0, 100),
      currentSavings: clampNum(state.profile.currentSavings, 0, VALIDATION_LIMITS.maxSavings),
      savingsGoalName: sanitizeString(state.profile.savingsGoalName, VALIDATION_LIMITS.maxNameLength),
      savingsGoalTarget: clampNum(state.profile.savingsGoalTarget, 0, VALIDATION_LIMITS.maxSavings),
      onboardingCompleted: Boolean(state.profile.onboardingCompleted),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const c of state.commitments.slice(0, 40)) {
      const safePaidMonths = Array.isArray(c.paidMonths)
        ? Array.from(new Set(c.paidMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
            .sort()
            .slice(-VALIDATION_LIMITS.maxPaidMonthsList)
        : [];
      const safeExcludedMonths = Array.isArray(c.excludedMonths)
        ? Array.from(new Set(c.excludedMonths.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
            .sort()
            .slice(-VALIDATION_LIMITS.maxPaidMonthsList)
        : [];
      const safeMonthKey =
        typeof c.monthKey === 'string' && VALIDATION_LIMITS.monthKeyPattern.test(c.monthKey)
          ? c.monthKey
          : '';
      const safeStartMonthKey =
        typeof c.startMonthKey === 'string' && VALIDATION_LIMITS.monthKeyPattern.test(c.startMonthKey)
          ? c.startMonthKey
          : '';
      const safeEndMonthKey =
        typeof c.endMonthKey === 'string' && VALIDATION_LIMITS.monthKeyPattern.test(c.endMonthKey)
          ? c.endMonthKey
          : '';
      batch.set(doc(db, 'users', uid, 'commitments', c.id), {
        ownerId: uid,
        name: sanitizeString(c.name, VALIDATION_LIMITS.maxNameLength),
        amount: clampNum(c.amount, 0.01, VALIDATION_LIMITS.maxAmount),
        category: c.category,
        dueDay: clampNum(Math.round(c.dueDay), 1, 31),
        isPaid: Boolean(c.isPaid),
        monthKey: safeMonthKey,
        startMonthKey: safeStartMonthKey,
        endMonthKey: safeEndMonthKey,
        paidMonths: safePaidMonths,
        excludedMonths: safeExcludedMonths,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const e of state.expenses.slice(0, 60)) {
      batch.set(doc(db, 'users', uid, 'expenses', e.id), {
        ownerId: uid,
        description: sanitizeString(e.description, VALIDATION_LIMITS.maxDescriptionLength),
        amount: clampNum(e.amount, 0.01, VALIDATION_LIMITS.maxAmount),
        category: e.category,
        date: e.date,
        monthKey: e.monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const s of state.monthlySnapshots.slice(0, 12)) {
      batch.set(doc(db, 'users', uid, 'monthlySnapshots', s.monthKey), {
        ownerId: uid,
        monthKey: s.monthKey,
        income: clampNum(s.income, 0, VALIDATION_LIMITS.maxIncome),
        commitmentsTotal: clampNum(s.commitmentsTotal, 0, VALIDATION_LIMITS.maxIncome),
        spendingTotal: clampNum(s.spendingTotal, 0, VALIDATION_LIMITS.maxIncome),
        savingsActual: clampNum(s.savingsActual, -VALIDATION_LIMITS.maxIncome, VALIDATION_LIMITS.maxIncome),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const g of state.savingsGoals.slice(0, 30)) {
      batch.set(doc(db, 'users', uid, 'savingsGoals', g.id), {
        ownerId: uid,
        name: sanitizeString(g.name, VALIDATION_LIMITS.maxNameLength),
        targetAmount: clampNum(g.targetAmount, 0.01, VALIDATION_LIMITS.maxSavings),
        currentAmount: clampNum(g.currentAmount, 0, VALIDATION_LIMITS.maxSavings),
        monthlyAllocation: clampNum(g.monthlyAllocation, 0, VALIDATION_LIMITS.maxIncome),
        category: g.category,
        targetDate: g.targetDate || '',
        priority: clampNum(Math.round(g.priority), 1, 999),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const f of (state.externalFunds ?? []).slice(0, 30)) {
      batch.set(doc(db, 'users', uid, 'externalFunds', f.id), {
        ownerId: uid,
        name: sanitizeString(f.name, VALIDATION_LIMITS.maxNameLength),
        institution: sanitizeString(f.institution, VALIDATION_LIMITS.maxNameLength),
        category: f.category,
        balance: clampNum(f.balance, 0, VALIDATION_LIMITS.maxSavings),
        annualReturnRate: clampNum(f.annualReturnRate, 0, VALIDATION_LIMITS.maxAnnualReturnRate),
        note: sanitizeString(f.note, VALIDATION_LIMITS.maxDescriptionLength),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const m of (state.monthlyIncomes ?? []).slice(0, 24)) {
      batch.set(doc(db, 'users', uid, 'monthlyIncomes', m.monthKey), {
        ownerId: uid,
        monthKey: m.monthKey,
        monthlyIncome: clampNum(m.monthlyIncome, 0, VALIDATION_LIMITS.maxIncome),
        sideIncome: clampNum(m.sideIncome, 0, VALIDATION_LIMITS.maxIncome),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const p of (state.installments ?? []).slice(0, 30)) {
      const safeTotal = clampNum(Math.round(p.totalMonths), 1, VALIDATION_LIMITS.maxInstallmentMonths);
      const safePaidKeys = Array.isArray(p.paidMonthKeys)
        ? Array.from(new Set(p.paidMonthKeys.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
            .sort()
            .slice(-VALIDATION_LIMITS.maxPaidMonthsList)
        : [];
      batch.set(doc(db, 'users', uid, 'installments', p.id), {
        ownerId: uid,
        name: sanitizeString(p.name, VALIDATION_LIMITS.maxNameLength),
        provider: sanitizeString(p.provider, VALIDATION_LIMITS.maxNameLength),
        category: p.category,
        monthlyAmount: clampNum(p.monthlyAmount, 0.01, VALIDATION_LIMITS.maxAmount),
        totalMonths: safeTotal,
        priorPaidMonths: clampNum(Math.round(p.priorPaidMonths), 0, safeTotal),
        startMonthKey: p.startMonthKey,
        dueDay: clampNum(Math.round(p.dueDay), 1, 31),
        paidMonthKeys: safePaidKeys,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const d of (state.personalDebts ?? []).slice(0, 40)) {
      const safeAmount = clampNum(d.amount, 0.01, VALIDATION_LIMITS.maxAmount);
      const safePaid = clampNum(d.paidAmount, 0, safeAmount);
      batch.set(doc(db, 'users', uid, 'personalDebts', d.id), {
        ownerId: uid,
        personName: sanitizeString(d.personName, VALIDATION_LIMITS.maxNameLength),
        direction: d.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe',
        amount: safeAmount,
        paidAmount: safePaid,
        reason: sanitizeString(d.reason, VALIDATION_LIMITS.maxDescriptionLength),
        dueDate: d.dueDate && VALIDATION_LIMITS.dateKeyPattern.test(d.dueDate) ? d.dueDate : '',
        isSettled: Boolean(d.isSettled),
        settledDate:
          d.settledDate && VALIDATION_LIMITS.dateKeyPattern.test(d.settledDate) ? d.settledDate : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertInstallmentToCloud(
  uid: string,
  plan: InstallmentPlan,
): Promise<void> {
  const path = `users/${uid}/installments/${plan.id}`;
  const docRef = doc(db, 'users', uid, 'installments', plan.id);
  const safeTotal = clampNum(Math.round(plan.totalMonths), 1, VALIDATION_LIMITS.maxInstallmentMonths);
  const safePaidKeys = Array.isArray(plan.paidMonthKeys)
    ? Array.from(new Set(plan.paidMonthKeys.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))))
        .sort()
        .slice(-VALIDATION_LIMITS.maxPaidMonthsList)
    : [];
  const mutablePayload = {
    name: sanitizeString(plan.name, VALIDATION_LIMITS.maxNameLength),
    provider: sanitizeString(plan.provider, VALIDATION_LIMITS.maxNameLength),
    category: plan.category,
    monthlyAmount: clampNum(plan.monthlyAmount, 0.01, VALIDATION_LIMITS.maxAmount),
    totalMonths: safeTotal,
    priorPaidMonths: clampNum(Math.round(plan.priorPaidMonths), 0, safeTotal),
    startMonthKey: plan.startMonthKey,
    dueDay: clampNum(Math.round(plan.dueDay), 1, 31),
    paidMonthKeys: safePaidKeys,
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function toggleInstallmentPaidInCloud(
  uid: string,
  installmentId: string,
  paidMonthKeys: string[],
): Promise<void> {
  const path = `users/${uid}/installments/${installmentId}`;
  const safePaidKeys = Array.from(
    new Set(paidMonthKeys.filter((mk) => VALIDATION_LIMITS.monthKeyPattern.test(mk))),
  )
    .sort()
    .slice(-VALIDATION_LIMITS.maxPaidMonthsList);
  try {
    await updateDoc(doc(db, 'users', uid, 'installments', installmentId), {
      paidMonthKeys: safePaidKeys,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInstallmentFromCloud(
  uid: string,
  installmentId: string,
): Promise<void> {
  const path = `users/${uid}/installments/${installmentId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'installments', installmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertPersonalDebtToCloud(
  uid: string,
  debt: PersonalDebt,
): Promise<void> {
  const path = `users/${uid}/personalDebts/${debt.id}`;
  const docRef = doc(db, 'users', uid, 'personalDebts', debt.id);
  const safeAmount = clampNum(debt.amount, 0.01, VALIDATION_LIMITS.maxAmount);
  const safePaid = clampNum(debt.paidAmount, 0, safeAmount);
  const mutablePayload = {
    personName: sanitizeString(debt.personName, VALIDATION_LIMITS.maxNameLength),
    direction: debt.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe',
    amount: safeAmount,
    paidAmount: safePaid,
    reason: sanitizeString(debt.reason, VALIDATION_LIMITS.maxDescriptionLength),
    dueDate: debt.dueDate && VALIDATION_LIMITS.dateKeyPattern.test(debt.dueDate) ? debt.dueDate : '',
    isSettled: Boolean(debt.isSettled),
    settledDate:
      debt.settledDate && VALIDATION_LIMITS.dateKeyPattern.test(debt.settledDate)
        ? debt.settledDate
        : '',
    updatedAt: serverTimestamp(),
  };
  let op: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(docRef, mutablePayload);
    } else {
      op = OperationType.CREATE;
      await setDoc(docRef, {
        ownerId: uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function deletePersonalDebtFromCloud(
  uid: string,
  debtId: string,
): Promise<void> {
  const path = `users/${uid}/personalDebts/${debtId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'personalDebts', debtId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const USER_SUBCOLLECTIONS = [
  'commitments',
  'installments',
  'expenses',
  'monthlySnapshots',
  'monthlyIncomes',
  'savingsGoals',
  'externalFunds',
  'personalDebts',
] as const;

export async function eraseAllUserDataFromCloud(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    for (const sub of USER_SUBCOLLECTIONS) {
      const colPath = `users/${uid}/${sub}`;
      while (true) {
        const snap = await getDocs(
          query(collection(db, colPath), where('ownerId', '==', uid), limit(300)),
        );
        if (snap.empty) break;
        const batch = writeBatch(db);
        for (const d of snap.docs) {
          batch.delete(d.ref);
        }
        await batch.commit();
        if (snap.docs.length < 300) break;
      }
    }
    const profileRef = doc(db, 'users', uid);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      await deleteDoc(profileRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export function isAdminUser(user: Pick<User, 'email' | 'emailVerified'> | null | undefined): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

function sanitizeMultiline(input: string, maxLen: number): string {
  return String(input ?? '').replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function toEpochMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const fn = (value as { toMillis?: unknown }).toMillis;
    if (typeof fn === 'function') {
      const ms = (fn as () => number).call(value);
      return Number.isFinite(ms) ? ms : 0;
    }
  }
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return 0;
}

function mapFeedbackDoc(id: string, raw: Record<string, unknown>): FeedbackItem {
  const rawType = raw.type;
  const type: FeedbackType =
    rawType === 'bug' || rawType === 'feature' || rawType === 'feedback' ? rawType : 'feedback';

  const rawPage = raw.page;
  const page: FeedbackPage =
    rawPage === 'dashboard' ||
    rawPage === 'commitments' ||
    rawPage === 'spending' ||
    rawPage === 'plan' ||
    rawPage === 'debts' ||
    rawPage === 'settings' ||
    rawPage === 'general'
      ? rawPage
      : 'general';

  const rawStatus = raw.status;
  const status: FeedbackStatus =
    rawStatus === 'open' ||
    rawStatus === 'in_review' ||
    rawStatus === 'resolved' ||
    rawStatus === 'closed'
      ? rawStatus
      : 'open';

  return {
    id,
    ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : '',
    userEmail: typeof raw.userEmail === 'string' ? raw.userEmail : '',
    userName: typeof raw.userName === 'string' ? raw.userName : '',
    type,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    page,
    status,
    adminNote: typeof raw.adminNote === 'string' ? raw.adminNote : '',
    createdAtMs: toEpochMs(raw.createdAt),
    updatedAtMs: toEpochMs(raw.updatedAt),
  };
}

export async function submitFeedbackToCloud(
  user: User,
  payload: {
    id: string;
    type: FeedbackType;
    title: string;
    description: string;
    page: FeedbackPage;
  },
): Promise<void> {
  const path = `feedback/${payload.id}`;
  const docRef = doc(db, 'feedback', payload.id);
  const safeTitle = sanitizeString(payload.title, VALIDATION_LIMITS.maxFeedbackTitleLength);
  const safeDesc = sanitizeMultiline(
    payload.description,
    VALIDATION_LIMITS.maxFeedbackDescriptionLength,
  );
  const safeEmail = sanitizeString(user.email || '', VALIDATION_LIMITS.maxFeedbackEmailLength);
  const safeName = sanitizeString(user.displayName || '', VALIDATION_LIMITS.maxNameLength);

  try {
    await setDoc(docRef, {
      ownerId: user.uid,
      userEmail: safeEmail,
      userName: safeName,
      type: payload.type,
      title: safeTitle,
      description: safeDesc,
      page: payload.page,
      status: 'open',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyFeedbackFromCloud(uid: string): Promise<FeedbackItem[]> {
  const path = 'feedback';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('ownerId', '==', uid), limit(100)),
    );
    return snap.docs
      .map((d) => mapFeedbackDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllFeedbackFromCloud(): Promise<FeedbackItem[]> {
  const path = 'feedback';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d) => mapFeedbackDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFeedbackByAdminInCloud(
  feedbackId: string,
  status: FeedbackStatus,
  adminNote: string,
): Promise<void> {
  const path = `feedback/${feedbackId}`;
  const safeNote = sanitizeMultiline(adminNote, VALIDATION_LIMITS.maxFeedbackAdminNoteLength);
  try {
    await updateDoc(doc(db, 'feedback', feedbackId), {
      status,
      adminNote: safeNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackFromCloud(feedbackId: string): Promise<void> {
  const path = `feedback/${feedbackId}`;
  try {
    await deleteDoc(doc(db, 'feedback', feedbackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
