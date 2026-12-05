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
    bankName: 'SBI - 4130',
    accountName: 'SBI A/c (4130)',
    accountNumber: 'XXXX4130',
    ifsc: 'SBIN0004130',
    openingBalance: 0,
    openingDate: '2026-12-05',
    isActive: true,
  },
  {
    id: 'BANK-02',
    bankName: 'Coastal - 8874',
    accountName: 'Coastal Bank A/c (8874)',
    accountNumber: 'XXXX8874',
    ifsc: 'COSB0008874',
    openingBalance: 0,
    openingDate: '2026-12-05',
    isActive: true,
  },
  {
    id: 'BANK-03',
    bankName: 'Union - 0002',
    accountName: 'Union Bank A/c (0002)',
    accountNumber: 'XXXX0002',
    ifsc: 'UBIN0000002',
    openingBalance: 0,
    openingDate: '2026-12-05',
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
