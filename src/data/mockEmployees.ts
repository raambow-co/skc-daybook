export type EmployeeRole = 'Admin' | 'Accountant' | 'Employee';
export type BranchName = 'Eluru' | 'Chintalapudi';

export interface Employee {
  id: string; // e.g. "EMP-001"
  name: string;
  phone: string;
  email?: string;
  designation: string; // e.g. "Branch Manager", "Senior Accountant", "Cashier & Counter Executive"
  role: EmployeeRole;
  branch?: BranchName | 'All Branches';
  loginId?: string;
  password?: string;
  joiningDate: string; // YYYY-MM-DD
  status: 'Active' | 'Inactive';
  address?: string;
  notes?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  employeeName: string;
  branch?: BranchName;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'DEACTIVATE' | 'ACTIVATE' | 'SETTINGS_CHANGE' | 'CONTRA_TRANSFER';
  module: 'Receipts' | 'Payments' | 'Customers' | 'Chit Groups' | 'Bank Book' | 'Employees' | 'Settings';
  refNumber: string;
  description: string;
}

export interface DeletionAlert {
  id: string;
  txnId: string;
  voucherNumber: string;
  txnType: string;
  amount: number;
  customerName: string;
  particulars: string;
  paymentMode: string;
  branch: BranchName;
  enteredBy: string;
  enteredDate: string;
  enteredTime: string;
  deletedBy: string;
  deletedById: string;
  deletedAt: string;
  reason?: string;
  isRead: boolean;
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  regNumber: string;
  chitLicenseNumber: string;
  gstin: string;
  companyPan: string;
  address: string;
  phone: string;
  email: string;
  branch: string;
  financialYear: string;
}

export interface FinancialSettings {
  openingCashBalance: number;
  openingCashDate: string;
  receiptPrefix: string;
  voucherPrefix: string;
  printNumberOfCopies: 'Single' | 'Duplicate';
  printShowAmountInWords: boolean;
  printShowCustomerPhone: boolean;
  authorizedSignatoryTitle: string;
}

export const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  companyName: 'Siva Kaveri Chits Private Limited',
  tagline: 'Govt. Regd. Chit Fund Institution & Reliable Financial Partner',
  regNumber: '12847/2018 (CIN: U65992AP2018PTC109845)',
  chitLicenseNumber: 'VSP/CF/2026/04',
  gstin: '37AAACS9402M1Z8',
  companyPan: 'AAACS9402M',
  address: 'D.No: 12-4-19, Main Road, Near Gajuwaka Junction, Visakhapatnam - 530026, Andhra Pradesh',
  phone: '+91 891 2754321, +91 98480 12345',
  email: 'accounts@sivakaverichits.com',
  branch: 'Main Branch - Gajuwaka, Visakhapatnam',
  financialYear: 'FY 2026-27',
};

export const DEFAULT_FINANCIAL_SETTINGS: FinancialSettings = {
  openingCashBalance: 0,
  openingCashDate: '2026-11-25',
  receiptPrefix: 'RCP-2026-',
  voucherPrefix: 'PV-2026-',
  printNumberOfCopies: 'Duplicate',
  printShowAmountInWords: true,
  printShowCustomerPhone: true,
  authorizedSignatoryTitle: 'Managing Director / Authorized Signatory',
};

