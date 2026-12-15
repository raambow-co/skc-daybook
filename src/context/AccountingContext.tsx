import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, stripUndefined } from '@/lib/firebase';
import { getTodayISO, formatDateToIndian } from '@/utils/formatters';
import {
  MOCK_TRANSACTIONS,
  BASE_OPENING_CASH,
  DEFAULT_BANK_ACCOUNTS,
  DEFAULT_EXPENSE_CATEGORIES,
  BankAccount,
  Transaction,
} from '@/data/mockAccountingData';
import { Customer, MOCK_CUSTOMERS } from '@/data/mockCustomers';
import { ChitGroup, ChitTicket, MOCK_CHIT_GROUPS_DETAILED } from '@/data/mockChitGroups';
import {
  Employee,
  EmployeeRole,
  BranchName,
  CompanySettings,
  FinancialSettings,
  ActivityLogEntry,
  DeletionAlert,
  MOCK_EMPLOYEES,
  MOCK_ACTIVITY_LOGS,
  DEFAULT_COMPANY_SETTINGS,
  DEFAULT_FINANCIAL_SETTINGS,
} from '@/data/mockEmployees';

export type BranchFilter = 'ALL' | 'Eluru' | 'Chintalapudi';

interface NewReceiptInput {
  customerName: string;
  particulars: string;
  chitGroup: string;
  ticketNumber?: string;
  category?: string;
  paymentMode: 'Cash' | 'UPI / GPay' | 'NEFT / RTGS' | 'Cheque';
  bankAccountId?: string;
  bankAccountName?: string;
  amount: number;
  recordedBy?: string;
  branch?: BranchName;
  collectionSource?: 'Office' | 'Field';
  proofPhoto?: string;
  refNumber?: string;
  chequeStatus?: 'CLEARED' | 'PENDING' | 'BOUNCED';
  remarks?: string;
  date?: string;
  time?: string;
  receiptNumber?: string;
}

export interface NewPaymentInput {
  paidTo: string;
  category: string;
  miscItem?: string;
  particulars: string;
  chitGroup?: string;
  ticketNumber?: string;
  paymentMode: 'Cash' | 'UPI / GPay' | 'NEFT / RTGS' | 'Cheque';
  bankAccountId?: string;
  bankAccountName?: string;
  amount: number;
  recordedBy?: string;
  branch?: BranchName;
  proofPhoto?: string;
  refNumber?: string;
  chequeStatus?: 'CLEARED' | 'PENDING' | 'BOUNCED';
  remarks?: string;
  date?: string;
  time?: string;
  receiptNumber?: string;
}

export interface ContraTransferInput {
  type: 'CONTRA_DEPOSIT' | 'CONTRA_WITHDRAWAL' | 'CONTRA_TRANSFER';
  amount: number;
  bankAccountId: string;
  bankAccountName: string;
  targetBankAccountId?: string;
  targetBankAccountName?: string;
  particulars: string;
  refNumber?: string;
  remarks?: string;
  date?: string;
  time?: string;
  recordedBy?: string;
  branch?: BranchName;
  proofPhoto?: string;
}

interface AccountingContextType {
  transactions: Transaction[];
  categories: string[];
  bankAccounts: BankAccount[];
  customers: Customer[];
  chitGroups: ChitGroup[];
  employees: Employee[];
  companySettings: CompanySettings;
  financialSettings: FinancialSettings;
  activityLogs: ActivityLogEntry[];
  deletionAlerts: DeletionAlert[];
  unreadDeletionAlertsCount: number;
  cloudSyncStatus: 'synced' | 'syncing' | 'error';
  lastSyncError: string | null;
  markAlertRead: (alertId: string) => void;
  markAllAlertsRead: () => void;
  deleteTransaction: (txnId: string, reason?: string) => { ok: boolean; message: string };
  updateTransaction: (
    txnId: string,
    updates: Partial<Transaction>
  ) => { ok: boolean; message: string };
  activeRole: EmployeeRole;
  activeEmployee: Employee;
  selectedBranch: BranchFilter;
  setSelectedBranch: (branch: BranchFilter) => void;
  effectiveBranch: BranchFilter;
  defaultEntryBranch: BranchName;
  isAuthenticated: boolean;
  showSaveLoginPrompt: boolean;
  openingCashBalance: number;
  setOpeningCashBalance: (amount: number) => void;
  dailyOpeningCashMap: Record<string, Record<string, number>>;
  needsDailyOpeningCash: boolean;
  isOpeningCashPromptOpen: boolean;
  openDailyOpeningCashPrompt: () => void;
  closeDailyOpeningCashPrompt: () => void;
  setDailyOpeningCash: (branch: BranchName, amount: number, dateIso?: string) => void;
  setActiveRole: (role: EmployeeRole) => void;
  setActiveEmployee: (emp: Employee) => void;
  login: (role: EmployeeRole, employee?: Employee, remember?: boolean) => void;
  saveLoginDetails: () => void;
  dismissSaveLoginPrompt: () => void;
  logout: () => void;
  addReceipt: (input: NewReceiptInput) => Transaction;
  addPayment: (input: NewPaymentInput) => Transaction;
  addContraTransfer: (input: ContraTransferInput) => Transaction;
  addBankAccount: (acc: Omit<BankAccount, 'id'>) => void;
  updateChequeStatus: (txnId: string, status: 'CLEARED' | 'PENDING' | 'BOUNCED') => void;
  addCategory: (categoryName: string) => void;
  addCustomer: (data: Omit<Customer, 'id'>) => Customer;
  updateCustomer: (id: string, data: Partial<Customer>) => void;
  toggleCustomerStatus: (id: string) => void;
  getNextCustomerId: () => string;
  addChitGroup: (group: Omit<ChitGroup, 'id' | 'tickets'> & { initialTickets?: ChitTicket[] }) => ChitGroup;
  updateChitGroup: (groupCode: string, data: Partial<ChitGroup>) => void;
  assignTicket: (groupCode: string, ticketNumber: string, customerId: string, remarks?: string) => boolean;
  vacateTicket: (groupCode: string, ticketNumber: string) => boolean;
  toggleTicketPrized: (groupCode: string, ticketNumber: string) => void;
  addEmployee: (emp: Omit<Employee, 'id'>) => Employee;
  updateEmployee: (id: string, data: Partial<Employee>) => void;
  toggleEmployeeStatus: (id: string) => void;
  updateCompanySettings: (data: Partial<CompanySettings>) => void;
  updateFinancialSettings: (data: Partial<FinancialSettings>) => void;
  logActivity: (entry: Omit<ActivityLogEntry, 'id' | 'timestamp' | 'date' | 'time'>) => void;
  resetTransactions: () => void;
  getNextReceiptNumber: () => string;
  getNextVoucherNumber: () => string;
  // Financial metrics for today (2026-11-25)
  todayMetrics: {
    totalCollections: number;
    cashCollections: number;
    bankCollections: number;
    totalReceiptsCount: number;
    totalPayments: number;
    cashPayments: number;
    bankPayments: number;
    totalPaymentsCount: number;
    openingCash: number;
    currentCashInHand: number;
    openingBankBalance: number;
    currentBankBalance: number;
    totalBankReceipts: number;
    totalBankPayments: number;
  };
}

