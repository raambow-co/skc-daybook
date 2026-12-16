import React from 'react';
import { X, Printer } from 'lucide-react';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency } from '@/utils/formatters';
import { useAccounting } from '@/context/AccountingContext';

interface BankRow extends Transaction {
  sNo: number;
  runningBankBalance: number;
}

interface PrintBankBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  dateLabel: string;
  accountLabel: string;
  rows: BankRow[];
  openingBank: number;
  totalReceipts: number;
  totalPayments: number;
  closingBank: number;
}

export const PrintBankBookModal: React.FC<PrintBankBookModalProps> = ({
  isOpen,
  onClose,
  dateLabel,
  accountLabel,
  rows,
  openingBank,
  totalReceipts,
  totalPayments,
  closingBank,
}) => {
  const { companySettings } = useAccounting();

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden">
        {/* Modal Controls (Hidden in Print) */}
        <div className="no-print shrink-0 flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-slate-700" />
            <span className="text-xs font-bold text-slate-800">
              Print Official Bank Book Statement &bull; {dateLabel}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Bank Book</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
              title="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Bank Book Content */}
        <div className="printable-bankbook flex-1 overflow-y-auto p-6 bg-white text-slate-900 text-xs">
          {/* Company Header */}
          <div className="text-center border-b-2 border-slate-800 pb-3">
            <div className="text-xs font-bold tracking-widest text-slate-500 uppercase">
              Bank Reconciliation & Account Ledger &bull; Bank Book
            </div>
            <h1 className="text-lg font-black text-slate-950 uppercase tracking-tight mt-0.5">
              {companySettings.companyName}
            </h1>
            <p className="text-[10px] text-slate-600 font-medium">
              CR No: {companySettings.chitLicenseNumber} &bull; CIN: {companySettings.regNumber} &bull; {companySettings.branch}
            </p>
            <p className="text-[10px] text-slate-600 font-mono font-semibold mt-0.5">
              GSTIN: {companySettings.gstin} &bull; Company PAN: {companySettings.companyPan}
            </p>
            <div className="inline-block mt-1.5 rounded bg-slate-900 px-3 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
              BANK STATEMENT: {accountLabel} &bull; {dateLabel}
            </div>
          </div>

          {/* Opening & Closing Balance Summary */}
          <div className="mt-4 grid grid-cols-4 gap-3 bg-slate-50 p-3 rounded border border-slate-300 text-xs text-center font-mono">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block font-sans">Opening Bank Balance</span>
              <span className="text-sm font-bold text-slate-900">{formatIndianCurrency(openingBank)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block font-sans">Total Bank Receipts</span>
              <span className="text-sm font-bold text-emerald-800">+ {formatIndianCurrency(totalReceipts)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block font-sans">Total Bank Payments</span>
              <span className="text-sm font-bold text-rose-800">- {formatIndianCurrency(totalPayments)}</span>
            </div>
            <div className="bg-white rounded border border-slate-300 py-1">
              <span className="text-[10px] font-bold uppercase text-slate-700 block font-sans">Closing Bank Balance</span>
              <span className="text-sm font-black text-indigo-950">{formatIndianCurrency(closingBank)}</span>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-[10px] font-bold uppercase border-b border-slate-300 text-slate-700">
                  <th className="py-2 px-2 border-r border-slate-300 w-10 text-center">S.N.</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-16">Time</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-24">Voucher #</th>
                  <th className="py-2 px-2 border-r border-slate-300">Customer / Payee / Particulars</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-28">Bank Account</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-20 text-center">Mode</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-28">Ref / UTR #</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-24 text-right">In (₹)</th>
                  <th className="py-2 px-2 border-r border-slate-300 w-24 text-right">Out (₹)</th>
                  <th className="py-2 px-2 text-right w-28">Bank Bal. (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {/* Opening Balance Line */}
                <tr className="bg-slate-50/70 font-semibold text-slate-600">
                  <td className="py-1.5 px-2 border-r border-slate-300 text-center font-mono">-</td>
                  <td className="py-1.5 px-2 border-r border-slate-300 font-mono text-[10px]">09:00 AM</td>
                  <td className="py-1.5 px-2 border-r border-slate-300 font-mono text-[10px]">-</td>
                  <td colSpan={4} className="py-1.5 px-2 border-r border-slate-300 italic font-bold text-slate-800">
                    Opening Bank Balance (Brought Forward)
                  </td>
                  <td className="py-1.5 px-2 border-r border-slate-300 text-right font-mono text-slate-400">-</td>
                  <td className="py-1.5 px-2 border-r border-slate-300 text-right font-mono text-slate-400">-</td>
                  <td className="py-1.5 px-2 text-right font-mono font-bold text-slate-900">{formatIndianCurrency(openingBank)}</td>
                </tr>

                {rows.map((row) => {
                  const vchNo = row.receiptNumber || row.voucherNumber || row.id;
                  const isCredit =
                    row.type === 'RECEIPT' || row.type === 'CONTRA_DEPOSIT';
                  const isDebit =
                    row.type === 'PAYMENT' || row.type === 'CONTRA_WITHDRAWAL';

                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-1.5 px-2 border-r border-slate-300 text-center font-mono">{row.sNo}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono text-[10px] whitespace-nowrap">{row.time}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono text-[10px] font-bold text-slate-800">{vchNo}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300">
                        <span className="font-bold text-slate-900">{row.customerName}</span>
                        <span className="text-slate-500 ml-1.5 text-[10px] font-normal">({row.particulars})</span>
                      </td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono text-[10px]">
                        {row.bankAccountName || 'Main Bank A/c'}
                      </td>
                      <td className="py-1.5 px-2 border-r border-slate-300 text-center text-[10px] font-semibold">{row.paymentMode}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono text-[10px] truncate max-w-xs">{row.refNumber || '-'}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 text-right font-mono font-bold text-emerald-800">
                        {isCredit ? `+ ${formatIndianCurrency(row.moneyIn)}` : '-'}
                      </td>
                      <td className="py-1.5 px-2 border-r border-slate-300 text-right font-mono font-bold text-rose-800">
                        {isDebit ? `- ${formatIndianCurrency(row.moneyOut)}` : '-'}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold text-slate-900">
                        {formatIndianCurrency(row.runningBankBalance)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-800 bg-slate-100 font-bold text-slate-900">
                  <td colSpan={7} className="py-2 px-2 text-right uppercase border-r border-slate-300">Daily Bank Totals & Closing Balance:</td>
                  <td className="py-2 px-2 text-right font-mono text-emerald-800 border-r border-slate-300">
                    + {formatIndianCurrency(totalReceipts)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono text-rose-800 border-r border-slate-300">
                    - {formatIndianCurrency(totalPayments)}
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-black text-indigo-950">
                    {formatIndianCurrency(closingBank)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Signatures */}
          <div className="mt-10 grid grid-cols-3 gap-6 pt-6 text-center text-xs">
            <div>
              <div className="h-0.5 w-full bg-slate-400 mb-1"></div>
              <span className="font-semibold text-slate-800">Accounts Executive</span>
              <p className="text-[10px] text-slate-400">BRS Reconciled</p>
            </div>
            <div>
              <div className="h-0.5 w-full bg-slate-400 mb-1"></div>
              <span className="font-semibold text-slate-800">Internal Auditor</span>
              <p className="text-[10px] text-slate-400">Vouchers Cleared</p>
            </div>
            <div>
              <div className="h-0.5 w-full bg-slate-800 mb-1"></div>
              <span className="font-bold text-slate-900">Authorized Bank Signatory</span>
              <p className="text-[10px] text-slate-400">Statement Verified</p>
            </div>
          </div>
        </div>

        {/* Print Styles */}
        <style dangerouslySetInnerHTML={{
          __html: `
            @media print {
              body * {
                visibility: hidden;
              }
              .no-print {
                display: none !important;
              }
              .printable-bankbook, .printable-bankbook * {
                visibility: visible;
              }
              .printable-bankbook {
                position: fixed;
                left: 0;
                top: 0;
                width: 100%;
                margin: 0;
                padding: 15px;
                border: none !important;
                box-shadow: none !important;
              }
            }
          `
        }} />
      </div>
    </div>
  );
};

