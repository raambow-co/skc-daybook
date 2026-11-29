import React, { useMemo } from 'react';
import {
  X,
  User,
  ShieldCheck,
  CreditCard,
  Printer,
  Plus,
  Edit2,
  Clock,
  Receipt,
  CheckCircle,
} from 'lucide-react';
import { Customer } from '@/data/mockCustomers';
import { useAccounting } from '@/context/AccountingContext';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';

interface CustomerProfileModalProps {
  customer: Customer | null;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
  onNewReceiptForCustomer: (customer: Customer) => void;
  onPrintStatement: (customer: Customer) => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  customer,
  onClose,
  onEdit,
  onNewReceiptForCustomer,
  onPrintStatement,
}) => {
  const { transactions, toggleCustomerStatus } = useAccounting();

  if (!customer) return null;

  // Filter all receipts for this customer (case-insensitive name match or ID match)
  const customerReceipts = useMemo(() => {
    const custName = customer.name.toLowerCase().trim();
    return transactions.filter(
      (t) =>
        t.type === 'RECEIPT' &&
        (t.customerName.toLowerCase().trim().includes(custName) ||
          custName.includes(t.customerName.toLowerCase().trim()))
    );
  }, [transactions, customer.name]);

  const totalAmountPaid = useMemo(() => {
    return customerReceipts.reduce((sum, r) => sum + r.moneyIn, 0);
  }, [customerReceipts]);

  const subscriptions = customer.subscriptions && customer.subscriptions.length > 0
    ? customer.subscriptions
    : [
        {
          chitGroup: customer.chitGroup || 'SKC-5L-50M',
          ticketNumber: customer.ticketNumber || 'TK-01',
          monthlyInstallment: customer.monthlyInstallment || 10000,
          status: 'Active' as const,
        },
      ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white font-bold text-base shadow-sm">
              {customer.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{customer.name}</h2>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                  {customer.id}
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    customer.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {customer.status}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    customer.kycStatus === 'Verified'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : customer.kycStatus === 'Pending Document'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  KYC: {customer.kycStatus}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                S/o, D/o, W/o <span className="font-medium text-slate-700">{customer.fatherOrSpouseName}</span> &bull;
                Registered on {formatDateToIndian(customer.registrationDate)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNewReceiptForCustomer(customer)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>+ New Receipt</span>
            </button>
            <button
              onClick={() => onPrintStatement(customer)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-4 w-4 text-slate-500" />
              <span>Print Statement</span>
            </button>
            <button
              onClick={() => onEdit(customer)}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Edit2 className="h-3.5 w-3.5 text-slate-500" />
              <span>Edit</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors ml-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs bg-slate-50/50">
          {/* Quick Financial Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5 shadow-2xs">
              <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                Total Collections Paid
              </div>
              <div className="mt-1 text-lg font-mono font-bold text-emerald-700">
                {formatIndianCurrency(totalAmountPaid)}
              </div>
              <div className="text-[10px] text-emerald-600 mt-0.5 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                <span>Across {customerReceipts.length} receipt voucher(s)</span>
              </div>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3.5 shadow-2xs">
              <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">
                Active Chit Tickets
              </div>
              <div className="mt-1 text-lg font-mono font-bold text-blue-700">
                {subscriptions.length} Ticket{subscriptions.length > 1 ? 's' : ''}
              </div>
              <div className="text-[10px] text-blue-600 mt-0.5 truncate">
                {subscriptions.map((s) => s.chitGroup).join(', ')}
              </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 shadow-2xs">
              <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                Outstanding Installments
              </div>
              <div className="mt-1 text-xs font-mono font-bold text-amber-700 bg-amber-100/70 px-2 py-1 rounded inline-block">
                Schedule Pending
              </div>
              <div className="text-[10px] text-amber-600 mt-1">Brick 1.9 Auction Scheduler</div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Account Status Control
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="font-bold text-slate-800">{customer.status}</span>
                <button
                  onClick={() => toggleCustomerStatus(customer.id)}
                  type="button"
                  className="rounded border border-slate-300 bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
                >
                  {customer.status === 'Active' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Soft toggle (no data loss)</div>
            </div>
          </div>

          {/* Grid: Details & Subscriptions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Contact & Personal Information Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider">
                <User className="h-4 w-4 text-blue-600" />
                <span>Contact & Residential Address</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Primary Mobile:</span>
                  <span className="font-mono font-bold text-slate-900">+91 {customer.phone}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Alternative Phone:</span>
                  <span className="font-mono text-slate-700">
                    {customer.altPhone ? `+91 ${customer.altPhone}` : '—'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Email Address:</span>
                  <span className="text-slate-800 font-medium">{customer.email || '—'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Residential Address:</span>
                  <span className="text-slate-800">
                    {customer.address}, {customer.city}, {customer.district} - {customer.pinCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Village / City:</span>
                  <span className="text-slate-800 font-medium">{customer.city}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">District:</span>
                  <span className="text-slate-800 font-medium">{customer.district}</span>
                </div>
              </div>
            </div>

            {/* Nominee & KYC Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <span>Nominee Particulars & Office Remarks</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Nominee Name:</span>
                  <span className="font-bold text-slate-900">{customer.nomineeName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Relationship:</span>
                  <span className="text-slate-800 font-medium">{customer.nomineeRelation}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Nominee Mobile:</span>
                  <span className="font-mono text-slate-700">
                    {customer.nomineePhone ? `+91 ${customer.nomineePhone}` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">KYC Verification:</span>
                  <span className="font-bold text-emerald-700">{customer.kycStatus}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-100">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Office Remarks / Notes:</span>
                  <p className="text-slate-600 italic mt-0.5">
                    {customer.remarks || 'No internal remarks noted for this subscriber.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Associated Chit Subscriptions */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-xs uppercase tracking-wider">
                <CreditCard className="h-4 w-4 text-blue-600" />
                <span>Subscribed Chit Schemes & Tickets</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {subscriptions.length} active allocation(s)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {subscriptions.map((sub, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-800">{sub.chitGroup}</span>
                      <span className="font-mono text-xs font-bold text-slate-700 bg-white border border-slate-300 px-1.5 py-0.5 rounded">
                        {sub.ticketNumber}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Status: <span className="font-semibold text-emerald-700">{sub.status}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Monthly Due</div>
                    <div className="font-mono font-bold text-sm text-slate-900">
                      ₹ {sub.monthlyInstallment.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment History Ledger Table */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-xs uppercase tracking-wider">
                <Receipt className="h-4 w-4 text-blue-600" />
                <span>Subscriber Payment History (Receipts)</span>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Total: {formatIndianCurrency(totalAmountPaid)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Receipt No</th>
                    <th className="py-2.5 px-3">Chit Group / Ticket</th>
                    <th className="py-2.5 px-3">Particulars</th>
                    <th className="py-2.5 px-3">Payment Mode</th>
                    <th className="py-2.5 px-3">Ref / UTR #</th>
                    <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                    <th className="py-2.5 px-3">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {customerReceipts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                        No payment receipts recorded for this customer yet.
                      </td>
                    </tr>
                  ) : (
                    customerReceipts.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="font-mono font-medium text-slate-900">{formatDateToIndian(r.date)}</div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                            <Clock className="h-2.5 w-2.5" />
                            {r.time}
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                          {r.receiptNumber || r.id}
                        </td>
                        <td className="py-2 px-3 font-mono whitespace-nowrap">
                          <span className="font-bold text-slate-800">{r.chitGroup}</span>
                          <span className="text-slate-500 ml-1">({r.ticketNumber || '-'})</span>
                        </td>
                        <td className="py-2 px-3 text-slate-700 max-w-xs truncate">{r.particulars}</td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {r.paymentMode}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {r.refNumber || '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                          {formatIndianCurrency(r.moneyIn)}
                        </td>
                        <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{r.recordedBy}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