export const MOCK_EMPLOYEES: Employee[] = [
  {
    id: 'EMP-001',
    name: 'Narendra',
    phone: '9848011221',
    email: 'narendra@sivakaverichits.com',
    designation: 'Admin',
    role: 'Admin',
    branch: 'All Branches',
    loginId: 'Narendra-admin',
    password: 'Narendra*999',
    joiningDate: '2024-04-01',
    status: 'Active',
    address: 'Head Office, Eluru & Chintalapudi',
    notes: 'Overall administrator for Eluru & Chintalapudi branches',
  },
  {
    id: 'EMP-002',
    name: 'S. Murthy',
    phone: '9866033445',
    email: 'murthy.s@sivakaverichits.com',
    designation: 'Eluru Branch Staff',
    role: 'Employee',
    branch: 'Eluru',
    loginId: 'murthy-eluru',
    password: 'Murthy*456',
    joiningDate: '2025-01-10',
    status: 'Active',
    address: 'Eluru Main Road, Eluru',
    notes: 'Eluru branch collections & cashflow',
  },
  {
    id: 'EMP-003',
    name: 'B. Ravi Teja',
    phone: '9701144556',
    email: 'ravi.b@sivakaverichits.com',
    designation: 'Eluru Field Staff',
    role: 'Employee',
    branch: 'Eluru',
    loginId: 'ravi-eluru',
    password: 'Ravi*654',
    joiningDate: '2025-05-20',
    status: 'Active',
    address: 'Eluru Town, Eluru',
    notes: 'Eluru branch field collections',
  },
  {
    id: 'EMP-004',
    name: 'A Balu',
    phone: '9989055667',
    email: 'balu.a@sivakaverichits.com',
    designation: 'Chintalapudi Branch Staff',
    role: 'Employee',
    branch: 'Chintalapudi',
    loginId: 'balu-chp',
    password: 'Balu*789',
    joiningDate: '2025-08-01',
    status: 'Active',
    address: 'Main Bazaar, Chintalapudi',
    notes: 'Chintalapudi branch collections & cashflow',
  },
  {
    id: 'EMP-005',
    name: 'K. Suresh Babu',
    phone: '9490166778',
    email: 'suresh.k@sivakaverichits.com',
    designation: 'Chintalapudi Field Staff',
    role: 'Employee',
    branch: 'Chintalapudi',
    loginId: 'suresh-chp',
    password: 'Suresh*321',
    joiningDate: '2025-09-15',
    status: 'Active',
    address: 'Chintalapudi Mandal, Chintalapudi',
    notes: 'Chintalapudi branch field collections',
  },
  {
    id: 'EMP-006',
    name: 'Lalitha',
    phone: '9000000000',
    email: 'lalitha@sivakaverichits.com',
    designation: 'Branch Staff',
    role: 'Employee',
    branch: 'Eluru',
    loginId: 'lalitha-skc',
    password: 'Lalitha*456',
    joiningDate: '2026-12-15',
    status: 'Active',
    address: 'Eluru & Chintalapudi',
    notes: 'Staff account for data entry & collections',
  },
];

export const MOCK_ACTIVITY_LOGS: ActivityLogEntry[] = [];

export interface ModulePermission {
  module: string;
  view: boolean;
  create: boolean;
  edit: boolean;
  approve: boolean;
  export: boolean;
  notes?: string;
}

export interface RoleDefinition {
  role: EmployeeRole;
  title: string;
  badgeColor: string;
  description: string;
  responsibilities: string[];
  permissions: ModulePermission[];
}

