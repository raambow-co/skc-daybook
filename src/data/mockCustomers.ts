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
  branch?: 'Eluru' | 'Chintalapudi';
  subscriptions: CustomerSubscription[];
  remarks?: string;
  chitGroup?: string;
  ticketNumber?: string;
  monthlyInstallment?: number;
}

export type MockCustomer = Customer;

export const MOCK_CUSTOMERS: Customer[] = [];
