import React from 'react';
import { X, Printer, Building2, Download, FileSpreadsheet } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GeneratedReport } from '@/utils/reportGenerators';
import { formatIndianCurrency } from '@/utils/formatters';
import { useAccounting } from '@/context/AccountingContext';

interface PrintReportModalProps {
  isOpen: boolean;
  report: GeneratedReport | null;
  onClose: () => void;
  onExportCSV?: () => void;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({ isOpen, report, onClose, onExportCSV }) => {
  const { companySettings } = useAccounting();

  if (!isOpen || !report) return null;

  const handlePrint = () => {
    window.print();
  };

  const toPdfSafeText = (str: string) => str.replace(/₹\s*/g, 'Rs. ');

  const isCurrencyColumn = (key: string) => {
    const k = key.toLowerCase();
    return (
      k.includes('amount') ||
      k.includes('paid') ||
      k.includes('cash') ||
      k.includes('due') ||
      k.includes('total') ||
      k.includes('chitvalue') ||
      k.includes('in') ||
      k.includes('out') ||
      k.includes('net') ||
      k.includes('opening') ||
      k.includes('closing') ||
      k.includes('balance')
    );
  };

  const handleDownloadPDF = () => {
    const orientation = report.columns.length > 7 ? 'landscape' : 'portrait';
    const pdf = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();

    // Header
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text(companySettings.companyName.toUpperCase(), pageWidth / 2, 14, { align: 'center' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(
      `Regd: ${companySettings.regNumber} | License: ${companySettings.chitLicenseNumber} | GSTIN: ${companySettings.gstin} | PAN: ${companySettings.companyPan}`,
      pageWidth / 2,
      19,
      { align: 'center' }
    );
    pdf.text(`${companySettings.address} | Ph: ${companySettings.phone}`, pageWidth / 2, 23, {
      align: 'center',
    });

    // Title
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(report.title.toUpperCase(), pageWidth / 2, 30, { align: 'center' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.text(`Period: ${report.periodText}`, 14, 36);
    pdf.text(`Generated: ${report.generatedAt}`, pageWidth - 14, 36, { align: 'right' });

    // Summary line
    const summaryText = report.summaryCards
      .map((c) => `${c.title}: ${toPdfSafeText(c.value)}`)
      .join('   |   ');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text(summaryText, 14, 42, { maxWidth: pageWidth - 28 });

    const head = [report.columns.map((c) => toPdfSafeText(c.label))];
    const body = report.rows.map((row) =>
      report.columns.map((col) => {
        const val = row[col.key];
        if (typeof val === 'number' && isCurrencyColumn(col.key)) {
          const formatted =
            col.key === 'netFlow'
              ? `${val >= 0 ? '+' : ''}${formatIndianCurrency(val)}`
              : formatIndianCurrency(val);
          return toPdfSafeText(formatted);
        }
        return toPdfSafeText(String(val ?? '-'));
      })
    );

    const foot =
      report.totalRow && report.rows.length > 0
        ? [
            report.columns.map((col, idx) => {
              if (idx === 0) return 'TOTAL';
              const totalVal = report.totalRow?.[col.key];
              if (totalVal === undefined) return '';
              if (typeof totalVal === 'number') {
                return toPdfSafeText(formatIndianCurrency(totalVal));
              }
              return toPdfSafeText(String(totalVal));
            }),
          ]
        : undefined;

    const columnStyles: Record<number, { halign: 'left' | 'center' | 'right' }> = {};
    report.columns.forEach((col, idx) => {
      if (col.align) columnStyles[idx] = { halign: col.align };
    });

    autoTable(pdf, {
      startY: 47,
      head,
      body,
      foot,
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [241, 245, 249], textColor: 15, fontStyle: 'bold' },
      columnStyles,
      margin: { left: 14, right: 14 },
    });

    const slug = report.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    pdf.save(`SKC_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Print & PDF Preview &bull; {report.title}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onExportCSV && (
              <button
                onClick={onExportCSV}
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <span>Download Excel (CSV)</span>
              </button>
            )}
            <button
              onClick={handleDownloadPDF}
              type="button"
              title="Download report directly as a PDF file"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Save as PDF</span>
            </button>
            <button
              onClick={handlePrint}
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print Report</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors ml-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-100 flex justify-center">
          <div className="print-area w-full max-w-4xl bg-white p-8 border border-slate-300 shadow-sm rounded-lg text-slate-900 font-sans text-xs">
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
              <div className="mt-3 inline-block bg-slate-900 text-white px-5 py-1 text-xs font-bold uppercase tracking-wider rounded">
                {report.title}
              </div>
            </div>

            {/* Report Metadata */}
            <div className="flex items-center justify-between py-3 border-b border-slate-200 text-xs">
              <div>
                <span className="font-bold text-slate-500 uppercase text-[10px]">Reporting Period:</span>{' '}
                <span className="font-bold text-slate-900">{report.periodText}</span>
              </div>
              <div>
                <span className="font-bold text-slate-500 uppercase text-[10px]">Generated On:</span>{' '}
                <span className="font-mono font-medium text-slate-800">{report.generatedAt}</span>
              </div>
            </div>

            {/* Summary KPI Cards Grid */}
            <div className="grid grid-cols-4 gap-3 py-4">
              {report.summaryCards.map((card, i) => (
                <div key={i} className="rounded border border-slate-300 bg-slate-50 p-2.5">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {card.title}
                  </div>
                  <div className="text-sm font-mono font-bold text-slate-900 mt-0.5">
                    {card.value}
                  </div>
                  <div className="text-[9px] text-slate-500 mt-0.5">{card.subtitle}</div>
                </div>
              ))}
            </div>

            {/* Detailed Table */}
            <div className="py-2">
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    {report.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`border border-slate-300 px-2.5 py-1.5 font-bold ${
                          col.align === 'center'
                            ? 'text-center'
                            : col.align === 'right'
                            ? 'text-right'
                            : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={report.columns.length}
                        className="border border-slate-300 p-8 text-center text-slate-400 italic"
                      >
                        No transactions found for the selected reporting period and filters.
                      </td>
                    </tr>
                  ) : (
                    report.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {report.columns.map((col) => {
                          const val = row[col.key];
                          const isNumeric = typeof val === 'number';
                          return (
                            <td
                              key={col.key}
                              className={`border border-slate-300 px-2.5 py-1.5 ${
                                col.align === 'center'
                                  ? 'text-center'
                                  : col.align === 'right'
                                  ? 'text-right font-mono'
                                  : 'text-left'
                              } ${isNumeric ? 'font-mono' : ''}`}
                            >
                              {isNumeric &&
                              (col.key.toLowerCase().includes('amount') ||
                                col.key.toLowerCase().includes('paid') ||
                                col.key.toLowerCase().includes('cash') ||
                                col.key.toLowerCase().includes('due') ||
                                col.key.toLowerCase().includes('total') ||
                                col.key.toLowerCase().includes('chitvalue') ||
                                col.key.toLowerCase().includes('in') ||
                                col.key.toLowerCase().includes('out') ||
                                col.key.toLowerCase().includes('net') ||
                                col.key.toLowerCase().includes('opening') ||
                                col.key.toLowerCase().includes('closing') ||
                                col.key.toLowerCase().includes('balance'))
                                ? col.key === 'netFlow'
                                  ? (val >= 0 ? '+' : '') + formatIndianCurrency(val)
                                  : formatIndianCurrency(val)
                                : val ?? '—'}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
                {report.totalRow && report.rows.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-400">
                      {report.columns.map((col, idx) => {
                        const totalVal = report.totalRow?.[col.key];
                        const isNumeric = typeof totalVal === 'number';

                        if (idx === 0) {
                          return (
                            <td key={col.key} className="border border-slate-300 px-2.5 py-2 text-center uppercase font-bold text-[10px]">
                              TOTAL
                            </td>
                          );
                        }

                        if (totalVal !== undefined) {
                          return (
                            <td
                              key={col.key}
                              className={`border border-slate-300 px-2.5 py-2 font-mono ${
                                col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                              }`}
                            >
                              {isNumeric ? formatIndianCurrency(totalVal) : totalVal}
                            </td>
                          );
                        }

                        return <td key={col.key} className="border border-slate-300 px-2.5 py-2"></td>;
                      })}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Audit Verification Note */}
            <p className="text-[10px] text-slate-500 text-center italic mt-6">
              * This is an official operational financial statement compiled from verified ledger records of Siva Kaveri Chits Private Limited.
            </p>

            {/* Signature Blocks */}
            <div className="grid grid-cols-3 gap-6 pt-16 text-center text-xs">
              <div>
                <div className="border-t border-slate-800 pt-1 font-semibold text-slate-800">
                  S. Murthy (Cashier)
                </div>
                <div className="text-[10px] text-slate-400">Prepared By</div>
              </div>

              <div>
                <div className="border-t border-slate-800 pt-1 font-semibold text-slate-800">
                  Senior Accountant
                </div>
                <div className="text-[10px] text-slate-400">Audited & Verified By</div>
              </div>

              <div>
                <div className="border-t border-slate-800 pt-1 font-semibold text-slate-800">
                  Managing Director / Signatory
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