export const ROLE_DEFINITIONS: Record<EmployeeRole, RoleDefinition> = {
  Admin: {
    role: 'Admin',
    title: 'Branch Administrator / Managing Director',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    description: 'Complete unrestricted control over financial books, staff management, and system parameters.',
    responsibilities: [
      'Access and control all 10 modules without limitation',
      'Manage employee roster, role assignments, and account activations',
      'Configure company profile, bank accounts, and financial settings',
      'Approve transaction corrections, voucher cancellations, and adjustments',
      'Export and view all statutory reports and trial balances',
    ],
    permissions: [
      { module: 'Receipts (Money In)', view: true, create: true, edit: true, approve: true, export: true },
      { module: 'Payments (Money Out)', view: true, create: true, edit: true, approve: true, export: true },
      { module: 'Day Book', view: true, create: false, edit: false, approve: true, export: true },
      { module: 'Cash Book', view: true, create: false, edit: false, approve: true, export: true },
      { module: 'Bank Book', view: true, create: true, edit: true, approve: true, export: true, notes: 'Contra transfers & reconciliations' },
      { module: 'Customer Management', view: true, create: true, edit: true, approve: true, export: true },
      { module: 'Chit Groups & Tickets', view: true, create: true, edit: true, approve: true, export: true },
      { module: 'Reports & Statements', view: true, create: false, edit: false, approve: true, export: true },
      { module: 'Employees & Access', view: true, create: true, edit: true, approve: true, export: true },
      { module: 'Settings & Config', view: true, create: true, edit: true, approve: true, export: true },
    ],
  },
  Accountant: {
    role: 'Accountant',
    title: 'Senior / Assistant Accountant',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Operational control over daily ledgers, collections, vouchers, reconciliations, and customer schemes.',
    responsibilities: [
      'Manage daily customer collections and operational vouchers',
      'Access and reconcile financial books (Day Book, Cash Book, Bank Book)',
      'Manage customer master registrations and chit group allocations',
      'Generate collection, balance, and expense reports for management review',
      'View staff directory for counter assignment purposes (cannot edit settings or employees)',
    ],
    permissions: [
      { module: 'Receipts (Money In)', view: true, create: true, edit: true, approve: false, export: true },
      { module: 'Payments (Money Out)', view: true, create: true, edit: true, approve: false, export: true },
      { module: 'Day Book', view: true, create: false, edit: false, approve: false, export: true },
      { module: 'Cash Book', view: true, create: false, edit: false, approve: false, export: true },
      { module: 'Bank Book', view: true, create: true, edit: true, approve: false, export: true, notes: 'Contra deposit/withdrawal' },
      { module: 'Customer Management', view: true, create: true, edit: true, approve: false, export: true },
      { module: 'Chit Groups & Tickets', view: true, create: true, edit: true, approve: false, export: true },
      { module: 'Reports & Statements', view: true, create: false, edit: false, approve: false, export: true },
      { module: 'Employees & Access', view: true, create: false, edit: false, approve: false, export: false, notes: 'Directory view only' },
      { module: 'Settings & Config', view: true, create: false, edit: false, approve: false, export: false, notes: 'Read-only profile' },
    ],
  },
  Employee: {
    role: 'Employee',
    title: 'Counter Cashier / Field Collection Agent',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Frontline collection entries and basic subscriber lookup. Ledger books and management settings are locked.',
    responsibilities: [
      'Record customer installment receipts and issue printed acknowledgments',
      'Enter permitted petty operational vouchers (e.g. travel, tea expenses)',
      'Search customer phone numbers and view allocated chit groups',
      'View own recorded transactions in the receipts list',
      'Protected from accessing company balances, bank books, or executive reports',
    ],
    permissions: [
      { module: 'Receipts (Money In)', view: true, create: true, edit: false, approve: false, export: false, notes: 'Counter entry & print' },
      { module: 'Payments (Money Out)', view: true, create: true, edit: false, approve: false, export: false, notes: 'Permitted expenses only' },
      { module: 'Day Book', view: false, create: false, edit: false, approve: false, export: false, notes: 'Restricted' },
      { module: 'Cash Book', view: false, create: false, edit: false, approve: false, export: false, notes: 'Restricted' },
      { module: 'Bank Book', view: false, create: false, edit: false, approve: false, export: false, notes: 'Restricted' },
      { module: 'Customer Management', view: true, create: true, edit: false, approve: false, export: false, notes: 'Lookup & register subscriber' },
      { module: 'Chit Groups & Tickets', view: true, create: false, edit: false, approve: false, export: false, notes: 'View group vacancies' },
      { module: 'Reports & Statements', view: false, create: false, edit: false, approve: false, export: false, notes: 'Restricted' },
      { module: 'Employees & Access', view: false, create: false, edit: false, approve: false, export: false, notes: 'Restricted' },
      { module: 'Settings & Config', view: false, create: false, edit: false, approve: false, export: false, notes: 'Restricted' },
    ],
  },
};