const STORAGE_KEY = 'skc_accounting_transactions_v4';
const CATEGORIES_KEY = 'skc_expense_categories_v4';
const OPENING_CASH_KEY = 'skc_opening_cash_v3';
const BANK_ACCOUNTS_KEY = 'skc_bank_accounts_v4';
const CUSTOMERS_KEY = 'skc_customers_v3';
const CHIT_GROUPS_KEY = 'skc_chit_groups_v3';
const EMPLOYEES_KEY = 'skc_employees_v5';
const COMPANY_SETTINGS_KEY = 'skc_company_settings_v3';
const FINANCIAL_SETTINGS_KEY = 'skc_financial_settings_v3';
const ACTIVITY_LOGS_KEY = 'skc_activity_logs_v3';
const DELETION_ALERTS_KEY = 'skc_deletion_alerts_v1';
const DAILY_OPENING_CASH_KEY = 'skc_daily_opening_cash_v1';
const DEMO_ROLE_KEY = 'skc_demo_role_v3';
const AUTH_SESSION_KEY = 'skc_is_authenticated_v1';
const AUTH_EMP_ID_KEY = 'skc_auth_employee_id_v1';
const SAVED_AUTH_KEY = 'skc_saved_auth_v1';
const TODAY_STR = getTodayISO();

const AccountingContext = createContext<AccountingContextType | undefined>(undefined);

