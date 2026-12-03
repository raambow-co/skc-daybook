export interface ChitTicket {
  ticketNumber: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  assignedDate?: string;
  status: 'Allocated' | 'Available';
  isPrized?: boolean;
  prizedMonth?: number;
  remarks?: string;
}

export interface ChitGroup {
  id: string;
  groupCode: string;
  chitValue: number;
  durationMonths: number;
  totalTickets: number;
  monthlySubscription: number;
  startDate: string;
  endDate: string;
  monthlyDueDate: number;
  regRefNumber: string;
  status: 'Active' | 'Upcoming' | 'Completed';
  branch?: 'Eluru' | 'Chintalapudi';
  remarks?: string;
  tickets: ChitTicket[];
}

export const MOCK_CHIT_GROUPS_DETAILED: ChitGroup[] = [];
