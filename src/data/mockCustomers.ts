export interface CustomerSubscription {
  chitGroup: string;
  ticketNumber: string;
  monthlyInstallment: number;
  status: 'Active' | 'Prized' | 'Closed';
}

export interface Customer {
  id: string;
  name: string;
  fatherOrSpouseName: string;
  phone: string;
  altPhone?: string;
  email?: string;
  address: string;
  city: string;
  district: string;
  pinCode: string;
  registrationDate: string; // YYYY-MM-DD
  nomineeName: string;
  nomineeRelation: string;
  nomineePhone?: string;
  kycStatus: 'Verified' | 'Pending Document' | 'Under Review';
  status: 'Active' | 'Inactive';
  subscriptions: CustomerSubscription[];
  remarks?: string;
  // Convenience accessors for single subscription / backward-compatibility
  chitGroup?: string;
  ticketNumber?: string;
  monthlyInstallment?: number;
}

// Keep backward compatibility alias for existing code
export type MockCustomer = Customer;

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'CUST-001',
    name: 'M. Ramesh Kumar',
    fatherOrSpouseName: 'M. Appa Rao',
    phone: '9848022341',
    altPhone: '9440122341',
    email: 'ramesh.kumar@gmail.com',
    address: 'D.No: 12-4-19, Main Road, Gajuwaka',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530026',
    registrationDate: '2026-11-05',
    nomineeName: 'M. Sunitha',
    nomineeRelation: 'Spouse',
    nomineePhone: '9848022342',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-5L-50M', ticketNumber: 'TK-14', monthlyInstallment: 10000, status: 'Active' },
    ],
    chitGroup: 'SKC-5L-50M',
    ticketNumber: 'TK-14',
    monthlyInstallment: 10000,
    remarks: 'Regular businessman, reliable payments',
  },
  {
    id: 'CUST-002',
    name: 'K. Venkata Rao',
    fatherOrSpouseName: 'K. Narayana Murthy',
    phone: '9440155672',
    address: 'Plot 45, MVP Colony, Sector 2',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530017',
    registrationDate: '2026-11-10',
    nomineeName: 'K. Padmavati',
    nomineeRelation: 'Spouse',
    nomineePhone: '9440155673',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-10L-40M', ticketNumber: 'TK-08', monthlyInstallment: 25000, status: 'Active' },
    ],
    chitGroup: 'SKC-10L-40M',
    ticketNumber: 'TK-08',
    monthlyInstallment: 25000,
    remarks: 'Government employee (Port Trust)',
  },
  {
    id: 'CUST-003',
    name: 'B. Sitarama Raju',
    fatherOrSpouseName: 'B. V. K. Raju',
    phone: '9866344219',
    address: 'D.No: 8-12-4, Ramnagar',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530002',
    registrationDate: '2026-10-15',
    nomineeName: 'B. Anuradha',
    nomineeRelation: 'Spouse',
    nomineePhone: '9866344220',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-2L-25M', ticketNumber: 'TK-22', monthlyInstallment: 8000, status: 'Active' },
    ],
    chitGroup: 'SKC-2L-25M',
    ticketNumber: 'TK-22',
    monthlyInstallment: 8000,
  },
  {
    id: 'CUST-004',
    name: 'V. Lakshmi Prasanna',
    fatherOrSpouseName: 'V. Srinivasa Rao',
    phone: '9989012398',
    address: 'Flat 302, Sai Residency, Seethammadhara',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530013',
    registrationDate: '2026-11-01',
    nomineeName: 'V. Srinivasa Rao',
    nomineeRelation: 'Spouse',
    nomineePhone: '9989012399',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-10L-40M', ticketNumber: 'TK-05', monthlyInstallment: 25000, status: 'Active' },
    ],
    chitGroup: 'SKC-10L-40M',
    ticketNumber: 'TK-05',
    monthlyInstallment: 25000,
    remarks: 'Medical practitioner',
  },
  {
    id: 'CUST-005',
    name: 'Ch. Appala Naidu',
    fatherOrSpouseName: 'Ch. Ramu',
    phone: '9849187654',
    address: 'D.No: 3-55, Gopalapatnam',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530027',
    registrationDate: '2026-09-20',
    nomineeName: 'Ch. Saraswathi',
    nomineeRelation: 'Spouse',
    nomineePhone: '9849187655',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-5L-50M', ticketNumber: 'TK-16', monthlyInstallment: 10000, status: 'Active' },
    ],
    chitGroup: 'SKC-5L-50M',
    ticketNumber: 'TK-16',
    monthlyInstallment: 10000,
  },
  {
    id: 'CUST-006',
    name: 'D. Srinivas Rao',
    fatherOrSpouseName: 'D. Krishna',
    phone: '9490123456',
    address: 'H.No: 15-8-12, Dwarakanagar',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530016',
    registrationDate: '2026-11-12',
    nomineeName: 'D. Madhavi',
    nomineeRelation: 'Spouse',
    nomineePhone: '9490123457',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-25L-50M', ticketNumber: 'TK-01', monthlyInstallment: 50000, status: 'Active' },
      { chitGroup: 'SKC-5L-50M', ticketNumber: 'TK-33', monthlyInstallment: 10000, status: 'Active' },
    ],
    chitGroup: 'SKC-25L-50M',
    ticketNumber: 'TK-01',
    monthlyInstallment: 50000,
    remarks: 'Participating in multiple groups',
  },
  {
    id: 'CUST-007',
    name: 'A. Subba Reddy',
    fatherOrSpouseName: 'A. Narayana Reddy',
    phone: '9885566778',
    address: 'D.No: 4-10-88, Asilmetta',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530003',
    registrationDate: '2026-10-02',
    nomineeName: 'A. Vani',
    nomineeRelation: 'Spouse',
    nomineePhone: '9885566779',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-25L-50M', ticketNumber: 'TK-03', monthlyInstallment: 50000, status: 'Active' },
    ],
    chitGroup: 'SKC-25L-50M',
    ticketNumber: 'TK-03',
    monthlyInstallment: 50000,
  },
  {
    id: 'CUST-008',
    name: 'Y. Jagadeesh Kumar',
    fatherOrSpouseName: 'Y. Satyam',
    phone: '9701234567',
    address: 'D.No: 9-1-20, Akkayyapalem',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530016',
    registrationDate: '2026-08-14',
    nomineeName: 'Y. Bhavani',
    nomineeRelation: 'Spouse',
    nomineePhone: '9701234568',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-2L-25M', ticketNumber: 'TK-10', monthlyInstallment: 8000, status: 'Active' },
    ],
    chitGroup: 'SKC-2L-25M',
    ticketNumber: 'TK-10',
    monthlyInstallment: 8000,
  },
  {
    id: 'CUST-009',
    name: 'T. Rama Rao',
    fatherOrSpouseName: 'T. Somalingam',
    phone: '9848123456',
    address: 'D.No: 1-14-5, Pendurthi',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '531173',
    registrationDate: '2026-07-10',
    nomineeName: 'T. Parvathi',
    nomineeRelation: 'Spouse',
    nomineePhone: '9848123457',
    kycStatus: 'Verified',
    status: 'Active',
    subscriptions: [
      { chitGroup: 'SKC-5L-50M', ticketNumber: 'TK-11', monthlyInstallment: 10000, status: 'Active' },
    ],
    chitGroup: 'SKC-5L-50M',
    ticketNumber: 'TK-11',
    monthlyInstallment: 10000,
  },
  {
    id: 'CUST-010',
    name: 'S. Krishna Murthy',
    fatherOrSpouseName: 'S. Subba Rao',
    phone: '9440234567',
    address: 'Plot 108, Madhurawada',
    city: 'Visakhapatnam',
    district: 'Visakhapatnam',
    pinCode: '530048',
    registrationDate: '2026-06-25',
    nomineeName: 'S. Lakshmi',
    nomineeRelation: 'Spouse',
    nomineePhone: '9440234568',
    kycStatus: 'Pending Document',
    status: 'Inactive',
    subscriptions: [
      { chitGroup: 'SKC-10L-40M', ticketNumber: 'TK-07', monthlyInstallment: 25000, status: 'Closed' },
    ],
    chitGroup: 'SKC-10L-40M',
    ticketNumber: 'TK-07',
    monthlyInstallment: 25000,
    remarks: 'Chit completed, account closed',
  },
];

export const MOCK_CHIT_GROUPS = [
  { code: 'SKC-2L-25M', value: 200000, months: 25, monthlyInstallment: 8000 },
  { code: 'SKC-5L-50M', value: 500000, months: 50, monthlyInstallment: 10000 },
  { code: 'SKC-10L-40M', value: 1000000, months: 40, monthlyInstallment: 25000 },
  { code: 'SKC-25L-50M', value: 2500000, months: 50, monthlyInstallment: 50000 },
  { code: 'GENERAL', value: 0, months: 0, monthlyInstallment: 0 },
];
