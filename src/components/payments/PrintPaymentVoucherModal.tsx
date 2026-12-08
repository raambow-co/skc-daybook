import React, { useState } from 'react';
import { X, Printer, Edit2, Trash2 } from 'lucide-react';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO } from '@/utils/formatters';
import { numberToIndianWords } from '@/utils/numberToWords';
import { useAccounting } from '@/context/AccountingContext';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';

interface PrintPaymentVoucherModalProps {
  payment: Transaction | null;
  onClose: () => void;
}

export const PrintPaymentVoucherModal: React.FC<PrintPaymentVoucherModalProps> = ({
  payment,
  onClose,
}) => {
  const { companySettings, activeRole } = useAccounting();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!payment) return null;

  const canDelete = activeRole === 'Admin' || payment.date === getTodayISO();

  const handlePrint = () => {
    window.print();
  };

  const voucherNo = payment.voucherNumber || payment.id;
  const amountWords = numberToIndianWords(payment.moneyOut);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden my-6">
        {/* Modal Controls (Hidden in Print) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-slate-700" />
            <span className="text-xs font-bold text-slate-800">
              Payment Voucher Preview: {voucherNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-all cursor-pointer"
              title="Edit Payment"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={() => setIsDeleting(true)}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                title="Delete Payment"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-800 transition-all"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Voucher</span>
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

        {/* Printable Official Payment Voucher Body */}
        <div className="printable-voucher p-6 bg-white text-slate-900 text-xs">
          {/* Company Statutory Header */}
          <div className="text-center border-b-2 border-slate-800 pb-3">
            <div className="text-xs font-bold tracking-widest text-slate-500 uppercase">
              Financial Accounting & Disbursement Register
            </div>
            <h1 className="text-lg font-black text-slate-950 uppercase tracking-tight mt-0.5">
              {companySettings.companyName}
            </h1>
            <p className="text-[10px] text-slate-600 font-medium">
              CR No: {companySettings.chitLicenseNumber} &bull; CIN: {companySettings.regNumber} &bull; GSTIN: {companySettings.gstin} &bull; PAN: {companySettings.companyPan}
            </p>
            <p className="text-[10px] text-slate-500">
              {companySettings.address} &bull; Ph: {companySettings.phone}
            </p>
            <div className="inline-block mt-1.5 rounded bg-rose-800 px-3 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
              PAYMENT / DEBIT VOUCHER
            </div>
          </div>

          {/* Meta Info: Voucher No & Date */}
          <div className="mt-4 flex items-center justify-between border-b border-dashed border-slate-300 pb-2.5 text-xs font-mono">
            <div>
              <span className="text-slate-500">Voucher No: </span>
              <span className="font-bold text-rose-800">{voucherNo}</span>
            </div>
            <div>
              <span className="text-slate-500">Date: </span>
              <span className="font-bold text-slate-900">{formatDateToIndian(payment.date)}</span>
              <span className="text-slate-400 ml-1.5">({payment.time})</span>
            </div>
          </div>

          {/* Payee & Expense Details */}
          <div className="mt-3 grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded border border-slate-200">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Paid To (Beneficiary):
              </span>
              <span className="text-sm font-bold text-slate-900">
                {payment.customerName}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Expense Account / Head:
              </span>
              <span className="text-xs font-bold text-slate-800">
                {payment.category || 'Office Expenses'}
              </span>
            </div>

            <div className="col-span-2 border-t border-slate-200/80 pt-2">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Particulars / Narrative:
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {payment.particulars}
              </span>
            </div>
          </div>

          {/* Financial Amount Box */}
          <div className="mt-4 rounded-lg border-2 border-slate-800 p-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-600 uppercase">
                  Debit Sum of:
                </span>
                <div className="mt-0.5 text-sm font-bold text-slate-900 italic">
                  {amountWords}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block uppercase">Amount Paid</span>
                <span className="text-lg font-black font-mono text-rose-800">
                  {formatIndianCurrency(payment.moneyOut)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Mode & Reference */}
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-2">
            <div>
              <span className="text-slate-400">Disbursement Mode: </span>
              <span className="font-bold text-slate-800">{payment.paymentMode}</span>
              {payment.refNumber && (
                <span className="ml-2 font-mono text-slate-700">
                  (Ref: {payment.refNumber})
                </span>
              )}
            </div>
            {payment.remarks && (
              <div className="text-slate-500 italic">
                Ref/Bill: {payment.remarks}
              </div>
            )}
          </div>

          {/* Signatures Grid */}
          <div className="mt-8 grid grid-cols-3 gap-4 pt-4 text-center">
            <div>
              <div className="text-[11px] font-semibold text-slate-700 mb-6">
                {payment.recordedBy}
              </div>
              <div className="h-0.5 w-full bg-slate-400 mb-1"></div>
              <span className="text-[10px] text-slate-500">Prepared By</span>
            </div>

            <div>
              <div className="text-[11px] text-slate-400 mb-6">Accounts Dept.</div>
              <div className="h-0.5 w-full bg-slate-400 mb-1"></div>
              <span className="text-[10px] text-slate-500">Verified By</span>
            </div>

            <div>
              <div className="text-[11px] text-slate-400 mb-6">Receiver Signature</div>
              <div className="h-0.5 w-full bg-slate-800 mb-1"></div>
              <span className="text-[10px] text-slate-700 font-bold">Passed For Payment</span>
            </div>
          </div>

          <div className="mt-6 text-center text-[9px] text-slate-400 border-t border-slate-100 pt-2">
            * Official company debit voucher. Preserved permanently in Day Book archives.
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
              .printable-voucher, .printable-voucher * {
                visibility: visible;
              }
              .printable-voucher {
                position: fixed;
                left: 0;
                top: 0;
                width: 100%;
                margin: 0;
                padding: 20px;
                border: none !important;
                box-shadow: none !important;
              }
            }
          `
        }} />
      </div>
      <EditTransactionModal
        transaction={isEditing ? payment : null}
        onClose={() => setIsEditing(false)}
        onSaved={() => onClose()}
      />
      <DeleteTransactionModal
        transaction={isDeleting ? payment : null}
        onClose={() => setIsDeleting(false)}
        onDeleted={() => onClose()}
      />
    </div>
  );
};
