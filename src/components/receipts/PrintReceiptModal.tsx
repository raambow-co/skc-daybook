import React, { useState } from 'react';
import { X, Printer, Edit2, Trash2 } from 'lucide-react';
import { Transaction } from '@/data/mockAccountingData';
import { formatIndianCurrency, formatDateToIndian, getTodayISO } from '@/utils/formatters';
import { numberToIndianWords } from '@/utils/numberToWords';
import { useAccounting } from '@/context/AccountingContext';
import { EditTransactionModal } from '@/components/common/EditTransactionModal';
import { DeleteTransactionModal } from '@/components/common/DeleteTransactionModal';

interface PrintReceiptModalProps {
  receipt: Transaction | null;
  onClose: () => void;
}

export const PrintReceiptModal: React.FC<PrintReceiptModalProps> = ({
  receipt,
  onClose,
}) => {
  const { companySettings, financialSettings, activeRole } = useAccounting();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!receipt) return null;

  const canDelete = activeRole === 'Admin' || receipt.date === getTodayISO();

  const handlePrint = () => {
    window.print();
  };

  const receiptNo = receipt.receiptNumber || receipt.id;
  const amountWords = numberToIndianWords(receipt.moneyIn);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden my-6">
        {/* Modal Controls (Hidden in Print) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-slate-700" />
            <span className="text-xs font-bold text-slate-800">
              Receipt Voucher Preview: {receiptNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-all cursor-pointer"
              title="Edit Receipt"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={() => setIsDeleting(true)}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                title="Delete Receipt"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition-all"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Slip</span>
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

        {/* Printable Official Receipt Body */}
        <div className="printable-receipt p-6 bg-white text-slate-900 text-xs">
          {/* Company Statutory Header */}
          <div className="text-center border-b-2 border-slate-800 pb-3">
            <div className="text-xs font-bold tracking-widest text-slate-500 uppercase">
              Registered Under Chit Funds Act, 1982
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
            <div className="inline-block mt-1.5 rounded bg-slate-900 px-3 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
              OFFICIAL CASH / MONEY RECEIPT
            </div>
          </div>

          {/* Meta Info: Receipt No & Date */}
          <div className="mt-4 flex items-center justify-between border-b border-dashed border-slate-300 pb-2.5 text-xs font-mono">
            <div>
              <span className="text-slate-500">Receipt No: </span>
              <span className="font-bold text-slate-900">{receiptNo}</span>
            </div>
            <div>
              <span className="text-slate-500">Date: </span>
              <span className="font-bold text-slate-900">{formatDateToIndian(receipt.date)}</span>
              <span className="text-slate-400 ml-1.5">({receipt.time})</span>
            </div>
          </div>

          {/* Customer & Chit Scheme Grid */}
          <div className="mt-3 grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded border border-slate-200">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Subscriber / Customer Name:
              </span>
              <span className="text-sm font-bold text-slate-900">
                {receipt.customerName}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Chit Group & Ticket No:
              </span>
              <span className="text-xs font-mono font-bold text-slate-800">
                {receipt.chitGroup} &bull; {receipt.ticketNumber || '-'}
              </span>
            </div>

            <div className="col-span-2 border-t border-slate-200/80 pt-2">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Payment Particulars:
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {receipt.particulars}
              </span>
            </div>
          </div>

          {/* Financial Amount Box */}
          <div className="mt-4 rounded-lg border-2 border-slate-800 p-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-600 uppercase">
                  Received Sum of:
                </span>
                <div className="mt-0.5 text-sm font-bold text-slate-900 italic">
                  {amountWords}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block uppercase">Amount Received</span>
                <span className="text-lg font-black font-mono text-emerald-800">
                  {formatIndianCurrency(receipt.moneyIn)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Mode & Reference */}
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-2">
            <div>
              <span className="text-slate-400">Payment Mode: </span>
              <span className="font-bold text-slate-800">{receipt.paymentMode}</span>
              {receipt.refNumber && (
                <span className="ml-2 font-mono text-slate-700">
                  (Ref: {receipt.refNumber})
                </span>
              )}
            </div>
            {receipt.remarks && (
              <div className="text-slate-500 italic">
                Note: {receipt.remarks}
              </div>
            )}
          </div>

          {/* Signatures & Footer */}
          <div className="mt-8 flex items-end justify-between pt-4">
            <div className="text-center">
              <div className="text-[11px] text-slate-400 mb-6">Customer Signature</div>
              <div className="h-0.5 w-28 bg-slate-300"></div>
            </div>

            <div className="text-center">
              <div className="text-[11px] font-semibold text-slate-700 mb-1">
                {receipt.recordedBy}
              </div>
              <div className="text-[10px] text-slate-500">{financialSettings.authorizedSignatoryTitle}</div>
              <div className="h-0.5 w-36 bg-slate-800 mt-1"></div>
            </div>
          </div>

          <div className="mt-6 text-center text-[9px] text-slate-400 border-t border-slate-100 pt-2">
            * This is a computer generated receipt voucher. Subject to realization of Cheque / Online Transfer.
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
              .printable-receipt, .printable-receipt * {
                visibility: visible;
              }
              .printable-receipt {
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
        transaction={isEditing ? receipt : null}
        onClose={() => setIsEditing(false)}
        onSaved={() => onClose()}
      />
      <DeleteTransactionModal
        transaction={isDeleting ? receipt : null}
        onClose={() => setIsDeleting(false)}
        onDeleted={() => onClose()}
      />
    </div>
  );
};
