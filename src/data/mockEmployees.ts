export type EmployeeRole = 'Admin' | 'Accountant' | 'Employee';

export interface Employee {
  id: string; // e.g. "EMP-001"
  name: string;
  phone: string;
  email?: string;
  designation: string; // e.g. "Branch Manager", "Senior Accountant", "Cashier & Counter Executive"
  role: EmployeeRole;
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
  action: 'CREATE' | 'UPDATE' | 'DEACTIVATE' | 'ACTIVATE' | 'SETTINGS_CHANGE' | 'CONTRA_TRANSFER';
  module: 'Receipts' | 'Payments' | 'Customers' | 'Chit Groups' | 'Bank Book' | 'Employees' | 'Settings';
  refNumber: string;
  description: string;
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  regNumber: string;
  chitLicenseNumber: string;
  gstin: string;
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
  address: 'D.No: 12-4-19, Main Road, Near Gajuwaka Junction, Visakhapatnam - 530026, Andhra Pradesh',
  phone: '+91 891 2754321, +91 98480 12345',
  email: 'accounts@sivakaverichits.com',
  branch: 'Main Branch - Gajuwaka, Visakhapatnam',
  financialYear: 'FY 2026-27',
};

export const DEFAULT_FINANCIAL_SETTINGS: FinancialSettings = {
  openingCashBalance: 25000,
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
    name: 'Narendra Varma',
    phone: '9848011221',
    email: 'narendra.varma@sivakaverichits.com',
    designation: 'Admin',
    role: 'Admin',
    loginId: 'admin',
    password: 'admin123',
    joiningDate: '2024-04-01',
    status: 'Active',
    address: 'Flat 402, Sri Residency, Gajuwaka, Visakhapatnam',
    notes: 'Overall branch executive & authorized signatory',
  },
  {
    id: 'EMP-002',
    name: 'P. Venugopal',
    phone: '9440122334',
    email: 'venu.p@sivakaverichits.com',
    designation: 'Senior Accountant',
    role: 'Accountant',
    joiningDate: '2024-06-15',
    status: 'Active',
    address: 'D.No: 8-19-3, Srinagar, Gajuwaka, Visakhapatnam',
    notes: 'Manages ledger books, bank reconciliations & filings',
  },
  {
    id: 'EMP-003',
    name: 'S. Murthy',
    phone: '9866033445',
    email: 'murthy.s@sivakaverichits.com',
    designation: 'Cashier & Counter Executive',
    role: 'Employee',
    loginId: 'emp1',
    password: 'emp123',
    joiningDate: '2025-01-10',
    status: 'Active',
    address: 'D.No: 15-4-12, Old Post Office Road, Visakhapatnam',
    notes: 'Counter collections, voucher entries & cash vault tally',
  },
  {
    id: 'EMP-004',
    name: 'B. Ravi Teja',
    phone: '9701144556',
    email: 'ravi.b@sivakaverichits.com',
    designation: 'Field Collection Agent',
    role: 'Employee',
    loginId: 'emp2',
    password: 'emp123',
    joiningDate: '2025-05-20',
    status: 'Active',
    address: 'D.No: 3-88, Pedagantyada, Visakhapatnam',
    notes: 'Door-to-door subscriber collections in Gajuwaka industrial zone',
  },
  {
    id: 'EMP-005',
    name: 'M. Appala Raju',
    phone: '9989055667',
    email: 'raju.m@sivakaverichits.com',
    designation: 'Field Collection Agent',
    role: 'Employee',
    loginId: 'emp3',
    password: 'emp123',
    joiningDate: '2025-08-01',
    status: 'Active',
    address: 'D.No: 1-45, Kurmannapalem, Visakhapatnam',
    notes: 'Steel Plant & Kurmannapalem route collector',
  },
  {
    id: 'EMP-006',
    name: 'N. Chaitanya',
    phone: '9490166778',
    email: 'chaitanya.n@sivakaverichits.com',
    designation: 'Assistant Accountant',
    role: 'Accountant',
    joiningDate: '2025-02-14',
    status: 'Inactive',
    address: 'Plot 48, Kurmannapalem, Visakhapatnam',
    notes: 'On extended personal leave (Account deactivated)',
  },
];

export const MOCK_ACTIVITY_LOGS: ActivityLogEntry[] = [
  {
    id: 'LOG-1001',
    timestamp: '2026-11-25T17:30:00Z',
    date: '2026-11-25',
    time: '05:30 PM',
    employeeName: 'S. Murthy (Cashier)',
    action: 'CONTRA_TRANSFER',
    module: 'Bank Book',
    refNumber: 'CON-1001',
    description: 'Vault cash deposit of ₹30,000 into SBI Current Account (**** 4892)',
  },
  {
    id: 'LOG-1002',
    timestamp: '2026-11-25T17:10:00Z',
    date: '2026-11-25',
    time: '05:10 PM',
    employeeName: 'S. Murthy (Cashier)',
    action: 'CREATE',
    module: 'Payments',
    refNumber: 'PV-2026-1055',
    description: 'Recorded travel expense voucher for ₹800 to Local Petrol Bunk',
  },
  {
    id: 'LOG-1003',
    timestamp: '2026-11-25T16:45:00Z',
    date: '2026-11-25',
    time: '04:45 PM',
    employeeName: 'S. Murthy (Cashier)',
    action: 'CREATE',
    module: 'Receipts',
    refNumber: 'RCP-2026-1059',
    description: 'Received ₹10,000 cash collection from T. Rama Rao (SKC-5L-50M, TK-11)',
  },
  {
    id: 'LOG-1004',
    timestamp: '2026-11-25T14:45:00Z',
    date: '2026-11-25',
    time: '02:45 PM',
    employeeName: 'S. Murthy (Cashier)',
    action: 'CREATE',
    module: 'Receipts',
    refNumber: 'RCP-2026-1056',
    description: 'Accepted Cheque for ₹50,000 from D. Srinivas Rao (Pending Clearance)',
  },
  {
    id: 'LOG-1005',
    timestamp: '2026-11-25T12:00:00Z',
    date: '2026-11-25',
    time: '12:00 PM',
    employeeName: 'P. Venugopal (Accountant)',
    action: 'SETTINGS_CHANGE',
    module: 'Settings',
    refNumber: 'SETT-001',
    description: 'Verified statutory registration license & branch contact numbers',
  },
  {
    id: 'LOG-1006',
    timestamp: '2026-11-25T10:15:00Z',
    date: '2026-11-25',
    time: '10:15 AM',
    employeeName: 'Narendra Varma (Admin)',
    action: 'UPDATE',
    module: 'Chit Groups',
    refNumber: 'SK-001',
    description: 'Allocated subscriber ticket TK-01 to M. Ramesh Kumar',
  },
];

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
