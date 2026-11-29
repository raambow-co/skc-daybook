export interface ChitTicket {
  ticketNumber: string; // e.g. "TK-01" or "001"
  customerId?: string; // e.g. "CUST-001"
  customerName?: string; // e.g. "M. Ramesh Kumar"
  customerPhone?: string; // e.g. "9848022341"
  assignedDate?: string; // YYYY-MM-DD
  status: 'Allocated' | 'Available';
  isPrized?: boolean;
  prizedMonth?: number;
  remarks?: string;
}

export interface ChitGroup {
  id: string; // e.g. "GRP-01"
  groupCode: string; // e.g. "SK-001", "SKC-5L-50M"
  chitValue: number; // e.g. 200000, 500000
  durationMonths: number; // e.g. 50
  totalTickets: number; // e.g. 50
  monthlySubscription: number; // e.g. 4000, 10000
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  monthlyDueDate: number; // day of month, e.g. 5, 10
  regRefNumber: string; // e.g. "DR/CF/VSP/2026/01"
  status: 'Active' | 'Upcoming' | 'Completed';
  remarks?: string;
  tickets: ChitTicket[];
}

// Helper to generate a range of tickets with pre-allocated members
const generateTickets = (
  total: number,
  prefix: string,
  allocatedMap: { [ticketNum: string]: { customerId: string; customerName: string; phone: string; isPrized?: boolean; date?: string } }
): ChitTicket[] => {
  const tickets: ChitTicket[] = [];
  for (let i = 1; i <= total; i++) {
    const numStr = String(i).padStart(2, '0');
    const ticketNumber = `${prefix}-${numStr}`;
    const allocation = allocatedMap[ticketNumber] || allocatedMap[String(i)] || allocatedMap[numStr];

    if (allocation) {
      tickets.push({
        ticketNumber,
        customerId: allocation.customerId,
        customerName: allocation.customerName,
        customerPhone: allocation.phone,
        assignedDate: allocation.date || '2026-11-01',
        status: 'Allocated',
        isPrized: allocation.isPrized || false,
      });
    } else {
      tickets.push({
        ticketNumber,
        status: 'Available',
      });
    }
  }
  return tickets;
};

