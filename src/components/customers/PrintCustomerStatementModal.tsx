import React from 'react';
import { X, Printer, Building2 } from 'lucide-react';
import { Customer } from '@/data/mockCustomers';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO } from '@/utils/formatters';
import { numberToIndianWords } from '@/utils/numberToWords';
import { useAccounting } from '@/context/AccountingContext';

interface PrintCustomerStatementModalProps {
  customer: Customer | null;
  customerTransactions: Transaction[];
  onClose: () => void;
}

export const PrintCustomerStatementModal: React.FC<PrintCustomerStatementModalProps> = ({
  customer,
  customerTransactions,
  onClose,
}) => {
  const { companySettings } = useAccounting();

  if (!customer) return null;

  // Filter only RECEIPT transactions and sort chronologically ascending
  const receipts = customerTransactions
    .filter((t) => t.type === 'RECEIPT')
    .sort((a, b) => {
      const dateA = new Date(`${a.date} ${a.time || '12:00 AM'}`).getTime();
      const dateB = new Date(`${b.date} ${b.time || '12:00 AM'}`).getTime();
      return dateA - dateB;
    });

  const totalPaid = receipts.reduce((sum, r) => sum + r.moneyIn, 0);

  const handlePrint = () => {
    window.print();
  };

  let runningTotal = 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Print Subscriber Passbook Statement &bull; {customer.name} ({customer.id})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Print Statement</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Statement Sheet - Scrollable for preview */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-100 flex justify-center">
          <div className="print-area w-full max-w-3xl bg-white p-8 border border-slate-300 shadow-sm rounded-lg text-slate-900 font-sans text-xs">
            {/* Company Letterhead */}
            <div className="border-b-2 border-slate-900 pb-4 text-center">
              <div className="flex justify-center items-center gap-2 mb-1">
                <Building2 className="h-6 w-6 text-slate-900" />
                <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                  {companySettings.companyName}
                </h1>
              </div>
              <p className="text-[11px] font-semibold text-slate-600 tracking-wide">
                Govt. Regd. No: {companySettings.regNumber} &bull; Chit Fund License: {companySettings.chitLicenseNumber} &bull; GSTIN: {companySettings.gstin} &bull; PAN: {companySettings.companyPan}
              </p>
              <p className="text-[11px] text-slate-500">
                {companySettings.address}
              </p>
              <p className="text-[10px] text-slate-500">
                Phone: {companySettings.phone} &bull; Email: {companySettings.email}
              </p>
              <div className="mt-3 inline-block bg-slate-900 text-white px-4 py-1 text-[11px] font-bold uppercase tracking-wider rounded">
                Subscriber Passbook & Payment Ledger Statement
              </div>
            </div>

            {/* Subscriber & Statement Meta Information */}
            <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
              <div className="space-y-1">
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Subscriber Name:</span>{' '}
                  <span className="font-bold text-slate-900 text-sm">{customer.name}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Father / Spouse:</span>{' '}
                  <span className="font-medium text-slate-800">{customer.fatherOrSpouseName}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Residential Address:</span>{' '}
                  <span className="text-slate-700">
                    {customer.address}, {customer.city}, {customer.district} - {customer.pinCode}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Mobile Number:</span>{' '}
                  <span className="font-mono font-medium text-slate-900">+91 {customer.phone}</span>
                </div>
              </div>

              <div className="space-y-1 text-right">
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Subscriber ID:</span>{' '}
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                    {customer.id}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Registration Date:</span>{' '}
                  <span className="font-medium text-slate-800">{formatDateToIndian(customer.registrationDate)}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Active Chit Scheme:</span>{' '}
                  <span className="font-bold font-mono text-blue-800">
                    {customer.subscriptions && customer.subscriptions.length > 0
                      ? customer.subscriptions.map((s) => `${s.chitGroup} (${s.ticketNumber})`).join(', ')
                      : `${customer.chitGroup || 'SKC-5L-50M'} (${customer.ticketNumber || 'TK-01'})`}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-500 text-[10px] uppercase">Statement As On:</span>{' '}
                  <span className="font-mono font-bold text-slate-900">{formatDateToIndian(getTodayISO())}</span>
                </div>
              </div>
            </div>

            {/* Passbook Ledger Table */}
            <div className="py-4">
              <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                Payment Transactions & Receipts Record
              </h4>
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    <th className="border border-slate-300 px-2.5 py-1.5 text-center font-bold w-10">S.No</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold w-24">Date</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold font-mono w-28">Receipt #</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold">Group / Ticket</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold">Particulars</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold w-20">Mode</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold text-right w-24">Credit (₹)</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 font-bold text-right w-28">Balance (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {receipts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="border border-slate-300 p-6 text-center text-slate-400 italic">
                        No receipts recorded yet for this subscriber.
                      </td>
                    </tr>
                  ) : (
                    receipts.map((r, idx) => {
                      runningTotal += r.moneyIn;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono">{idx + 1}</td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono">{formatDateToIndian(r.date)}</td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono font-bold text-blue-700">
                            {r.receiptNumber || r.id}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono">
                            {r.chitGroup} ({r.ticketNumber || '-'})
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                            {r.particulars}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">{r.paymentMode}</td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono font-bold text-right text-emerald-700">
                            {formatIndianCurrency(r.moneyIn)}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-mono font-bold text-right text-slate-900 bg-slate-50">
                            {formatIndianCurrency(runningTotal)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={6} className="border border-slate-300 px-3 py-2 text-right uppercase tracking-wider text-[11px]">
                      Total Collections Received to Date:
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-right font-mono text-emerald-800 text-xs">
                      {formatIndianCurrency(totalPaid)}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-right font-mono text-slate-900 text-xs">
                      {formatIndianCurrency(totalPaid)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Amount in words and Account Summary */}
            <div className="rounded border border-slate-300 bg-slate-50 p-3 my-3 space-y-1.5">
              <div className="flex items-start gap-2">
                <span className="font-bold text-slate-700 shrink-0">Total Received (in words):</span>
                <span className="font-bold text-slate-900 italic capitalize">
                  {numberToIndianWords(totalPaid)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="font-bold text-slate-600">KYC Status:</span>{' '}
                  <span className="font-semibold text-emerald-700">{customer.kycStatus}</span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="font-bold text-slate-600">Nominee:</span>{' '}
                  <span className="font-medium text-slate-800">
                    {customer.nomineeName} ({customer.nomineeRelation})
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">Installments Standing:</span>{' '}
                  <span className="font-mono text-amber-700 font-semibold bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                    Schedule Pending (Brick 1.9 Scheduler)
                  </span>
                </div>
              </div>
            </div>

            {/* Verification Notice */}
            <p className="text-[10px] text-slate-500 text-center italic mt-4">
              * This is a computer-generated official subscriber account passbook statement issued by Siva Kaveri Chits Pvt Ltd.
              Subscribers are advised to verify all receipt entries with their official digital or stamped payment slips.
            </p>

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-6 pt-16 text-center text-xs">
              <div>
                <div className="border-t border-slate-800 pt-1 font-semibold text-slate-800">
                  Subscriber / Representative
                </div>
                <div className="text-[10px] text-slate-400">Signature of Account Holder</div>
              </div>

              <div>
                <div className="border-t border-slate-800 pt-1 font-semibold text-slate-800">
                  S. Murthy (Cashier)
                </div>
                <div className="text-[10px] text-slate-400">Prepared & Verified By</div>
              </div>

              <div>
                <div className="border-t border-slate-800 pt-1 font-semibold text-slate-800">
                  Authorized Signatory
                </div>
                <div className="text-[10px] text-slate-400">For Siva Kaveri Chits Pvt Ltd</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