export const AccountingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return MOCK_TRANSACTIONS;
  });

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>(() => {
    try {
      const stored = localStorage.getItem(BANK_ACCOUNTS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_BANK_ACCOUNTS;
  });

  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const storedCats = localStorage.getItem(CATEGORIES_KEY);
      if (storedCats) {
        const parsed = JSON.parse(storedCats);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_EXPENSE_CATEGORIES;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    try {
      const storedCusts = localStorage.getItem(CUSTOMERS_KEY);
      if (storedCusts) {
        const parsed = JSON.parse(storedCusts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return MOCK_CUSTOMERS;
  });

  const [chitGroups, setChitGroups] = useState<ChitGroup[]>(() => {
    try {
      const stored = localStorage.getItem(CHIT_GROUPS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return MOCK_CHIT_GROUPS_DETAILED;
  });

  const [employees, setEmployees] = useState<Employee[]>(() => {
    try {
      const stored = localStorage.getItem(EMPLOYEES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return MOCK_EMPLOYEES;
  });

  const [companySettings, setCompanySettings] = useState<CompanySettings>(() => {
    try {
      const stored = localStorage.getItem(COMPANY_SETTINGS_KEY);
      if (stored) {
        return { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(stored) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_COMPANY_SETTINGS;
  });

  const [financialSettings, setFinancialSettings] = useState<FinancialSettings>(() => {
    try {
      const stored = localStorage.getItem(FINANCIAL_SETTINGS_KEY);
      if (stored) {
        return { ...DEFAULT_FINANCIAL_SETTINGS, ...JSON.parse(stored) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_FINANCIAL_SETTINGS;
  });

  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(() => {
    try {
      const stored = localStorage.getItem(ACTIVITY_LOGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return MOCK_ACTIVITY_LOGS;
  });

  const [deletionAlerts, setDeletionAlerts] = useState<DeletionAlert[]>(() => {
    try {
      const stored = localStorage.getItem(DELETION_ALERTS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SAVED_AUTH_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.employeeId) return true;
      }
      return sessionStorage.getItem(AUTH_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [showSaveLoginPrompt, setShowSaveLoginPrompt] = useState<boolean>(false);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(SAVED_AUTH_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.employeeId) return parsed.employeeId;
      }
      return sessionStorage.getItem(AUTH_EMP_ID_KEY);
    } catch {
      return null;
    }
  });

  const [activeRole, setActiveRoleState] = useState<EmployeeRole>(() => {
    try {
      const saved = localStorage.getItem(SAVED_AUTH_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.role === 'Admin' || parsed?.role === 'Accountant' || parsed?.role === 'Employee') {
          return parsed.role;
        }
      }
      const stored = localStorage.getItem(DEMO_ROLE_KEY);
      if (stored === 'Admin' || stored === 'Accountant' || stored === 'Employee') {
        return stored;
      }
    } catch {
      // ignore
    }
    return 'Admin';
  });

  const setActiveRole = (role: EmployeeRole) => {
    setActiveRoleState(role);
    setSelectedEmployeeId(null);
    try {
      localStorage.setItem(DEMO_ROLE_KEY, role);
      sessionStorage.removeItem(AUTH_EMP_ID_KEY);
    } catch {
      // ignore
    }
  };

  const activeEmployee = useMemo(() => {
    if (selectedEmployeeId) {
      const exact = employees.find((e) => e.id === selectedEmployeeId && e.status === 'Active');
      if (exact) return exact;
    }
    const matched = employees.find((e) => e.role === activeRole && e.status === 'Active');
    return matched || employees[0] || MOCK_EMPLOYEES[0];
  }, [employees, activeRole, selectedEmployeeId]);

  const setActiveEmployee = (emp: Employee) => {
    setActiveRoleState(emp.role);
    setSelectedEmployeeId(emp.id);
    try {
      localStorage.setItem(DEMO_ROLE_KEY, emp.role);
      sessionStorage.setItem(AUTH_EMP_ID_KEY, emp.id);
    } catch {
      // ignore
    }
  };

  // Admin branch filter ('ALL' | 'Eluru' | 'Chintalapudi'). Employees are strictly locked to their assigned branch.
  const [selectedBranch, setSelectedBranch] = useState<BranchFilter>('ALL');

  const effectiveBranch: BranchFilter = useMemo(() => {
    if (activeRole === 'Admin') {
      return selectedBranch;
    }
    return activeEmployee.branch === 'Chintalapudi' ? 'Chintalapudi' : 'Eluru';
  }, [activeRole, selectedBranch, activeEmployee.branch]);

  const defaultEntryBranch: BranchName = useMemo(() => {
    if (activeRole === 'Admin') {
      return selectedBranch === 'Chintalapudi' ? 'Chintalapudi' : 'Eluru';
    }
    return activeEmployee.branch === 'Chintalapudi' ? 'Chintalapudi' : 'Eluru';
  }, [activeRole, selectedBranch, activeEmployee.branch]);

  const login = (role: EmployeeRole, employee?: Employee, remember: boolean = false) => {
    setActiveRoleState(role);
    setIsAuthenticated(true);
    const targetEmp =
      employee ||
      employees.find((e) => e.role === role && e.status === 'Active') ||
      employees[0] ||
      MOCK_EMPLOYEES[0];
    setSelectedEmployeeId(targetEmp?.id || null);

    try {
      localStorage.setItem(DEMO_ROLE_KEY, role);
      sessionStorage.setItem(AUTH_SESSION_KEY, 'true');
      if (targetEmp?.id) {
        sessionStorage.setItem(AUTH_EMP_ID_KEY, targetEmp.id);
      }

      if (remember && targetEmp?.id) {
        localStorage.setItem(
          SAVED_AUTH_KEY,
          JSON.stringify({ role, employeeId: targetEmp.id })
        );
        setShowSaveLoginPrompt(false);
      } else {
        // Check if already saved for this exact user
        const existing = localStorage.getItem(SAVED_AUTH_KEY);
        const parsed = existing ? JSON.parse(existing) : null;
        if (parsed?.employeeId === targetEmp?.id) {
          setShowSaveLoginPrompt(false);
        } else {
          setShowSaveLoginPrompt(true);
        }
      }
    } catch {
      // ignore
    }
  };

  const saveLoginDetails = () => {
    try {
      localStorage.setItem(
        SAVED_AUTH_KEY,
        JSON.stringify({
          role: activeRole,
          employeeId: activeEmployee.id,
        })
      );
    } catch {
      // ignore
    }
    setShowSaveLoginPrompt(false);
  };

  const dismissSaveLoginPrompt = () => {
    setShowSaveLoginPrompt(false);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setShowSaveLoginPrompt(false);
    setSelectedEmployeeId(null);
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      sessionStorage.removeItem(AUTH_EMP_ID_KEY);
      localStorage.removeItem(SAVED_AUTH_KEY);
    } catch {
      // ignore
    }
  };

  const [openingCashBalance, setOpeningCashBalanceState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(OPENING_CASH_KEY);
      if (saved) {
        const num = parseFloat(saved);
        if (!isNaN(num)) return num;
      }
    } catch {
      // ignore
    }
    return BASE_OPENING_CASH;
  });

  const [dailyOpeningCashMap, setDailyOpeningCashMap] = useState<Record<string, Record<string, number>>>(() => {
    try {
      const saved = localStorage.getItem(DAILY_OPENING_CASH_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const [isOpeningCashPromptOpen, setIsOpeningCashPromptOpen] = useState(false);

  const setOpeningCashBalance = (amount: number) => {
    setOpeningCashBalanceState(amount);
    syncStateToCloud('opening_cash', amount);
    try {
      localStorage.setItem(OPENING_CASH_KEY, String(amount));
    } catch {
      // ignore
    }
  };

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // ignore
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(BANK_ACCOUNTS_KEY, JSON.stringify(bankAccounts));
    } catch {
      // ignore
    }
  }, [bankAccounts]);

  useEffect(() => {
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
    } catch {
      // ignore
    }
  }, [customers]);

  useEffect(() => {
    try {
      localStorage.setItem(CHIT_GROUPS_KEY, JSON.stringify(chitGroups));
    } catch {
      // ignore
    }
  }, [chitGroups]);

  useEffect(() => {
    try {
      localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
    } catch {
      // ignore
    }
  }, [employees]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(companySettings));
    } catch {
      // ignore
    }
  }, [companySettings]);

  useEffect(() => {
    try {
      localStorage.setItem(FINANCIAL_SETTINGS_KEY, JSON.stringify(financialSettings));
    } catch {
      // ignore
    }
  }, [financialSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVITY_LOGS_KEY, JSON.stringify(activityLogs));
    } catch {
      // ignore
    }
  }, [activityLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(DELETION_ALERTS_KEY, JSON.stringify(deletionAlerts));
    } catch {
      // ignore
    }
  }, [deletionAlerts]);

  useEffect(() => {
    try {
      localStorage.setItem(DAILY_OPENING_CASH_KEY, JSON.stringify(dailyOpeningCashMap));
    } catch {
      // ignore
    }
  }, [dailyOpeningCashMap]);

  const [cloudSyncStatus, setCloudSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const pendingTxnWritesRef = useRef<Map<string, Transaction>>(new Map());
  const pendingTxnDeletesRef = useRef<Set<string>>(new Set());
  const knownTxnIdsRef = useRef<Set<string> | null>(null);
  const activeRoleRef = useRef<EmployeeRole>(activeRole);

  useEffect(() => {
    activeRoleRef.current = activeRole;
  }, [activeRole]);

  // Firestore real-time cloud sync helpers
  const syncDocToCloud = (collectionName: string, docId: string, data: unknown) => {
    if (!db) return;
    setCloudSyncStatus('syncing');
    setDoc(doc(db, collectionName, docId), stripUndefined(data) as Record<string, unknown>)
      .then(() => {
        if (collectionName === 'skc_transactions') {
          pendingTxnWritesRef.current.delete(docId);
        }
        setCloudSyncStatus('synced');
        setLastSyncError(null);
      })
      .catch((err) => {
        console.warn(`[Firestore] Failed to sync ${collectionName}/${docId}:`, err);
        setCloudSyncStatus('error');
        setLastSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
      });
  };

  const syncStateToCloud = (stateKey: string, payload: unknown) => {
    syncDocToCloud('skc_state', stateKey, {
      payload: stripUndefined(payload),
      updatedAt: Date.now(),
    });
  };

  // Real-time Firestore listeners (syncs across all Chrome profiles & devices)
  useEffect(() => {
    if (!db) return;

    const unsubTxns = onSnapshot(
      collection(db, 'skc_transactions'),
      (snapshot) => {
        const cloudTxns = snapshot.docs
          .map((d) => d.data() as Transaction)
          .filter((t) => !pendingTxnDeletesRef.current.has(t.id));
        const cloudIds = new Set(cloudTxns.map((t) => t.id));
        const merged = [...cloudTxns];
        pendingTxnWritesRef.current.forEach((pendingTxn, id) => {
          if (!cloudIds.has(id)) {
            merged.push(pendingTxn);
          }
        });
        merged.sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.id.localeCompare(a.id);
        });

        // Fire browser/phone push notification to Admin when new Credits or Debits arrive
        if (knownTxnIdsRef.current === null) {
          knownTxnIdsRef.current = new Set(merged.map((t) => t.id));
        } else {
          const newEntries = merged.filter((t) => !knownTxnIdsRef.current!.has(t.id));
          newEntries.forEach((t) => {
            knownTxnIdsRef.current!.add(t.id);
            if (
              activeRoleRef.current === 'Admin' &&
              (t.type === 'RECEIPT' || t.type === 'PAYMENT') &&
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              const isCredit = t.type === 'RECEIPT';
              const amt = isCredit ? t.moneyIn : t.moneyOut;
              const title = isCredit
                ? `Credit Entry (+ ₹${amt.toLocaleString('en-IN')})`
                : `Debit Entry (- ₹${amt.toLocaleString('en-IN')})`;
              const body = `${t.customerName} • ${t.paymentMode}${t.branch ? ` • ${t.branch}` : ''} • By ${t.recordedBy}`;
              try {
                new Notification(title, { body, tag: t.id });
              } catch {
                // Ignore Notification constructor restrictions on unsupported browsers
              }
            }
          });
        }

        setTransactions(merged);
      },
      (err) => {
        console.warn('[Firestore] skc_transactions listener error:', err);
        setCloudSyncStatus('error');
        setLastSyncError(err.message);
      }
    );

    const unsubAlerts = onSnapshot(
      collection(db, 'skc_deletion_alerts'),
      (snapshot) => {
        const cloudAlerts = snapshot.docs
          .map((d) => d.data() as DeletionAlert)
          .sort((a, b) => b.id.localeCompare(a.id));
        setDeletionAlerts(cloudAlerts);
      },
      (err) => console.warn('[Firestore] skc_deletion_alerts listener error:', err)
    );

    const unsubLogs = onSnapshot(
      collection(db, 'skc_activity_logs'),
      (snapshot) => {
        const cloudLogs = snapshot.docs
          .map((d) => d.data() as ActivityLogEntry)
          .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
        setActivityLogs(cloudLogs);
      },
      (err) => console.warn('[Firestore] skc_activity_logs listener error:', err)
    );

    const unsubState = onSnapshot(
      collection(db, 'skc_state'),
      (snapshot) => {
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (!data || data.payload === undefined) return;
          switch (docSnap.id) {
            case 'customers':
              if (Array.isArray(data.payload)) setCustomers(data.payload as Customer[]);
              break;
            case 'chit_groups':
              if (Array.isArray(data.payload)) setChitGroups(data.payload as ChitGroup[]);
              break;
            case 'bank_accounts':
              if (Array.isArray(data.payload)) setBankAccounts(data.payload as BankAccount[]);
              break;
            case 'categories':
              if (Array.isArray(data.payload)) setCategories(data.payload as string[]);
              break;
            case 'employees':
              if (Array.isArray(data.payload)) setEmployees(data.payload as Employee[]);
              break;
            case 'company_settings':
              setCompanySettings((prev) => ({ ...prev, ...(data.payload as Partial<CompanySettings>) }));
              break;
            case 'financial_settings': {
              const fin = data.payload as FinancialSettings;
              setFinancialSettings((prev) => ({ ...prev, ...fin }));
              if (typeof fin.openingCashBalance === 'number') {
                setOpeningCashBalanceState(fin.openingCashBalance);
              }
              break;
            }
            case 'opening_cash':
              if (typeof data.payload === 'number') {
                setOpeningCashBalanceState(data.payload);
              }
              break;
            case 'daily_opening_cash':
              if (data.payload && typeof data.payload === 'object') {
                setDailyOpeningCashMap(data.payload as Record<string, Record<string, number>>);
              }
              break;
          }
        });
      },
      (err) => console.warn('[Firestore] skc_state listener error:', err)
    );

    return () => {
      unsubTxns();
      unsubAlerts();
      unsubLogs();
      unsubState();
    };
  }, []);

  // Next receipt number
  const getNextReceiptNumber = (): string => {
    const receiptNumbers = transactions
      .filter((t) => t.type === 'RECEIPT' && t.receiptNumber)
      .map((t) => {
        const match = t.receiptNumber?.match(/\d+$/);
        return match ? parseInt(match[0], 10) : 0;
      });

    const maxNum = receiptNumbers.length > 0 ? Math.max(...receiptNumbers) : 1059;
    const prefix = financialSettings?.receiptPrefix || 'RCP-2026-';
    return `${prefix}${maxNum + 1}`;
  };

  // Next voucher number
  const getNextVoucherNumber = (): string => {
    const voucherNumbers = transactions
      .filter((t) => t.voucherNumber)
      .map((t) => {
        const match = t.voucherNumber?.match(/\d+$/);
        return match ? parseInt(match[0], 10) : 0;
      });

    const maxNum = voucherNumbers.length > 0 ? Math.max(...voucherNumbers) : 1058;
    const prefix = financialSettings?.voucherPrefix || 'PV-2026-';
    return `${prefix}${maxNum + 1}`;
  };

  // Activity logger
  const logActivity = (
    entry: Omit<ActivityLogEntry, 'id' | 'timestamp' | 'date' | 'time'>
  ) => {
    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const currentTimeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;

    const newLog: ActivityLogEntry = {
      id: `LOG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: now.toISOString(),
      date: TODAY_STR,
      time: currentTimeStr,
      employeeName: entry.employeeName || `${activeEmployee.name} (${activeEmployee.designation})`,
      branch: entry.branch,
      action: entry.action,
      module: entry.module,
      refNumber: entry.refNumber,
      description: entry.description,
    };

    setActivityLogs((prev) => [newLog, ...prev]);
    syncDocToCloud('skc_activity_logs', newLog.id, newLog);
  };

  // Next customer ID
  const getNextCustomerId = (): string => {
    const ids = customers.map((c) => {
      const match = c.id.match(/\d+$/);
      return match ? parseInt(match[0], 10) : 0;
    });
    const maxId = ids.length > 0 ? Math.max(...ids) : 10;
    return `CUST-${String(maxId + 1).padStart(3, '0')}`;
  };

  const addCustomer = (data: Omit<Customer, 'id'>): Customer => {
    const newId = getNextCustomerId();
    const primarySub = data.subscriptions && data.subscriptions.length > 0 ? data.subscriptions[0] : undefined;
    const newCustomer: Customer = {
      ...data,
      id: newId,
      branch: data.branch || defaultEntryBranch,
      chitGroup: primarySub?.chitGroup || data.chitGroup,
      ticketNumber: primarySub?.ticketNumber || data.ticketNumber,
      monthlyInstallment: primarySub?.monthlyInstallment || data.monthlyInstallment,
    };
    setCustomers((prev) => {
      const next = [newCustomer, ...prev];
      syncStateToCloud('customers', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'CREATE',
      module: 'Customers',
      refNumber: newId,
      description: `Registered subscriber ${newCustomer.name} (${newCustomer.phone}) with initial group ${newCustomer.chitGroup || '-'}`,
    });
    return newCustomer;
  };

  const updateCustomer = (id: string, data: Partial<Customer>) => {
    setCustomers((prev) => {
      const next = prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, ...data };
          if (updated.subscriptions && updated.subscriptions.length > 0) {
            updated.chitGroup = updated.subscriptions[0].chitGroup;
            updated.ticketNumber = updated.subscriptions[0].ticketNumber;
            updated.monthlyInstallment = updated.subscriptions[0].monthlyInstallment;
          }
          return updated;
        }
        return c;
      });
      syncStateToCloud('customers', next);
      return next;
    });
    const existing = customers.find((c) => c.id === id);
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'UPDATE',
      module: 'Customers',
      refNumber: id,
      description: `Updated customer master details for ${existing?.name || id}`,
    });
  };

  const toggleCustomerStatus = (id: string) => {
    const existing = customers.find((c) => c.id === id);
    const nextStatus: 'Active' | 'Inactive' = existing?.status === 'Active' ? 'Inactive' : 'Active';
    setCustomers((prev) => {
      const next: Customer[] = prev.map((c) =>
        c.id === id
          ? { ...c, status: nextStatus }
          : c
      );
      syncStateToCloud('customers', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: nextStatus === 'Active' ? 'ACTIVATE' : 'DEACTIVATE',
      module: 'Customers',
      refNumber: id,
      description: `Changed subscriber status to ${nextStatus} for ${existing?.name || id}`,
    });
  };

  // Add Chit Group
  const addChitGroup = (
    groupInput: Omit<ChitGroup, 'id' | 'tickets'> & { initialTickets?: ChitTicket[] }
  ): ChitGroup => {
    const nextId = `GRP-${String(chitGroups.length + 1).padStart(3, '0')}`;
    
    // Generate empty tickets if initialTickets not provided
    let tickets = groupInput.initialTickets;
    if (!tickets || tickets.length === 0) {
      tickets = Array.from({ length: groupInput.totalTickets }, (_, i) => ({
        ticketNumber: `TK-${String(i + 1).padStart(2, '0')}`,
        status: 'Available' as const,
      }));
    }

    const newGroup: ChitGroup = {
      ...groupInput,
      id: nextId,
      branch: groupInput.branch || defaultEntryBranch,
      tickets,
    };

    setChitGroups((prev) => {
      const next = [newGroup, ...prev];
      syncStateToCloud('chit_groups', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'CREATE',
      module: 'Chit Groups',
      refNumber: newGroup.groupCode,
      description: `Registered new scheme group ${newGroup.groupCode} (Value: ₹${newGroup.chitValue.toLocaleString('en-IN')}) with ${newGroup.totalTickets} tickets`,
    });
    return newGroup;
  };

  // Update Chit Group
  const updateChitGroup = (groupCode: string, data: Partial<ChitGroup>) => {
    setChitGroups((prev) => {
      const next = prev.map((g) => (g.groupCode === groupCode ? { ...g, ...data } : g));
      syncStateToCloud('chit_groups', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'UPDATE',
      module: 'Chit Groups',
      refNumber: groupCode,
      description: `Updated chit group parameters for ${groupCode}`,
    });
  };

  // Assign ticket to customer
  const assignTicket = (
    groupCode: string,
    ticketNumber: string,
    customerId: string,
    remarks?: string
  ): boolean => {
    const targetGroup = chitGroups.find((g) => g.groupCode === groupCode);
    if (!targetGroup) return false;

    // Check if ticket is already allocated
    const existingTicket = targetGroup.tickets.find((t) => t.ticketNumber === ticketNumber);
    if (existingTicket && existingTicket.status === 'Allocated') {
      return false; // Already allocated
    }

    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return false;

    const today = TODAY_STR;

    // 1. Update chit group's ticket
    setChitGroups((prev) => {
      const next = prev.map((g) => {
        if (g.groupCode !== groupCode) return g;
        const updatedTickets = g.tickets.map((t) => {
          if (t.ticketNumber === ticketNumber) {
            return {
              ...t,
              status: 'Allocated' as const,
              customerId: customer.id,
              customerName: customer.name,
              customerPhone: customer.phone,
              assignedDate: today,
              remarks,
            };
          }
          return t;
        });
        return { ...g, tickets: updatedTickets };
      });
      syncStateToCloud('chit_groups', next);
      return next;
    });

    // 2. Synchronize customer subscriptions
    setCustomers((prev) => {
      const next = prev.map((c) => {
        if (c.id !== customerId) return c;
        const existingSub = c.subscriptions?.find(
          (s) => s.chitGroup === groupCode && s.ticketNumber === ticketNumber
        );
        if (existingSub) return c;

        const newSub = {
          chitGroup: groupCode,
          ticketNumber,
          monthlyInstallment: targetGroup.monthlySubscription,
          status: 'Active' as const,
        };

        return {
          ...c,
          subscriptions: [...(c.subscriptions || []), newSub],
          chitGroup: c.chitGroup || groupCode,
          ticketNumber: c.ticketNumber || ticketNumber,
          monthlyInstallment: c.monthlyInstallment || targetGroup.monthlySubscription,
        };
      });
      syncStateToCloud('customers', next);
      return next;
    });

    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'UPDATE',
      module: 'Chit Groups',
      refNumber: `${groupCode}/${ticketNumber}`,
      description: `Allocated ${ticketNumber} in ${groupCode} to ${customer.name} (${customer.id})`,
    });

    return true;
  };

  // Vacate ticket
  const vacateTicket = (groupCode: string, ticketNumber: string): boolean => {
    const targetGroup = chitGroups.find((g) => g.groupCode === groupCode);
    if (!targetGroup) return false;

    const targetTicket = targetGroup.tickets.find((t) => t.ticketNumber === ticketNumber);
    const prevCustId = targetTicket?.customerId;

    // 1. Mark ticket as available
    setChitGroups((prev) => {
      const next = prev.map((g) => {
        if (g.groupCode !== groupCode) return g;
        const updatedTickets = g.tickets.map((t) => {
          if (t.ticketNumber === ticketNumber) {
            return {
              ticketNumber: t.ticketNumber,
              status: 'Available' as const,
            };
          }
          return t;
        });
        return { ...g, tickets: updatedTickets };
      });
      syncStateToCloud('chit_groups', next);
      return next;
    });

    // 2. Remove subscription from customer
    if (prevCustId) {
      setCustomers((prev) => {
        const next = prev.map((c) => {
          if (c.id !== prevCustId) return c;
          const remaining = (c.subscriptions || []).filter(
            (s) => !(s.chitGroup === groupCode && s.ticketNumber === ticketNumber)
          );
          return {
            ...c,
            subscriptions: remaining,
            chitGroup: remaining[0]?.chitGroup,
            ticketNumber: remaining[0]?.ticketNumber,
            monthlyInstallment: remaining[0]?.monthlyInstallment,
          };
        });
        syncStateToCloud('customers', next);
        return next;
      });
    }

    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'UPDATE',
      module: 'Chit Groups',
      refNumber: `${groupCode}/${ticketNumber}`,
      description: `Vacated ticket ${ticketNumber} in group ${groupCode}`,
    });

    return true;
  };

  // Toggle ticket prized status
  const toggleTicketPrized = (groupCode: string, ticketNumber: string) => {
    setChitGroups((prev) => {
      const next = prev.map((g) => {
        if (g.groupCode !== groupCode) return g;
        const updatedTickets = g.tickets.map((t) => {
          if (t.ticketNumber === ticketNumber) {
            return { ...t, isPrized: !t.isPrized };
          }
          return t;
        });
        return { ...g, tickets: updatedTickets };
      });
      syncStateToCloud('chit_groups', next);
      return next;
    });
  };

  const addCategory = (categoryName: string) => {
    const trimmed = categoryName.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories((prev) => {
        const next = [...prev, trimmed];
        syncStateToCloud('categories', next);
        return next;
      });
    }
  };

  const addBankAccount = (acc: Omit<BankAccount, 'id'>) => {
    const newId = `BANK-${String(bankAccounts.length + 1).padStart(2, '0')}`;
    const newAccount: BankAccount = {
      ...acc,
      id: newId,
    };
    setBankAccounts((prev) => {
      const next = [...prev, newAccount];
      syncStateToCloud('bank_accounts', next);
      return next;
    });
  };

  const updateChequeStatus = (txnId: string, status: 'CLEARED' | 'PENDING' | 'BOUNCED') => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === txnId ? { ...t, chequeStatus: status } : t))
    );
    if (db) {
      updateDoc(doc(db, 'skc_transactions', txnId), { chequeStatus: status }).catch((err) =>
        console.warn('[Firestore] updateChequeStatus error:', err)
      );
    }
  };

  // Employee Management
  const addEmployee = (empInput: Omit<Employee, 'id'>): Employee => {
    const numericIds = employees.map((e) => {
      const match = e.id.match(/\d+$/);
      return match ? parseInt(match[0], 10) : 0;
    });
    const maxNum = numericIds.length > 0 ? Math.max(...numericIds) : 6;
    const nextId = `EMP-${String(maxNum + 1).padStart(3, '0')}`;
    const newEmp: Employee = {
      ...empInput,
      id: nextId,
    };
    setEmployees((prev) => {
      const next = [newEmp, ...prev];
      syncStateToCloud('employees', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'CREATE',
      module: 'Employees',
      refNumber: nextId,
      description: `Added staff member ${newEmp.name} as ${newEmp.designation} (${newEmp.role})`,
    });
    return newEmp;
  };

  const updateEmployee = (id: string, data: Partial<Employee>) => {
    setEmployees((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, ...data } : e));
      syncStateToCloud('employees', next);
      return next;
    });
    const existing = employees.find((e) => e.id === id);
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'UPDATE',
      module: 'Employees',
      refNumber: id,
      description: `Updated employee profile for ${existing ? existing.name : id}`,
    });
  };

  const toggleEmployeeStatus = (id: string) => {
    const existing = employees.find((e) => e.id === id);
    const nextStatus: 'Active' | 'Inactive' = existing?.status === 'Active' ? 'Inactive' : 'Active';
    setEmployees((prev) => {
      const next: Employee[] = prev.map((e) => (e.id === id ? { ...e, status: nextStatus } : e));
      syncStateToCloud('employees', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: nextStatus === 'Active' ? 'ACTIVATE' : 'DEACTIVATE',
      module: 'Employees',
      refNumber: id,
      description: `${nextStatus === 'Active' ? 'Activated' : 'Deactivated'} employee account for ${existing?.name || id}`,
    });
  };

  const updateCompanySettings = (data: Partial<CompanySettings>) => {
    setCompanySettings((prev) => {
      const next = { ...prev, ...data };
      syncStateToCloud('company_settings', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'SETTINGS_CHANGE',
      module: 'Settings',
      refNumber: 'COMPANY-CONFIG',
      description: `Updated company registration / institutional profile details`,
    });
  };

  const updateFinancialSettings = (data: Partial<FinancialSettings>) => {
    if (data.openingCashBalance !== undefined && data.openingCashBalance !== financialSettings.openingCashBalance) {
      setOpeningCashBalanceState(data.openingCashBalance);
      syncStateToCloud('opening_cash', data.openingCashBalance);
      try {
        localStorage.setItem(OPENING_CASH_KEY, String(data.openingCashBalance));
      } catch {
        // ignore
      }
    }
    setFinancialSettings((prev) => {
      const next = { ...prev, ...data };
      syncStateToCloud('financial_settings', next);
      return next;
    });
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      action: 'SETTINGS_CHANGE',
      module: 'Settings',
      refNumber: 'FINANCIAL-CONFIG',
      description: `Updated fiscal parameters & print configuration settings`,
    });
  };

  // Add Receipt
  const addReceipt = (input: NewReceiptInput): Transaction => {
    const nextReceiptNum = getNextReceiptNumber();
    const nextTxnId = `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const currentTimeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;

    const defaultChequeStatus =
      input.paymentMode === 'Cheque' ? input.chequeStatus || 'PENDING' : 'CLEARED';

    const recordedByStr = input.recordedBy || `${activeEmployee.name} (${activeEmployee.designation})`;

    const newTxn: Transaction = {
      id: nextTxnId,
      receiptNumber: input.receiptNumber?.trim() || nextReceiptNum,
      date: input.date || TODAY_STR,
      time: input.time || currentTimeStr,
      customerName: input.customerName.trim(),
      particulars: input.particulars.trim(),
      chitGroup: input.chitGroup || '-',
      ticketNumber: input.ticketNumber || '-',
      category: input.category || 'Chit Collection',
      paymentMode: input.paymentMode,
      bankAccountId: input.bankAccountId || (input.paymentMode !== 'Cash' ? 'BANK-01' : undefined),
      bankAccountName: input.bankAccountName || (input.paymentMode !== 'Cash' ? 'SBI - 4130' : undefined),
      chequeStatus: defaultChequeStatus,
      type: 'RECEIPT',
      moneyIn: Number(input.amount),
      moneyOut: 0,
      recordedBy: recordedByStr,
      branch: input.branch || defaultEntryBranch,
      collectionSource: input.collectionSource || 'Office',
      proofPhoto: input.proofPhoto,
      refNumber: input.refNumber?.trim() || undefined,
      remarks: input.remarks?.trim() || undefined,
    };

    pendingTxnWritesRef.current.set(newTxn.id, newTxn);
    setTransactions((prev) => [newTxn, ...prev]);
    syncDocToCloud('skc_transactions', newTxn.id, newTxn);

    logActivity({
      employeeName: recordedByStr,
      branch: newTxn.branch,
      action: 'CREATE',
      module: 'Receipts',
      refNumber: nextReceiptNum,
      description: `[${newTxn.branch} • ${newTxn.collectionSource}] Received ₹${newTxn.moneyIn.toLocaleString('en-IN')} ${newTxn.paymentMode} from ${newTxn.customerName} (${newTxn.particulars})`,
    });

    return newTxn;
  };

  // Add Payment
  const addPayment = (input: NewPaymentInput): Transaction => {
    const nextVoucherNum = getNextVoucherNumber();
    const nextTxnId = `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const currentTimeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;

    const defaultChequeStatus =
      input.paymentMode === 'Cheque' ? input.chequeStatus || 'CLEARED' : 'CLEARED';

    const recordedByStr = input.recordedBy || `${activeEmployee.name} (${activeEmployee.designation})`;

    const newTxn: Transaction = {
      id: nextTxnId,
      voucherNumber: nextVoucherNum,
      date: input.date || TODAY_STR,
      time: input.time || currentTimeStr,
      customerName: input.paidTo.trim(),
      particulars: input.particulars.trim(),
      chitGroup: input.chitGroup || '-',
      ticketNumber: input.ticketNumber || '-',
      category: input.category || 'Office Expenses',
      miscItem: input.miscItem,
      paymentMode: input.paymentMode,
      bankAccountId: input.bankAccountId || (input.paymentMode !== 'Cash' ? 'BANK-01' : undefined),
      bankAccountName: input.bankAccountName || (input.paymentMode !== 'Cash' ? 'SBI - 4130' : undefined),
      chequeStatus: defaultChequeStatus,
      type: 'PAYMENT',
      moneyIn: 0,
      moneyOut: Number(input.amount),
      recordedBy: recordedByStr,
      branch: input.branch || defaultEntryBranch,
      proofPhoto: input.proofPhoto,
      refNumber: input.refNumber?.trim() || undefined,
      remarks: input.remarks?.trim() || undefined,
    };

    pendingTxnWritesRef.current.set(newTxn.id, newTxn);
    setTransactions((prev) => [newTxn, ...prev]);
    syncDocToCloud('skc_transactions', newTxn.id, newTxn);

    logActivity({
      employeeName: recordedByStr,
      branch: newTxn.branch,
      action: 'CREATE',
      module: 'Payments',
      refNumber: nextVoucherNum,
      description: `[${newTxn.branch}] Issued ₹${newTxn.moneyOut.toLocaleString('en-IN')} (${newTxn.category}${newTxn.miscItem ? ` - ${newTxn.miscItem}` : ''}) to ${newTxn.customerName}`,
    });

    return newTxn;
  };

  // Add Contra Transfer (Cash Deposit, Cash Withdrawal, Bank-to-Bank)
  const addContraTransfer = (input: ContraTransferInput): Transaction => {
    const nextVoucherNum = `CON-${Date.now().toString().slice(-4)}`;
    const nextTxnId = `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const currentTimeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;

    let custName = '';
    let moneyIn = 0;
    let moneyOut = 0;
    let paymentMode: Transaction['paymentMode'] = 'Cash';

    if (input.type === 'CONTRA_DEPOSIT') {
      custName = `Cash Deposit • ${input.bankAccountName}`;
      moneyIn = input.amount; // Enters bank
      moneyOut = input.amount; // Leaves vault
      paymentMode = 'Cash';
    } else if (input.type === 'CONTRA_WITHDRAWAL') {
      custName = `Cash Withdrawal • ${input.bankAccountName}`;
      moneyIn = input.amount; // Enters vault
      moneyOut = input.amount; // Leaves bank
      paymentMode = 'Cash';
    } else {
      custName = `Transfer: ${input.bankAccountName} ➔ ${input.targetBankAccountName}`;
      moneyIn = input.amount;
      moneyOut = input.amount;
      paymentMode = 'NEFT / RTGS';
    }

    const recordedByStr = input.recordedBy || `${activeEmployee.name} (${activeEmployee.designation})`;

    const newTxn: Transaction = {
      id: nextTxnId,
      voucherNumber: nextVoucherNum,
      date: input.date || TODAY_STR,
      time: input.time || currentTimeStr,
      customerName: custName,
      particulars: input.particulars.trim(),
      chitGroup: '-',
      category: 'Internal Contra',
      paymentMode,
      bankAccountId: input.bankAccountId,
      bankAccountName: input.bankAccountName,
      targetBankAccountId: input.targetBankAccountId,
      chequeStatus: 'CLEARED',
      type: input.type,
      moneyIn,
      moneyOut,
      recordedBy: recordedByStr,
      branch: input.branch || defaultEntryBranch,
      proofPhoto: input.proofPhoto,
      refNumber: input.refNumber?.trim() || undefined,
      remarks: input.remarks?.trim() || undefined,
    };

    pendingTxnWritesRef.current.set(newTxn.id, newTxn);
    setTransactions((prev) => [newTxn, ...prev]);
    syncDocToCloud('skc_transactions', newTxn.id, newTxn);

    logActivity({
      employeeName: recordedByStr,
      action: 'CONTRA_TRANSFER',
      module: 'Bank Book',
      refNumber: nextVoucherNum,
      description: `${newTxn.customerName} of ₹${newTxn.moneyIn.toLocaleString('en-IN')}`,
    });

    return newTxn;
  };

  // Delete a transaction (Employees can only delete TODAY's entries in their branch; always alerts Admin)
  const deleteTransaction = (txnId: string, reason?: string): { ok: boolean; message: string } => {
    const txn = transactions.find((t) => t.id === txnId);
    if (!txn) {
      return { ok: false, message: 'Transaction not found.' };
    }

    const todayIso = getTodayISO();
    const txnBranch: BranchName = txn.branch || 'Eluru';

    if (activeRole !== 'Admin') {
      if (txn.date !== todayIso) {
        return {
          ok: false,
          message: "Only today's entries can be deleted by staff. Please contact Admin for older entries.",
        };
      }
      if (txn.branch && txn.branch !== effectiveBranch) {
        return {
          ok: false,
          message: 'You can only delete entries from your own branch.',
        };
      }
    }

    pendingTxnWritesRef.current.delete(txnId);
    pendingTxnDeletesRef.current.add(txnId);
    setTransactions((prev) => prev.filter((t) => t.id !== txnId));
    if (db) {
      setCloudSyncStatus('syncing');
      deleteDoc(doc(db, 'skc_transactions', txnId))
        .then(() => {
          pendingTxnDeletesRef.current.delete(txnId);
          setCloudSyncStatus('synced');
          setLastSyncError(null);
        })
        .catch((err) => {
          pendingTxnDeletesRef.current.delete(txnId);
          console.warn('[Firestore] deleteTransaction error:', err);
          setCloudSyncStatus('error');
          setLastSyncError(err instanceof Error ? err.message : 'Cloud delete failed');
        });
    }

    const voucherNumber = txn.receiptNumber || txn.voucherNumber || txn.id;
    const amount = txn.type === 'RECEIPT' ? txn.moneyIn : txn.moneyOut;
    const now = new Date();
    const deletedAt = `${formatDateToIndian(todayIso)} ${now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })}`;

    const newAlert: DeletionAlert = {
      id: `DEL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      txnId: txn.id,
      voucherNumber,
      txnType: txn.type,
      amount,
      customerName: txn.customerName,
      particulars: txn.particulars,
      paymentMode: txn.paymentMode,
      branch: txnBranch,
      enteredBy: txn.recordedBy,
      enteredDate: txn.date,
      enteredTime: txn.time,
      deletedBy: `${activeEmployee.name} (${activeEmployee.designation})`,
      deletedById: activeEmployee.id,
      deletedAt,
      reason,
      isRead: false,
    };

    setDeletionAlerts((prev) => [newAlert, ...prev]);
    syncDocToCloud('skc_deletion_alerts', newAlert.id, newAlert);

    const moduleName =
      txn.type === 'RECEIPT' ? 'Receipts' : txn.type === 'PAYMENT' ? 'Payments' : 'Bank Book';

    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      branch: txnBranch,
      action: 'DELETE',
      module: moduleName,
      refNumber: voucherNumber,
      description: `[${txnBranch}] DELETED ${txn.type} ${voucherNumber} of ₹${amount.toLocaleString('en-IN')} (${txn.customerName}) entered by ${txn.recordedBy}${reason ? ` — Reason: ${reason}` : ''}`,
    });

    return {
      ok: true,
      message: `${voucherNumber} deleted. Admin has been notified.`,
    };
  };

  // Update an existing Receipt or Payment entry
  const updateTransaction = (
    txnId: string,
    updates: Partial<Transaction>
  ): { ok: boolean; message: string } => {
    const existing = transactions.find((t) => t.id === txnId);
    if (!existing) {
      return { ok: false, message: 'Transaction not found.' };
    }

    const txnBranch: BranchName = existing.branch || 'Eluru';
    if (activeRole !== 'Admin' && existing.branch && txnBranch !== effectiveBranch) {
      return {
        ok: false,
        message: 'You can only edit entries from your own branch.',
      };
    }

    const updated: Transaction = {
      ...existing,
      ...updates,
      id: existing.id,
      type: existing.type,
    };

    pendingTxnWritesRef.current.set(updated.id, updated);
    setTransactions((prev) => prev.map((t) => (t.id === txnId ? updated : t)));
    syncDocToCloud('skc_transactions', updated.id, updated);

    const voucherNumber = updated.receiptNumber || updated.voucherNumber || updated.id;
    const oldAmount = existing.type === 'RECEIPT' ? existing.moneyIn : existing.moneyOut;
    const newAmount = updated.type === 'RECEIPT' ? updated.moneyIn : updated.moneyOut;
    const moduleName =
      updated.type === 'RECEIPT' ? 'Receipts' : updated.type === 'PAYMENT' ? 'Payments' : 'Bank Book';

    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      branch: updated.branch || txnBranch,
      action: 'UPDATE',
      module: moduleName,
      refNumber: voucherNumber,
      description: `[${updated.branch || txnBranch}] EDITED ${updated.type} ${voucherNumber} (${updated.customerName}) ₹${oldAmount.toLocaleString('en-IN')} -> ₹${newAmount.toLocaleString('en-IN')}`,
    });

    return {
      ok: true,
      message: `${voucherNumber} updated successfully.`,
    };
  };

  const markAlertRead = (alertId: string) => {
    setDeletionAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a))
    );
    if (db) {
      updateDoc(doc(db, 'skc_deletion_alerts', alertId), { isRead: true }).catch((err) =>
        console.warn('[Firestore] markAlertRead error:', err)
      );
    }
  };

  const markAllAlertsRead = () => {
    const unreadIds = deletionAlerts.filter((a) => !a.isRead).map((a) => a.id);
    setDeletionAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
    const firestoreDb = db;
    if (firestoreDb) {
      unreadIds.forEach((id) => {
        updateDoc(doc(firestoreDb, 'skc_deletion_alerts', id), { isRead: true }).catch((err) =>
          console.warn('[Firestore] markAllAlertsRead error:', err)
        );
      });
    }
  };

  const unreadDeletionAlertsCount = useMemo(() => {
    return deletionAlerts.filter((a) => !a.isRead).length;
  }, [deletionAlerts]);

  const resetTransactions = () => {
    setTransactions(MOCK_TRANSACTIONS);
    setBankAccounts(DEFAULT_BANK_ACCOUNTS);
    setCategories(DEFAULT_EXPENSE_CATEGORIES);
    setCustomers(MOCK_CUSTOMERS);
    setChitGroups(MOCK_CHIT_GROUPS_DETAILED);
    setEmployees(MOCK_EMPLOYEES);
    setCompanySettings(DEFAULT_COMPANY_SETTINGS);
    setFinancialSettings(DEFAULT_FINANCIAL_SETTINGS);
    setActivityLogs(MOCK_ACTIVITY_LOGS);
    setActiveRoleState('Admin');
    setOpeningCashBalanceState(BASE_OPENING_CASH);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(BANK_ACCOUNTS_KEY);
    localStorage.removeItem(CATEGORIES_KEY);
    localStorage.removeItem(CUSTOMERS_KEY);
    localStorage.removeItem(CHIT_GROUPS_KEY);
    localStorage.removeItem(OPENING_CASH_KEY);
    localStorage.removeItem(EMPLOYEES_KEY);
    localStorage.removeItem(COMPANY_SETTINGS_KEY);
    localStorage.removeItem(FINANCIAL_SETTINGS_KEY);
    localStorage.removeItem(ACTIVITY_LOGS_KEY);
    localStorage.removeItem(DEMO_ROLE_KEY);
  };

  // Strict branch isolation: Admin sees selectedBranch ('ALL' | 'Eluru' | 'Chintalapudi');
  // Employees ONLY see their own branch ('Eluru' or 'Chintalapudi').
  const visibleTransactions = useMemo(() => {
    if (effectiveBranch === 'ALL') return transactions;
    return transactions.filter((t) => (t.branch || 'Eluru') === effectiveBranch);
  }, [transactions, effectiveBranch]);

  const visibleCustomers = useMemo(() => {
    if (effectiveBranch === 'ALL') return customers;
    return customers.filter((c) => (c.branch || 'Eluru') === effectiveBranch);
  }, [customers, effectiveBranch]);

  const visibleChitGroups = useMemo(() => {
    if (effectiveBranch === 'ALL') return chitGroups;
    return chitGroups.filter((g) => (g.branch || 'Eluru') === effectiveBranch);
  }, [chitGroups, effectiveBranch]);

  const visibleActivityLogs = useMemo(() => {
    if (effectiveBranch === 'ALL') return activityLogs;
    return activityLogs.filter((l) => (l.branch || 'Eluru') === effectiveBranch);
  }, [activityLogs, effectiveBranch]);

  const todayIsoForOpening = getTodayISO();

  const effectiveOpeningCashBalance = useMemo(() => {
    const todayEntry = dailyOpeningCashMap[todayIsoForOpening];
    if (effectiveBranch === 'ALL') {
      if (todayEntry && (todayEntry.Eluru !== undefined || todayEntry.Chintalapudi !== undefined)) {
        return (todayEntry.Eluru ?? 0) + (todayEntry.Chintalapudi ?? 0);
      }
      return openingCashBalance;
    }
    if (todayEntry && todayEntry[effectiveBranch] !== undefined) {
      return todayEntry[effectiveBranch];
    }
    return openingCashBalance;
  }, [dailyOpeningCashMap, todayIsoForOpening, effectiveBranch, openingCashBalance]);

  const needsDailyOpeningCash = useMemo(() => {
    if (!isAuthenticated) return false;
    if (effectiveBranch === 'ALL') return false;
    const todayEntry = dailyOpeningCashMap[todayIsoForOpening];
    return todayEntry?.[effectiveBranch] === undefined;
  }, [isAuthenticated, effectiveBranch, dailyOpeningCashMap, todayIsoForOpening]);

  const setDailyOpeningCash = (branch: BranchName, amount: number, dateIso?: string) => {
    const targetIso = dateIso || getTodayISO();
    const cleanAmount = Math.max(0, Number(amount) || 0);
    setDailyOpeningCashMap((prev) => {
      const next = {
        ...prev,
        [targetIso]: {
          ...(prev[targetIso] || {}),
          [branch]: cleanAmount,
        },
      };
      syncStateToCloud('daily_opening_cash', next);
      return next;
    });
    setIsOpeningCashPromptOpen(false);
    logActivity({
      employeeName: `${activeEmployee.name} (${activeEmployee.designation})`,
      branch,
      action: 'SETTINGS_CHANGE',
      module: 'Settings',
      refNumber: `OPEN-${targetIso}`,
      description: `[${branch}] Set opening cash for ${formatDateToIndian(targetIso)} to ₹${cleanAmount.toLocaleString('en-IN')}`,
    });
  };

  const openDailyOpeningCashPrompt = () => setIsOpeningCashPromptOpen(true);
  const closeDailyOpeningCashPrompt = () => setIsOpeningCashPromptOpen(false);

  // Real-time financial metrics for today
  const todayMetrics = useMemo(() => {
    let totalCollections = 0;
    let cashCollections = 0;
    let bankCollections = 0;
    let totalReceiptsCount = 0;

    let totalPayments = 0;
    let cashPayments = 0;
    let bankPayments = 0;
    let totalPaymentsCount = 0;

    let cashDeposits = 0;
    let cashWithdrawals = 0;

    let totalBankReceipts = 0;
    let totalBankPayments = 0;

    visibleTransactions.forEach((txn) => {
      const isCleared = txn.chequeStatus !== 'PENDING' && txn.chequeStatus !== 'BOUNCED';

      if (txn.date === TODAY_STR) {
        if (txn.type === 'RECEIPT') {
          totalCollections += txn.moneyIn;
          totalReceiptsCount++;
          if (txn.paymentMode === 'Cash') {
            cashCollections += txn.moneyIn;
          } else if (isCleared) {
            bankCollections += txn.moneyIn;
            totalBankReceipts += txn.moneyIn;
          }
        } else if (txn.type === 'PAYMENT') {
          totalPayments += txn.moneyOut;
          totalPaymentsCount++;
          if (txn.paymentMode === 'Cash') {
            cashPayments += txn.moneyOut;
          } else if (isCleared) {
            bankPayments += txn.moneyOut;
            totalBankPayments += txn.moneyOut;
          }
        } else if (txn.type === 'CONTRA_DEPOSIT') {
          cashDeposits += txn.moneyOut; // Leaves cash, enters bank
          totalBankReceipts += txn.moneyIn;
        } else if (txn.type === 'CONTRA_WITHDRAWAL') {
          cashWithdrawals += txn.moneyIn; // Leaves bank, enters cash
          totalBankPayments += txn.moneyOut;
        }
      }
    });

    const openingCash = effectiveOpeningCashBalance;
    // Cash in Hand: + Cash Receipts - Cash Payments - Cash Deposited into Bank + Cash Withdrawn from Bank
    const currentCashInHand =
      openingCash + cashCollections - cashPayments - cashDeposits + cashWithdrawals;

    const openingBankBalance = bankAccounts.reduce((sum, b) => sum + b.openingBalance, 0);
    // Bank Balance: + Cleared Bank Receipts - Cleared Bank Payments + Cash Deposited - Cash Withdrawn
    const currentBankBalance =
      openingBankBalance + totalBankReceipts - totalBankPayments;

    return {
      totalCollections,
      cashCollections,
      bankCollections,
      totalReceiptsCount,
      totalPayments,
      cashPayments,
      bankPayments,
      totalPaymentsCount,
      openingCash,
      currentCashInHand,
      openingBankBalance,
      currentBankBalance,
      totalBankReceipts,
      totalBankPayments,
    };
  }, [visibleTransactions, effectiveOpeningCashBalance, bankAccounts]);

  return (
    <AccountingContext.Provider
      value={{
        transactions: visibleTransactions,
        categories,
        bankAccounts,
        customers: visibleCustomers,
        chitGroups: visibleChitGroups,
        employees,
        companySettings,
        financialSettings,
        activityLogs: visibleActivityLogs,
        deletionAlerts,
        unreadDeletionAlertsCount,
        cloudSyncStatus,
        lastSyncError,
        markAlertRead,
        markAllAlertsRead,
        deleteTransaction,
        updateTransaction,
        activeRole,
        setActiveRole,
        activeEmployee,
        setActiveEmployee,
        selectedBranch,
        setSelectedBranch,
        effectiveBranch,
        defaultEntryBranch,
        isAuthenticated,
        showSaveLoginPrompt,
        login,
        saveLoginDetails,
        dismissSaveLoginPrompt,
        logout,
        openingCashBalance: effectiveOpeningCashBalance,
        setOpeningCashBalance,
        dailyOpeningCashMap,
        needsDailyOpeningCash,
        isOpeningCashPromptOpen,
        openDailyOpeningCashPrompt,
        closeDailyOpeningCashPrompt,
        setDailyOpeningCash,
        addReceipt,
        addPayment,
        addContraTransfer,
        addBankAccount,
        updateChequeStatus,
        addCategory,
        addCustomer,
        updateCustomer,
        toggleCustomerStatus,
        getNextCustomerId,
        addChitGroup,
        updateChitGroup,
        assignTicket,
        vacateTicket,
        toggleTicketPrized,
        addEmployee,
        updateEmployee,
        toggleEmployeeStatus,
        updateCompanySettings,
        updateFinancialSettings,
        logActivity,
        resetTransactions,
        getNextReceiptNumber,
        getNextVoucherNumber,
        todayMetrics,
      }}
    >
      {children}
    </AccountingContext.Provider>
  );
};

export const useAccounting = (): AccountingContextType => {
  const context = useContext(AccountingContext);
  if (!context) {
    throw new Error('useAccounting must be used within an AccountingProvider');
  }
  return context;
};