// Initial Seed Data matching customer records and prompt examples
export const MOCK_CHIT_GROUPS_DETAILED: ChitGroup[] = [
  {
    id: 'GRP-001',
    groupCode: 'SK-001',
    chitValue: 200000,
    durationMonths: 50,
    totalTickets: 50,
    monthlySubscription: 4000,
    startDate: '2026-01-10',
    endDate: '2030-02-10',
    monthlyDueDate: 10,
    regRefNumber: 'DR/CF/VSP/2026/01',
    status: 'Active',
    remarks: 'Small business monthly savings group. Highly regular payments.',
    tickets: generateTickets(50, 'TK', {
      'TK-01': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-02': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-03': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-04': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-05': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-06': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-07': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-08': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-09': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-10': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
      // Allocate up to 42 tickets as in user's example
      ...Array.from({ length: 32 }, (_, idx) => {
        const tNum = `TK-${String(idx + 11).padStart(2, '0')}`;
        return {
          [tNum]: {
            customerId: `CUST-${String((idx % 10) + 1).padStart(3, '0')}`,
            customerName: `Member ${idx + 11}`,
            phone: `98480${String(10000 + idx)}`,
            isPrized: idx === 2 || idx === 5,
          },
        };
      }).reduce((acc, cur) => ({ ...acc, ...cur }), {}),
    }),
  },
  {
    id: 'GRP-002',
    groupCode: 'SKC-5L-50M',
    chitValue: 500000,
    durationMonths: 50,
    totalTickets: 50,
    monthlySubscription: 10000,
    startDate: '2026-06-05',
    endDate: '2030-07-05',
    monthlyDueDate: 5,
    regRefNumber: 'DR/CF/VSP/2026/04',
    status: 'Active',
    remarks: 'Prime 5 Lakhs commercial chit group. Visakhapatnam Main Branch.',
    tickets: generateTickets(50, 'TK', {
      'TK-14': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-16': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-33': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-11': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-01': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-02': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-03': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-04': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-05': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-06': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
      'TK-07': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-08': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-09': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-10': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-12': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-13': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-15': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-17': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-18': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-19': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
      'TK-20': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-21': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-22': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-23': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-24': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-25': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-26': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-27': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-28': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-29': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
      'TK-30': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-31': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-32': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-34': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-35': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
    }),
  },
  {
    id: 'GRP-003',
    groupCode: 'SKC-10L-40M',
    chitValue: 1000000,
    durationMonths: 40,
    totalTickets: 40,
    monthlySubscription: 25000,
    startDate: '2026-03-15',
    endDate: '2029-06-15',
    monthlyDueDate: 15,
    regRefNumber: 'DR/CF/VSP/2026/08',
    status: 'Active',
    remarks: 'High value group for salaried executives and corporate contractors.',
    tickets: generateTickets(40, 'TK', {
      'TK-08': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-05': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-07': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567', isPrized: true },
      'TK-01': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-02': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-03': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-04': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-06': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-09': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-10': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-11': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-12': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-13': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-14': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-15': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-16': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-17': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-18': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-19': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-20': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-21': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-22': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-23': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-24': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-25': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-26': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-27': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-28': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
    }),
  },
  {
    id: 'GRP-004',
    groupCode: 'SKC-25L-50M',
    chitValue: 2500000,
    durationMonths: 50,
    totalTickets: 50,
    monthlySubscription: 50000,
    startDate: '2026-08-01',
    endDate: '2030-09-01',
    monthlyDueDate: 1,
    regRefNumber: 'DR/CF/VSP/2026/12',
    status: 'Active',
    remarks: 'Premium ₹25 Lakhs group for wholesale merchants & builders.',
    tickets: generateTickets(50, 'TK', {
      'TK-01': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-03': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-02': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-04': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-05': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-06': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-07': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-08': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-09': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-10': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
      'TK-11': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-12': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-13': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-14': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-15': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
    }),
  },
  {
    id: 'GRP-005',
    groupCode: 'SKC-2L-25M',
    chitValue: 200000,
    durationMonths: 25,
    totalTickets: 25,
    monthlySubscription: 8000,
    startDate: '2025-10-10',
    endDate: '2027-10-10',
    monthlyDueDate: 10,
    regRefNumber: 'DR/CF/VSP/2025/19',
    status: 'Active',
    remarks: 'Short duration fast-turnaround business group.',
    tickets: generateTickets(25, 'TK', {
      'TK-22': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-10': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-01': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-02': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-03': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-04': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-05': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-06': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-07': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-08': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
      'TK-09': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-11': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-12': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
      'TK-13': { customerId: 'CUST-004', customerName: 'V. Lakshmi Prasanna', phone: '9989012398' },
      'TK-14': { customerId: 'CUST-005', customerName: 'Ch. Appala Naidu', phone: '9849187654' },
      'TK-15': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-16': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-17': { customerId: 'CUST-008', customerName: 'Y. Jagadeesh Kumar', phone: '9701234567' },
      'TK-18': { customerId: 'CUST-009', customerName: 'T. Rama Rao', phone: '9848123456' },
      'TK-19': { customerId: 'CUST-010', customerName: 'S. Krishna Murthy', phone: '9440234567' },
    }),
  },
  {
    id: 'GRP-006',
    groupCode: 'SKC-50L-50M',
    chitValue: 5000000,
    durationMonths: 50,
    totalTickets: 50,
    monthlySubscription: 100000,
    startDate: '2026-12-01',
    endDate: '2031-01-01',
    monthlyDueDate: 1,
    regRefNumber: 'DR/CF/VSP/2026/22',
    status: 'Upcoming',
    remarks: 'Mega super-chit scheme commencing December 2026. Enrolling subscribers.',
    tickets: generateTickets(50, 'TK', {
      'TK-01': { customerId: 'CUST-006', customerName: 'D. Srinivas Rao', phone: '9490123456' },
      'TK-02': { customerId: 'CUST-007', customerName: 'A. Subba Reddy', phone: '9885566778' },
      'TK-03': { customerId: 'CUST-001', customerName: 'M. Ramesh Kumar', phone: '9848022341' },
      'TK-04': { customerId: 'CUST-002', customerName: 'K. Venkata Rao', phone: '9440155672' },
      'TK-05': { customerId: 'CUST-003', customerName: 'B. Sitarama Raju', phone: '9866344219' },
    }),
  },
  {
    id: 'GRP-007',
    groupCode: 'SKC-1L-20M',
    chitValue: 100000,
    durationMonths: 20,
    totalTickets: 20,
    monthlySubscription: 5000,
    startDate: '2024-11-01',
    endDate: '2026-06-01',
    monthlyDueDate: 1,
    regRefNumber: 'DR/CF/VSP/2024/05',
    status: 'Completed',
    remarks: 'Successfully completed scheme. All subscriber prize amounts paid out and audited.',
    tickets: generateTickets(20, 'TK', {
      ...Array.from({ length: 20 }, (_, idx) => {
        const tNum = `TK-${String(idx + 1).padStart(2, '0')}`;
        return {
          [tNum]: {
            customerId: `CUST-${String((idx % 10) + 1).padStart(3, '0')}`,
            customerName: `Member ${idx + 1}`,
            phone: `98480${String(20000 + idx)}`,
            isPrized: true,
          },
        };
      }).reduce((acc, cur) => ({ ...acc, ...cur }), {}),
    }),
  },
];
