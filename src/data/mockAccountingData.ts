export interface BankAccount {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifsc: string;
  openingBalance: number;
  openingDate: string;
  isActive: boolean;
}

export interface Transaction {
  id: string;
  date: string; // ISO format: YYYY-MM-DD
  time: string; // 12-hour format e.g. 09:30 AM
  customerName: string; // Customer / Payee / Contra Particulars
  particulars: string;
  chitGroup: string;
  ticketNumber?: string;
  receiptNumber?: string;
  voucherNumber?: string;
  category?: string;
  paymentMode: 'Cash' | 'UPI / GPay' | 'NEFT / RTGS' | 'Cheque';
  type: 'RECEIPT' | 'PAYMENT' | 'CONTRA_DEPOSIT' | 'CONTRA_WITHDRAWAL' | 'CONTRA_TRANSFER';
  moneyIn: number;
  moneyOut: number;
  bankAccountId?: string;
  bankAccountName?: string;
  targetBankAccountId?: string;
  chequeStatus?: 'CLEARED' | 'PENDING' | 'BOUNCED';
  recordedBy: string;
  branch?: 'Eluru' | 'Chintalapudi';
  collectionSource?: 'Office' | 'Field';
  miscItem?: string;
  proofPhoto?: string;
  refNumber?: string;
  remarks?: string;
}

export const BASE_OPENING_CASH = 0;

export const DEFAULT_BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'BANK-01',
    bankName: 'State Bank of India (SBI)',
    accountName: 'Main Collections Current A/c',
    accountNumber: '38190284892',
    ifsc: 'SBIN0004829',
    openingBalance: 0,
    openingDate: '2026-11-25',
    isActive: true,
  },
  {
    id: 'BANK-02',
    bankName: 'HDFC Bank',
    accountName: 'Prize Money Escrow Fund',
    accountNumber: '50200019287104',
    ifsc: 'HDFC0001829',
    openingBalance: 0,
    openingDate: '2026-11-25',
    isActive: true,
  },
  {
    id: 'BANK-03',
    bankName: 'Union Bank of India',
    accountName: 'Operational & Admin Expenses',
    accountNumber: '448102010001039',
    ifsc: 'UBIN0544810',
    openingBalance: 0,
    openingDate: '2026-11-25',
    isActive: true,
  },
];

export const TOTAL_BANK_BALANCE = DEFAULT_BANK_ACCOUNTS.reduce(
  (sum, acc) => sum + acc.openingBalance,
  0
);

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Miscellaneous',
  'Petrol',
  'Stationery',
  'Office Expenses',
  'Market Expenses',
  'Employee Salaries',
  'Electricity',
  'Rent',
  'Travel Expenses',
  'Maintenance',
  'Chit Prize Payout',
];

export const MISC_SUB_ITEMS = [
  'Petrol',
  'Stationery',
  'Tea & Snacks',
  'Printing & Xerox',
  'Courier & Postage',
  'Other Miscellaneous',
];

export const MOCK_TRANSACTIONS: Transaction[] = [];
