import { Transaction, BankAccount } from '@/data/mockAccountingData';
import { Customer } from '@/data/mockCustomers';
import { ChitGroup } from '@/data/mockChitGroups';
import { formatIndianCurrency, formatDateToIndian } from '@/utils/formatters';

export type ReportType =
  | 'DAILY_CASHFLOW'
  | 'DAY_BY_DAY_CASHFLOW'
  | 'DAILY_COLLECTION'
  | 'DAILY_EXPENSE'
  | 'CASH_BALANCE'
  | 'BANK_BALANCE'
  | 'CUSTOMER_PAYMENT'
  | 'CHIT_GROUP_COLLECTION'
  | 'OUTSTANDING_INSTALLMENT'
  | 'EMPLOYEE_COLLECTION'
  | 'EXPENSE_CATEGORY';

export type DatePeriodType =
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'FINANCIAL_YEAR'
  | 'CUSTOM';

export interface ReportFilterOptions {
  period: DatePeriodType;
  customStartDate?: string;
  customEndDate?: string;
  customerId?: string;
  groupCode?: string;
  employee?: string;
  paymentMode?: string;
}

export interface ReportColumn {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
}

export interface ReportSummaryCard {
  title: string;
  value: string;
  subtitle: string;
  color?: 'blue' | 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate';
}

export interface GeneratedReport {
  reportType: ReportType;
  title: string;
  subtitle: string;
  periodText: string;
  generatedAt: string;
  summaryCards: ReportSummaryCard[];
  openingBalance?: number;
  closingBalance?: number;
  balanceDifference?: number;
  columns: ReportColumn[];
  rows: any[];
  totalRow?: { [key: string]: any };
  csvHeaders: string[];
  csvRows: (string | number)[][];
}

// Helper to determine start and end date from filter
export const getPeriodDateRange = (
  period: DatePeriodType,
  customStart?: string,
  customEnd?: string
): { startDate: string; endDate: string; label: string } => {
  switch (period) {
    case 'TODAY':
      return { startDate: '2026-11-25', endDate: '2026-11-25', label: 'Today (25/11/2026)' };
    case 'YESTERDAY':
      return { startDate: '2026-11-24', endDate: '2026-11-24', label: 'Yesterday (24/11/2026)' };
    case 'THIS_MONTH':
      return { startDate: '2026-11-01', endDate: '2026-11-30', label: 'This Month (November 2026)' };
    case 'LAST_MONTH':
      return { startDate: '2026-10-01', endDate: '2026-10-31', label: 'Last Month (October 2026)' };
    case 'FINANCIAL_YEAR':
      return { startDate: '2026-04-01', endDate: '2027-03-31', label: 'Financial Year 2026-27 (FY 2026-27)' };
    case 'CUSTOM':
    default:
      const s = customStart || '2026-11-01';
      const e = customEnd || '2026-11-25';
      return {
        startDate: s,
        endDate: e,
        label: `Custom Period: ${formatDateToIndian(s)} to ${formatDateToIndian(e)}`,
      };
  }
};

export const generateOperationalReport = (
  reportType: ReportType,
  filters: ReportFilterOptions,
  transactions: Transaction[],
  customers: Customer[],
  chitGroups: ChitGroup[],
  bankAccounts: BankAccount[],
  openingCashBalance: number
): GeneratedReport => {
  const { startDate, endDate, label: periodText } = getPeriodDateRange(
    filters.period,
    filters.customStartDate,
    filters.customEndDate
  );

  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const timeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  const generatedAt = `${formatDateToIndian(now)}, ${timeStr}`;

  // Helper to filter transactions by date and secondary criteria
  const matchTxn = (t: Transaction, allowContra = false) => {
    if (!allowContra && (t.type === 'CONTRA_DEPOSIT' || t.type === 'CONTRA_WITHDRAWAL' || t.type === 'CONTRA_TRANSFER')) {
      return false;
    }
    if (t.date < startDate || t.date > endDate) return false;

    if (filters.paymentMode && filters.paymentMode !== 'ALL') {
      if (filters.paymentMode === 'Cash' && t.paymentMode !== 'Cash') return false;
      if (filters.paymentMode === 'UPI' && !t.paymentMode.includes('UPI')) return false;
      if (filters.paymentMode === 'NEFT' && !t.paymentMode.includes('NEFT')) return false;
      if (filters.paymentMode === 'Cheque' && t.paymentMode !== 'Cheque') return false;
    }

    if (filters.employee && filters.employee !== 'ALL') {
      if (!t.recordedBy.toLowerCase().includes(filters.employee.toLowerCase())) return false;
    }

    if (filters.groupCode && filters.groupCode !== 'ALL') {
      if (t.chitGroup !== filters.groupCode) return false;
    }

    if (filters.customerId && filters.customerId !== 'ALL') {
      const cust = customers.find((c) => c.id === filters.customerId);
      if (cust) {
        const cName = cust.name.toLowerCase();
        const tName = t.customerName.toLowerCase();
        if (!cName.includes(tName) && !tName.includes(cName)) return false;
      }
    }

    return true;
  };

  // 0. DAILY CASHFLOW & LIQUIDITY STATEMENT (Flagship Cashflow Master Report)
  if (reportType === 'DAILY_CASHFLOW') {
    // 1. Calculate opening cash before startDate
    let openingCash = openingCashBalance;
    transactions.forEach((t) => {
      if (t.date < startDate && t.paymentMode === 'Cash') {
        if (t.type === 'RECEIPT') openingCash += t.moneyIn;
        else if (t.type === 'PAYMENT') openingCash -= t.moneyOut;
        else if (t.type === 'CONTRA_DEPOSIT') openingCash -= t.moneyOut;
        else if (t.type === 'CONTRA_WITHDRAWAL') openingCash += t.moneyIn;
      }
    });

    // 2. Calculate opening bank before startDate
    const initialBankTotal = bankAccounts.reduce((sum, b) => sum + b.openingBalance, 0);
    let openingBank = initialBankTotal;
    transactions.forEach((t) => {
      if (t.date < startDate && (t.paymentMode !== 'Cash' || t.type.startsWith('CONTRA'))) {
        const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';
        if (isCleared) {
          if (t.type === 'RECEIPT' || t.type === 'CONTRA_DEPOSIT') openingBank += t.moneyIn;
          else if (t.type === 'PAYMENT' || t.type === 'CONTRA_WITHDRAWAL') openingBank -= t.moneyOut;
        }
      }
    });

    const totalOpeningLiquidity = openingCash + openingBank;

    // Filter period transactions
    const periodTxns = transactions
      .filter((t) => matchTxn(t, true))
      .sort((a, b) => {
        const timeA = new Date(`${a.date} ${a.time || '12:00 AM'}`).getTime();
        const timeB = new Date(`${b.date} ${b.time || '12:00 AM'}`).getTime();
        return timeA - timeB;
      });

    let runningCash = openingCash;
    let runningBank = openingBank;
    let totalInflow = 0;
    let totalOutflow = 0;
    let cashInflow = 0;
    let cashOutflow = 0;
    let bankInflow = 0;
    let bankOutflow = 0;

    const rows = periodTxns.map((t, idx) => {
      const isReceipt = t.type === 'RECEIPT';
      const isPayment = t.type === 'PAYMENT';
      const isContra = t.type.startsWith('CONTRA');
      const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';

      let inAmt = 0;
      let outAmt = 0;

      if (isReceipt) {
        inAmt = t.moneyIn;
        totalInflow += inAmt;
        if (t.paymentMode === 'Cash') {
          cashInflow += inAmt;
          runningCash += inAmt;
        } else if (isCleared) {
          bankInflow += inAmt;
          runningBank += inAmt;
        }
      } else if (isPayment) {
        outAmt = t.moneyOut;
        totalOutflow += outAmt;
        if (t.paymentMode === 'Cash') {
          cashOutflow += outAmt;
          runningCash -= outAmt;
        } else if (isCleared) {
          bankOutflow += outAmt;
          runningBank -= outAmt;
        }
      } else if (isContra) {
        if (t.type === 'CONTRA_DEPOSIT') {
          outAmt = t.moneyOut;
          runningCash -= t.moneyOut;
          cashOutflow += t.moneyOut;
          if (isCleared) {
            runningBank += t.moneyIn;
            bankInflow += t.moneyIn;
          }
        } else if (t.type === 'CONTRA_WITHDRAWAL') {
          inAmt = t.moneyIn;
          runningCash += t.moneyIn;
          cashInflow += t.moneyIn;
          if (isCleared) {
            runningBank -= t.moneyOut;
            bankOutflow += t.moneyOut;
          }
        }
      }

      const netImpact = inAmt - outAmt;
      const typeLabel = isReceipt
        ? 'Money In'
        : isPayment
          ? 'Money Out'
          : t.type === 'CONTRA_DEPOSIT'
            ? 'Cash -> Bank'
            : t.type === 'CONTRA_WITHDRAWAL'
              ? 'Bank -> Cash'
              : 'Bank Transfer';

      return {
        sno: idx + 1,
        dateTime: `${formatDateToIndian(t.date)} ${t.time}`,
        voucherNo: t.receiptNumber || t.voucherNumber || t.id,
        flowType: typeLabel,
        particulars: t.particulars,
        entity: t.customerName,
        chitGroup: t.chitGroup !== '-' ? `${t.chitGroup}${t.ticketNumber ? ` (${t.ticketNumber})` : ''}` : '—',
        mode: t.paymentMode,
        moneyIn: inAmt > 0 ? inAmt : 0,
        moneyOut: outAmt > 0 ? outAmt : 0,
        netFlow: netImpact,
        runningCash,
        runningBank,
        totalAvailable: runningCash + runningBank,
        recordedBy: t.recordedBy,
      };
    });

    const netPeriodFlow = totalInflow - totalOutflow;
    const closingCash = runningCash;
    const closingBank = runningBank;
    const totalClosingLiquidity = closingCash + closingBank;

    const csvHeaders = ['S.No', 'Date & Time', 'Voucher / Receipt #', 'Flow Type', 'Particulars', 'Customer / Payee', 'Chit Scheme', 'Payment Mode', 'Money Received (INR)', 'Money Paid (INR)', 'Net Flow (INR)', 'Vault Cash (INR)', 'Bank Balance (INR)', 'Total Available (INR)', 'Handled By'];
    const csvRows = rows.map((r) => [r.sno, r.dateTime, r.voucherNo, r.flowType, r.particulars, r.entity, r.chitGroup, r.mode, r.moneyIn, r.moneyOut, r.netFlow, r.runningCash, r.runningBank, r.totalAvailable, r.recordedBy]);

    return {
      reportType,
      title: 'Daily Cashflow & Liquidity Statement',
      subtitle: 'Complete chronological cashflow register — all money in, all money out, net daily flow, and closing liquidity.',
      periodText,
      generatedAt,
      openingBalance: totalOpeningLiquidity,
      closingBalance: totalClosingLiquidity,
      balanceDifference: totalClosingLiquidity - totalOpeningLiquidity,
      summaryCards: [
        { title: 'Total Money In (+)', value: formatIndianCurrency(totalInflow), subtitle: `Cash: ${formatIndianCurrency(cashInflow)} | Bank: ${formatIndianCurrency(bankInflow)}`, color: 'emerald' },
        { title: 'Total Money Out (-)', value: formatIndianCurrency(totalOutflow), subtitle: `Cash: ${formatIndianCurrency(cashOutflow)} | Bank: ${formatIndianCurrency(bankOutflow)}`, color: 'rose' },
        { title: 'Net Cashflow', value: (netPeriodFlow >= 0 ? '+' : '') + formatIndianCurrency(netPeriodFlow), subtitle: netPeriodFlow >= 0 ? 'Cashflow surplus for period' : 'Net cashflow deficit for period', color: netPeriodFlow >= 0 ? 'emerald' : 'rose' },
        { title: 'Closing Liquidity', value: formatIndianCurrency(totalClosingLiquidity), subtitle: `Opening: ${formatIndianCurrency(totalOpeningLiquidity)} | Net: ${(netPeriodFlow >= 0 ? '+' : '') + formatIndianCurrency(netPeriodFlow)}`, color: 'indigo' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'dateTime', label: 'Date & Time', width: 'w-28' },
        { key: 'voucherNo', label: 'Vch / Rcpt #', width: 'w-28' },
        { key: 'flowType', label: 'Type', width: 'w-24', align: 'center' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'entity', label: 'Customer / Paid To' },
        { key: 'chitGroup', label: 'Scheme / Ticket', width: 'w-28' },
        { key: 'mode', label: 'Mode', width: 'w-24' },
        { key: 'moneyIn', label: 'Money In (₹)', width: 'w-28', align: 'right' },
        { key: 'moneyOut', label: 'Money Out (₹)', width: 'w-28', align: 'right' },
        { key: 'netFlow', label: 'Net Impact (₹)', width: 'w-28', align: 'right' },
        { key: 'totalAvailable', label: 'Total Funds (₹)', width: 'w-28', align: 'right' },
        { key: 'recordedBy', label: 'Recorded By', width: 'w-28' },
      ],
      rows,
      totalRow: {
        particulars: 'NET CASHFLOW & LIQUIDITY SUMMARY',
        moneyIn: totalInflow,
        moneyOut: totalOutflow,
        netFlow: netPeriodFlow,
        totalAvailable: totalClosingLiquidity,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 00. DAY-BY-DAY HISTORICAL CASHFLOW REGISTER (For every day every record should be there)
  if (reportType === 'DAY_BY_DAY_CASHFLOW') {
    // 1. Find all unique dates within period
    const allDatesInRange = Array.from(
      new Set(
        transactions
          .filter((t) => t.date >= startDate && t.date <= endDate)
          .map((t) => t.date)
      )
    ).sort();

    // If no dates found in range, fallback to at least startDate
    if (allDatesInRange.length === 0) {
      allDatesInRange.push(startDate);
    }

    const initialBankTotal = bankAccounts.reduce((sum, b) => sum + b.openingBalance, 0);

    let grandTotalIn = 0;
    let grandTotalOut = 0;

    const rows = allDatesInRange.map((dateStr, idx) => {
      // Calculate opening cash before this specific date
      let dayOpeningCash = openingCashBalance;
      transactions.forEach((t) => {
        if (t.date < dateStr && t.paymentMode === 'Cash') {
          if (t.type === 'RECEIPT') dayOpeningCash += t.moneyIn;
          else if (t.type === 'PAYMENT') dayOpeningCash -= t.moneyOut;
          else if (t.type === 'CONTRA_DEPOSIT') dayOpeningCash -= t.moneyOut;
          else if (t.type === 'CONTRA_WITHDRAWAL') dayOpeningCash += t.moneyIn;
        }
      });

      // Calculate opening bank before this specific date
      let dayOpeningBank = initialBankTotal;
      transactions.forEach((t) => {
        if (t.date < dateStr && (t.paymentMode !== 'Cash' || t.type.startsWith('CONTRA'))) {
          const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';
          if (isCleared) {
            if (t.type === 'RECEIPT' || t.type === 'CONTRA_DEPOSIT') dayOpeningBank += t.moneyIn;
            else if (t.type === 'PAYMENT' || t.type === 'CONTRA_WITHDRAWAL') dayOpeningBank -= t.moneyOut;
          }
        }
      });

      const dayOpeningTotal = dayOpeningCash + dayOpeningBank;

      // Transactions on this date
      const dayTxns = transactions.filter((t) => t.date === dateStr && matchTxn(t, true));

      let dayIn = 0;
      let dayOut = 0;
      let dayClosingCash = dayOpeningCash;
      let dayClosingBank = dayOpeningBank;

      dayTxns.forEach((t) => {
        const isReceipt = t.type === 'RECEIPT';
        const isPayment = t.type === 'PAYMENT';
        const isContra = t.type.startsWith('CONTRA');
        const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';

        if (isReceipt) {
          dayIn += t.moneyIn;
          if (t.paymentMode === 'Cash') dayClosingCash += t.moneyIn;
          else if (isCleared) dayClosingBank += t.moneyIn;
        } else if (isPayment) {
          dayOut += t.moneyOut;
          if (t.paymentMode === 'Cash') dayClosingCash -= t.moneyOut;
          else if (isCleared) dayClosingBank -= t.moneyOut;
        } else if (isContra) {
          if (t.type === 'CONTRA_DEPOSIT') {
            dayClosingCash -= t.moneyOut;
            if (isCleared) dayClosingBank += t.moneyIn;
          } else if (t.type === 'CONTRA_WITHDRAWAL') {
            dayClosingCash += t.moneyIn;
            if (isCleared) dayClosingBank -= t.moneyOut;
          }
        }
      });

      const dayNet = dayIn - dayOut;
      const dayClosingTotal = dayClosingCash + dayClosingBank;
      grandTotalIn += dayIn;
      grandTotalOut += dayOut;

      const [y, m, d] = dateStr.split('-');
      const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayName = dayNames[dateObj.getDay()] || '';

      return {
        sno: idx + 1,
        date: dateStr,
        formattedDate: `${formatDateToIndian(dateStr)} (${dayName})`,
        openingBalance: dayOpeningTotal,
        moneyIn: dayIn,
        moneyOut: dayOut,
        netFlow: dayNet,
        closingCash: dayClosingCash,
        closingBank: dayClosingBank,
        closingTotal: dayClosingTotal,
        txnCount: dayTxns.length,
        status: dayNet >= 0 ? 'Surplus' : 'Deficit',
      };
    });

    const netPeriodTotal = grandTotalIn - grandTotalOut;
    const latestRow = rows[rows.length - 1];
    const fallbackTotal = openingCashBalance + initialBankTotal;
    const latestClosing = latestRow ? latestRow.closingTotal : fallbackTotal;

    const csvHeaders = ['S.No', 'Date', 'Opening Liquidity (INR)', 'Money Received (INR)', 'Money Disbursed (INR)', 'Net Daily Flow (INR)', 'Closing Cash (INR)', 'Closing Bank (INR)', 'Total Liquidity (INR)', 'Records Count', 'Status'];
    const csvRows = rows.map((r) => [r.sno, r.formattedDate, r.openingBalance, r.moneyIn, r.moneyOut, r.netFlow, r.closingCash, r.closingBank, r.closingTotal, r.txnCount, r.status]);

    return {
      reportType,
      title: 'Day-by-Day Historical Cashflow Register',
      subtitle: 'Date-by-date daily cashflow audit — opening funds, daily money in, daily money out, net daily change, and closing funds for every single day.',
      periodText,
      generatedAt,
      openingBalance: rows[0]?.openingBalance ?? fallbackTotal,
      closingBalance: latestClosing,
      balanceDifference: latestClosing - (rows[0]?.openingBalance ?? fallbackTotal),
      summaryCards: [
        { title: 'Total Money In (+)', value: formatIndianCurrency(grandTotalIn), subtitle: 'Total collections in period', color: 'emerald' },
        { title: 'Total Money Out (-)', value: formatIndianCurrency(grandTotalOut), subtitle: 'Total disbursements in period', color: 'rose' },
        { title: 'Net Period Flow', value: (netPeriodTotal >= 0 ? '+' : '') + formatIndianCurrency(netPeriodTotal), subtitle: netPeriodTotal >= 0 ? 'Net period liquidity surplus' : 'Net period deficit', color: netPeriodTotal >= 0 ? 'emerald' : 'rose' },
        { title: 'Latest Total Funds', value: formatIndianCurrency(latestClosing), subtitle: 'Cash in hand + bank balance', color: 'indigo' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'formattedDate', label: 'Date', width: 'w-36' },
        { key: 'openingBalance', label: 'Opening (₹)', width: 'w-32', align: 'right' },
        { key: 'moneyIn', label: 'Money In (+)', width: 'w-32', align: 'right' },
        { key: 'moneyOut', label: 'Money Out (-)', width: 'w-32', align: 'right' },
        { key: 'netFlow', label: 'Net Flow (₹)', width: 'w-32', align: 'right' },
        { key: 'closingCash', label: 'Closing Cash (₹)', width: 'w-32', align: 'right' },
        { key: 'closingBank', label: 'Closing Bank (₹)', width: 'w-32', align: 'right' },
        { key: 'closingTotal', label: 'Total Available (₹)', width: 'w-36', align: 'right' },
        { key: 'txnCount', label: 'Records', width: 'w-20', align: 'center' },
        { key: 'status', label: 'Daily Standing', width: 'w-24', align: 'center' },
      ],
      rows,
      totalRow: {
        formattedDate: 'PERIOD GRAND TOTALS',
        moneyIn: grandTotalIn,
        moneyOut: grandTotalOut,
        netFlow: netPeriodTotal,
        closingTotal: latestClosing,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 1. DAILY COLLECTION REPORT
  if (reportType === 'DAILY_COLLECTION') {
    const receipts = transactions.filter((t) => t.type === 'RECEIPT' && matchTxn(t));
    const totalCollections = receipts.reduce((sum, r) => sum + r.moneyIn, 0);
    const cashCollections = receipts.filter((r) => r.paymentMode === 'Cash').reduce((sum, r) => sum + r.moneyIn, 0);
    const bankCollections = totalCollections - cashCollections;

    const rows = receipts.map((r, i) => ({
      sno: i + 1,
      dateTime: `${formatDateToIndian(r.date)} ${r.time}`,
      receiptNo: r.receiptNumber || r.id,
      customer: r.customerName,
      groupTicket: `${r.chitGroup} (${r.ticketNumber || '-'})`,
      particulars: r.particulars,
      mode: r.paymentMode,
      ref: r.refNumber || '—',
      amount: r.moneyIn,
      recordedBy: r.recordedBy,
    }));

    const csvHeaders = ['S.No', 'Date & Time', 'Receipt #', 'Customer Name', 'Chit Group & Ticket', 'Particulars', 'Payment Mode', 'Ref / UTR #', 'Amount (INR)', 'Recorded By'];
    const csvRows = rows.map((r) => [r.sno, r.dateTime, r.receiptNo, r.customer, r.groupTicket, r.particulars, r.mode, r.ref, r.amount, r.recordedBy]);

    return {
      reportType,
      title: 'Daily Collection & Money-In Register',
      subtitle: 'Comprehensive breakdown of customer chit installments and miscellaneous collections received.',
      periodText,
      generatedAt,
      summaryCards: [
        { title: 'Total Collections', value: formatIndianCurrency(totalCollections), subtitle: 'Total money received', color: 'emerald' },
        { title: 'Cash Collections', value: formatIndianCurrency(cashCollections), subtitle: 'Physical office cash', color: 'blue' },
        { title: 'Bank / Digital Collections', value: formatIndianCurrency(bankCollections), subtitle: 'UPI, NEFT & Cheques', color: 'indigo' },
        { title: 'Receipts Issued', value: String(receipts.length), subtitle: 'Official money vouchers', color: 'slate' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'dateTime', label: 'Date & Time', width: 'w-28' },
        { key: 'receiptNo', label: 'Receipt #', width: 'w-28' },
        { key: 'customer', label: 'Subscriber Name' },
        { key: 'groupTicket', label: 'Group / Ticket', width: 'w-32' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'mode', label: 'Mode', width: 'w-24' },
        { key: 'ref', label: 'Ref / UTR', width: 'w-28' },
        { key: 'amount', label: 'Amount (₹)', width: 'w-28', align: 'right' },
        { key: 'recordedBy', label: 'Recorded By', width: 'w-28' },
      ],
      rows,
      totalRow: {
        particulars: 'TOTAL COLLECTIONS RECEIVED',
        amount: totalCollections,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 2. DAILY EXPENSE REPORT
  if (reportType === 'DAILY_EXPENSE') {
    const expenses = transactions.filter((t) => t.type === 'PAYMENT' && matchTxn(t));
    const totalExpenses = expenses.reduce((sum, p) => sum + p.moneyOut, 0);
    const cashExpenses = expenses.filter((p) => p.paymentMode === 'Cash').reduce((sum, p) => sum + p.moneyOut, 0);
    const bankExpenses = totalExpenses - cashExpenses;

    const rows = expenses.map((p, i) => ({
      sno: i + 1,
      dateTime: `${formatDateToIndian(p.date)} ${p.time}`,
      voucherNo: p.voucherNumber || p.id,
      paidTo: p.customerName,
      category: p.category || 'Office Expenses',
      particulars: p.particulars,
      mode: p.paymentMode,
      ref: p.refNumber || '—',
      amount: p.moneyOut,
      recordedBy: p.recordedBy,
    }));

    const csvHeaders = ['S.No', 'Date & Time', 'Voucher #', 'Paid To', 'Expense Category', 'Particulars', 'Payment Mode', 'Ref #', 'Amount (INR)', 'Recorded By'];
    const csvRows = rows.map((r) => [r.sno, r.dateTime, r.voucherNo, r.paidTo, r.category, r.particulars, r.mode, r.ref, r.amount, r.recordedBy]);

    return {
      reportType,
      title: 'Daily Expense & Payments Register',
      subtitle: 'Audit log of all office expenditures, vendor settlements, salaries and disbursements.',
      periodText,
      generatedAt,
      summaryCards: [
        { title: 'Total Expenses', value: formatIndianCurrency(totalExpenses), subtitle: 'Total money paid out', color: 'rose' },
        { title: 'Cash Outflow', value: formatIndianCurrency(cashExpenses), subtitle: 'Disbursed from cash in hand', color: 'amber' },
        { title: 'Bank Disbursements', value: formatIndianCurrency(bankExpenses), subtitle: 'Bank transfers & cheques', color: 'indigo' },
        { title: 'Payment Vouchers', value: String(expenses.length), subtitle: 'Authorized vouchers', color: 'slate' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'dateTime', label: 'Date & Time', width: 'w-28' },
        { key: 'voucherNo', label: 'Voucher #', width: 'w-28' },
        { key: 'paidTo', label: 'Paid To' },
        { key: 'category', label: 'Category', width: 'w-32' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'mode', label: 'Mode', width: 'w-24' },
        { key: 'ref', label: 'Ref #', width: 'w-28' },
        { key: 'amount', label: 'Amount (₹)', width: 'w-28', align: 'right' },
        { key: 'recordedBy', label: 'Recorded By', width: 'w-28' },
      ],
      rows,
      totalRow: {
        particulars: 'TOTAL EXPENDITURES INCURRED',
        amount: totalExpenses,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 3. CASH BALANCE REPORT (Matching Cash Book)
  if (reportType === 'CASH_BALANCE') {
    // 1. Calculate opening cash before startDate
    let openingCash = openingCashBalance;
    transactions.forEach((t) => {
      if (t.date < startDate && t.paymentMode === 'Cash') {
        if (t.type === 'RECEIPT') openingCash += t.moneyIn;
        else if (t.type === 'PAYMENT') openingCash -= t.moneyOut;
        else if (t.type === 'CONTRA_DEPOSIT') openingCash -= t.moneyOut; // Cash to bank
        else if (t.type === 'CONTRA_WITHDRAWAL') openingCash += t.moneyIn; // Bank to cash
      }
    });

    // 2. Period transactions affecting cash
    const periodCashTxns = transactions
      .filter((t) => t.date >= startDate && t.date <= endDate && t.paymentMode === 'Cash')
      .sort((a, b) => {
        const timeA = new Date(`${a.date} ${a.time || '12:00 AM'}`).getTime();
        const timeB = new Date(`${b.date} ${b.time || '12:00 AM'}`).getTime();
        return timeA - timeB;
      });

    let runningCash = openingCash;
    let totalInflow = 0;
    let totalOutflow = 0;

    const rows = periodCashTxns.map((t, idx) => {
      let cashIn = 0;
      let cashOut = 0;

      if (t.type === 'RECEIPT') {
        cashIn = t.moneyIn;
        runningCash += cashIn;
        totalInflow += cashIn;
      } else if (t.type === 'PAYMENT') {
        cashOut = t.moneyOut;
        runningCash -= cashOut;
        totalOutflow += cashOut;
      } else if (t.type === 'CONTRA_DEPOSIT') {
        cashOut = t.moneyOut;
        runningCash -= cashOut;
        totalOutflow += cashOut;
      } else if (t.type === 'CONTRA_WITHDRAWAL') {
        cashIn = t.moneyIn;
        runningCash += cashIn;
        totalInflow += cashIn;
      }

      return {
        sno: idx + 1,
        dateTime: `${formatDateToIndian(t.date)} ${t.time}`,
        voucherNo: t.receiptNumber || t.voucherNumber || t.id,
        particulars: t.particulars,
        entity: t.customerName,
        type: t.type,
        cashIn: cashIn > 0 ? cashIn : 0,
        cashOut: cashOut > 0 ? cashOut : 0,
        runningBalance: runningCash,
        recordedBy: t.recordedBy,
      };
    });

    const closingCash = runningCash;

    const csvHeaders = ['S.No', 'Date & Time', 'Voucher / Receipt #', 'Particulars', 'Customer / Entity', 'Type', 'Cash Received (INR)', 'Cash Paid (INR)', 'Vault Balance (INR)', 'Handled By'];
    const csvRows = rows.map((r) => [r.sno, r.dateTime, r.voucherNo, r.particulars, r.entity, r.type, r.cashIn, r.cashOut, r.runningBalance, r.recordedBy]);

    return {
      reportType,
      title: 'Cash Book & Vault Balance Report',
      subtitle: 'Strict cash-only reconciliation of office vault in-hand collections and disbursements.',
      periodText,
      generatedAt,
      openingBalance: openingCash,
      closingBalance: closingCash,
      balanceDifference: closingCash - openingCash,
      summaryCards: [
        { title: 'Opening Cash Balance', value: formatIndianCurrency(openingCash), subtitle: 'Balance at period start', color: 'slate' },
        { title: 'Total Cash Receipts (+)', value: formatIndianCurrency(totalInflow), subtitle: 'Collections + Withdrawals', color: 'emerald' },
        { title: 'Total Cash Payments (-)', value: formatIndianCurrency(totalOutflow), subtitle: 'Expenses + Deposits', color: 'rose' },
        { title: 'Closing Cash in Hand', value: formatIndianCurrency(closingCash), subtitle: 'Actual physical currency', color: 'blue' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'dateTime', label: 'Date & Time', width: 'w-28' },
        { key: 'voucherNo', label: 'Voucher / Rcpt #', width: 'w-28' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'entity', label: 'Particulars / Entity' },
        { key: 'type', label: 'Type', width: 'w-24', align: 'center' },
        { key: 'cashIn', label: 'Cash In (₹)', width: 'w-28', align: 'right' },
        { key: 'cashOut', label: 'Cash Out (₹)', width: 'w-28', align: 'right' },
        { key: 'runningBalance', label: 'Running Cash (₹)', width: 'w-32', align: 'right' },
      ],
      rows,
      totalRow: {
        particulars: 'PERIOD TOTALS',
        cashIn: totalInflow,
        cashOut: totalOutflow,
        runningBalance: closingCash,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 4. BANK BALANCE REPORT (Matching Bank Book)
  if (reportType === 'BANK_BALANCE') {
    const openingBankSum = bankAccounts.reduce((sum, b) => sum + b.openingBalance, 0);

    const bankTxns = transactions
      .filter((t) => {
        if (t.date < startDate || t.date > endDate) return false;
        // Non-cash transactions or contra transfers involving banks
        return t.paymentMode !== 'Cash' || t.type === 'CONTRA_DEPOSIT' || t.type === 'CONTRA_WITHDRAWAL';
      })
      .sort((a, b) => {
        const timeA = new Date(`${a.date} ${a.time || '12:00 AM'}`).getTime();
        const timeB = new Date(`${b.date} ${b.time || '12:00 AM'}`).getTime();
        return timeA - timeB;
      });

    let runningBank = openingBankSum;
    let totalClearedIn = 0;
    let totalClearedOut = 0;
    let pendingChequesCount = 0;

    const rows = bankTxns.map((t, idx) => {
      const isCleared = t.chequeStatus !== 'PENDING' && t.chequeStatus !== 'BOUNCED';
      let bankIn = 0;
      let bankOut = 0;

      if (isCleared) {
        if (t.type === 'RECEIPT') {
          bankIn = t.moneyIn;
          runningBank += bankIn;
          totalClearedIn += bankIn;
        } else if (t.type === 'PAYMENT') {
          bankOut = t.moneyOut;
          runningBank -= bankOut;
          totalClearedOut += bankOut;
        } else if (t.type === 'CONTRA_DEPOSIT') {
          bankIn = t.moneyIn;
          runningBank += bankIn;
          totalClearedIn += bankIn;
        } else if (t.type === 'CONTRA_WITHDRAWAL') {
          bankOut = t.moneyOut;
          runningBank -= bankOut;
          totalClearedOut += bankOut;
        }
      } else {
        pendingChequesCount++;
      }

      return {
        sno: idx + 1,
        dateTime: `${formatDateToIndian(t.date)} ${t.time}`,
        voucherNo: t.receiptNumber || t.voucherNumber || t.id,
        particulars: t.particulars,
        bankAccount: t.bankAccountName || 'SBI - **** 4892',
        mode: t.paymentMode,
        ref: t.refNumber || '—',
        chequeStatus: t.chequeStatus || 'CLEARED',
        amountIn: bankIn,
        amountOut: bankOut,
        runningBalance: isCleared ? runningBank : 'Pending',
      };
    });

    const closingBank = runningBank;

    const csvHeaders = ['S.No', 'Date & Time', 'Txn #', 'Particulars', 'Bank Account', 'Payment Mode', 'Ref / Cheque #', 'Status', 'Credit (INR)', 'Debit (INR)', 'Running Balance (INR)'];
    const csvRows = rows.map((r) => [r.sno, r.dateTime, r.voucherNo, r.particulars, r.bankAccount, r.mode, r.ref, r.chequeStatus, r.amountIn, r.amountOut, r.runningBalance]);

    return {
      reportType,
      title: 'Bank Accounts & Liquidity Report',
      subtitle: 'Consolidated bank statement reconciliation with cleared deposits, transfers and pending cheques.',
      periodText,
      generatedAt,
      openingBalance: openingBankSum,
      closingBalance: closingBank,
      balanceDifference: closingBank - openingBankSum,
      summaryCards: [
        { title: 'Opening Bank Balance', value: formatIndianCurrency(openingBankSum), subtitle: 'Consolidated accounts', color: 'slate' },
        { title: 'Cleared Receipts (+)', value: formatIndianCurrency(totalClearedIn), subtitle: 'UPI, NEFT & cleared cheques', color: 'emerald' },
        { title: 'Cleared Payments (-)', value: formatIndianCurrency(totalClearedOut), subtitle: 'Electronic transfers', color: 'rose' },
        { title: 'Closing Bank Balance', value: formatIndianCurrency(closingBank), subtitle: `Pending cheques: ${pendingChequesCount}`, color: 'indigo' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'dateTime', label: 'Date & Time', width: 'w-28' },
        { key: 'voucherNo', label: 'Voucher / Ref #', width: 'w-28' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'bankAccount', label: 'Bank Account', width: 'w-32' },
        { key: 'mode', label: 'Mode', width: 'w-24' },
        { key: 'chequeStatus', label: 'Clearance', width: 'w-24', align: 'center' },
        { key: 'amountIn', label: 'Deposit (₹)', width: 'w-28', align: 'right' },
        { key: 'amountOut', label: 'Withdrawal (₹)', width: 'w-28', align: 'right' },
        { key: 'runningBalance', label: 'Balance (₹)', width: 'w-32', align: 'right' },
      ],
      rows,
      totalRow: {
        particulars: 'PERIOD CLEARED TOTALS',
        amountIn: totalClearedIn,
        amountOut: totalClearedOut,
        runningBalance: closingBank,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 5. CUSTOMER PAYMENT REPORT
  if (reportType === 'CUSTOMER_PAYMENT') {
    const receipts = transactions.filter((t) => t.type === 'RECEIPT' && matchTxn(t));
    const totalPaid = receipts.reduce((sum, r) => sum + r.moneyIn, 0);

    const rows = receipts.map((r, i) => ({
      sno: i + 1,
      dateTime: `${formatDateToIndian(r.date)} ${r.time}`,
      receiptNo: r.receiptNumber || r.id,
      customer: r.customerName,
      chitGroup: r.chitGroup,
      ticketNumber: r.ticketNumber || '—',
      particulars: r.particulars,
      mode: r.paymentMode,
      ref: r.refNumber || '—',
      amount: r.moneyIn,
      recordedBy: r.recordedBy,
    }));

    const uniqueCustomers = new Set(receipts.map((r) => r.customerName.toLowerCase().trim())).size;

    const csvHeaders = ['S.No', 'Date & Time', 'Receipt #', 'Subscriber Name', 'Chit Scheme', 'Ticket #', 'Particulars', 'Payment Mode', 'Ref / UTR #', 'Amount Paid (INR)', 'Recorded By'];
    const csvRows = rows.map((r) => [r.sno, r.dateTime, r.receiptNo, r.customer, r.chitGroup, r.ticketNumber, r.particulars, r.mode, r.ref, r.amount, r.recordedBy]);

    return {
      reportType,
      title: 'Customer Payment & Passbook Statement Report',
      subtitle: 'Subscriber-wise collection audit of chit monthly subscriptions and passbook credits.',
      periodText,
      generatedAt,
      summaryCards: [
        { title: 'Total Collections Paid', value: formatIndianCurrency(totalPaid), subtitle: 'Received from subscribers', color: 'emerald' },
        { title: 'Subscribers Represented', value: String(uniqueCustomers), subtitle: 'Individual accounts', color: 'blue' },
        { title: 'Receipts Issued', value: String(receipts.length), subtitle: 'Installment vouchers', color: 'indigo' },
        { title: 'Installments Standing', value: 'Schedule Pending', subtitle: 'Brick 1.9 Auction Scheduler', color: 'amber' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'dateTime', label: 'Date & Time', width: 'w-28' },
        { key: 'receiptNo', label: 'Receipt #', width: 'w-28' },
        { key: 'customer', label: 'Subscriber Name' },
        { key: 'chitGroup', label: 'Chit Scheme', width: 'w-28' },
        { key: 'ticketNumber', label: 'Ticket #', width: 'w-20', align: 'center' },
        { key: 'particulars', label: 'Particulars' },
        { key: 'mode', label: 'Mode', width: 'w-24' },
        { key: 'amount', label: 'Amount (₹)', width: 'w-28', align: 'right' },
        { key: 'recordedBy', label: 'Cashier', width: 'w-28' },
      ],
      rows,
      totalRow: {
        particulars: 'TOTAL SUBSCRIBER PAYMENTS',
        amount: totalPaid,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 6. CHIT GROUP COLLECTION REPORT
  if (reportType === 'CHIT_GROUP_COLLECTION') {
    let totalChitValue = 0;
    let totalCollectedAllGroups = 0;

    const rows = chitGroups.map((g, idx) => {
      totalChitValue += g.chitValue;
      const allocated = g.tickets.filter((t) => t.status === 'Allocated').length;

      // Receipts for this group in period
      const groupReceipts = transactions.filter(
        (t) => t.type === 'RECEIPT' && t.chitGroup === g.groupCode && matchTxn(t)
      );
      const collected = groupReceipts.reduce((sum, r) => sum + r.moneyIn, 0);
      totalCollectedAllGroups += collected;

      // Expected collections to date approx
      const expectedCollection = allocated * g.monthlySubscription;
      const collectionRate = expectedCollection > 0 ? Math.min(100, Math.round((collected / expectedCollection) * 100)) : 100;

      return {
        sno: idx + 1,
        groupCode: g.groupCode,
        chitValue: g.chitValue,
        duration: `${g.durationMonths} Mos`,
        monthlyDue: g.monthlySubscription,
        slots: `${allocated} / ${g.totalTickets}`,
        collected,
        collectionRate: `${collectionRate}%`,
        status: g.status,
      };
    });

    const csvHeaders = ['S.No', 'Group Code', 'Chit Value (INR)', 'Duration', 'Monthly Due (INR)', 'Slots (Allocated / Total)', 'Collections Received (INR)', 'Efficiency (%)', 'Status'];
    const csvRows = rows.map((r) => [r.sno, r.groupCode, r.chitValue, r.duration, r.monthlyDue, r.slots, r.collected, r.collectionRate, r.status]);

    return {
      reportType,
      title: 'Chit Scheme Performance & Collection Register',
      subtitle: 'Scheme-by-scheme summary of pot values, slot occupancy, collections and recovery rates.',
      periodText,
      generatedAt,
      summaryCards: [
        { title: 'Total Active Schemes', value: String(chitGroups.filter((g) => g.status === 'Active').length), subtitle: 'Running schemes', color: 'blue' },
        { title: 'Total Chit Pot Value', value: formatIndianCurrency(totalChitValue), subtitle: 'Cumulative scheme volume', color: 'indigo' },
        { title: 'Total Collections Received', value: formatIndianCurrency(totalCollectedAllGroups), subtitle: 'Recorded in period', color: 'emerald' },
        { title: 'Total Monitored Groups', value: String(chitGroups.length), subtitle: 'Active, upcoming & closed', color: 'slate' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'groupCode', label: 'Group Code', width: 'w-28' },
        { key: 'chitValue', label: 'Chit Value (₹)', width: 'w-28', align: 'right' },
        { key: 'duration', label: 'Duration', width: 'w-20', align: 'center' },
        { key: 'monthlyDue', label: 'Monthly Sub. (₹)', width: 'w-28', align: 'right' },
        { key: 'slots', label: 'Occupancy', width: 'w-24', align: 'center' },
        { key: 'collected', label: 'Collections (₹)', width: 'w-32', align: 'right' },
        { key: 'collectionRate', label: 'Recovery %', width: 'w-24', align: 'center' },
        { key: 'status', label: 'Status', width: 'w-24', align: 'center' },
      ],
      rows,
      totalRow: {
        groupCode: 'ALL GROUPS TOTAL',
        chitValue: totalChitValue,
        collected: totalCollectedAllGroups,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 7. OUTSTANDING INSTALLMENT REPORT
  if (reportType === 'OUTSTANDING_INSTALLMENT') {
    let totalDuesAssessed = 0;
    let totalCollectionsSum = 0;
    let totalOutstandingSum = 0;

    // Collect all allocated tickets across all active groups
    const rows: any[] = [];
    let count = 0;

    chitGroups.forEach((g) => {
      if (filters.groupCode && filters.groupCode !== 'ALL' && g.groupCode !== filters.groupCode) return;

      // Elapsed months
      const start = new Date(g.startDate);
      const today = new Date('2026-11-25');
      const diffYears = today.getFullYear() - start.getFullYear();
      const elapsed = Math.max(1, Math.min(today.getMonth() - start.getMonth() + diffYears * 12 + 1, g.durationMonths));

      g.tickets.forEach((t) => {
        if (t.status !== 'Allocated') return;

        count++;
        const dues = elapsed * g.monthlySubscription;
        totalDuesAssessed += dues;

        // Sum receipts for this ticket
        const ticketReceipts = transactions.filter(
          (txn) => txn.type === 'RECEIPT' && txn.chitGroup === g.groupCode && txn.ticketNumber === t.ticketNumber
        );
        const paid = ticketReceipts.reduce((sum, r) => sum + r.moneyIn, 0);
        totalCollectionsSum += paid;

        const outstanding = Math.max(0, dues - paid);
        totalOutstandingSum += outstanding;

        rows.push({
          sno: count,
          groupCode: g.groupCode,
          ticketNumber: t.ticketNumber,
          customerName: t.customerName || 'Subscriber',
          customerPhone: t.customerPhone || '—',
          monthlyDue: g.monthlySubscription,
          accruedDues: dues,
          paidAmount: paid,
          outstanding,
          standing: outstanding === 0 ? 'Upto Date' : 'Pending Installment',
        });
      });
    });

    const csvHeaders = ['S.No', 'Group Code', 'Ticket #', 'Subscriber Name', 'Phone', 'Monthly Due (INR)', 'Accrued Dues (INR)', 'Paid to Date (INR)', 'Outstanding (INR)', 'Standing'];
    const csvRows = rows.map((r) => [r.sno, r.groupCode, r.ticketNumber, r.customerName, r.customerPhone, r.monthlyDue, r.accruedDues, r.paidAmount, r.outstanding, r.standing]);

    return {
      reportType,
      title: 'Outstanding Installments & Arrears Aging Report',
      subtitle: 'Slot-by-slot tracking of accrued monthly dues, total payments received, and net outstanding arrears.',
      periodText,
      generatedAt,
      summaryCards: [
        { title: 'Gross Accrued Dues', value: formatIndianCurrency(totalDuesAssessed), subtitle: 'Calculated from commencement', color: 'indigo' },
        { title: 'Total Collections Paid', value: formatIndianCurrency(totalCollectionsSum), subtitle: 'Receipts credited', color: 'emerald' },
        { title: 'Net Outstanding Dues', value: formatIndianCurrency(totalOutstandingSum), subtitle: 'Pending subscriber arrears', color: 'rose' },
        { title: 'Slots Monitored', value: String(rows.length), subtitle: 'Allocated ticket accounts', color: 'slate' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'groupCode', label: 'Group Code', width: 'w-24' },
        { key: 'ticketNumber', label: 'Ticket #', width: 'w-20', align: 'center' },
        { key: 'customerName', label: 'Subscriber Name' },
        { key: 'customerPhone', label: 'Mobile Number', width: 'w-28' },
        { key: 'monthlyDue', label: 'Monthly (₹)', width: 'w-24', align: 'right' },
        { key: 'accruedDues', label: 'Accrued (₹)', width: 'w-28', align: 'right' },
        { key: 'paidAmount', label: 'Paid (₹)', width: 'w-28', align: 'right' },
        { key: 'outstanding', label: 'Outstanding (₹)', width: 'w-28', align: 'right' },
        { key: 'standing', label: 'Status', width: 'w-28', align: 'center' },
      ],
      rows,
      totalRow: {
        customerName: 'TOTAL INSTALLMENT DUES & OUTSTANDING',
        accruedDues: totalDuesAssessed,
        paidAmount: totalCollectionsSum,
        outstanding: totalOutstandingSum,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 8. EMPLOYEE-WISE COLLECTION REPORT
  if (reportType === 'EMPLOYEE_COLLECTION') {
    const periodTxns = transactions.filter((t) => matchTxn(t));
    const employeeMap = new Map<string, { receiptsCount: number; receiptsTotal: number; paymentsCount: number; paymentsTotal: number }>();

    periodTxns.forEach((t) => {
      const emp = t.recordedBy || 'S. Murthy (Cashier)';
      const cur = employeeMap.get(emp) || { receiptsCount: 0, receiptsTotal: 0, paymentsCount: 0, paymentsTotal: 0 };

      if (t.type === 'RECEIPT') {
        cur.receiptsCount++;
        cur.receiptsTotal += t.moneyIn;
      } else if (t.type === 'PAYMENT') {
        cur.paymentsCount++;
        cur.paymentsTotal += t.moneyOut;
      }
      employeeMap.set(emp, cur);
    });

    let totalCollectionsEmp = 0;
    let totalPaymentsEmp = 0;

    const rows = Array.from(employeeMap.entries()).map(([employeeName, data], idx) => {
      totalCollectionsEmp += data.receiptsTotal;
      totalPaymentsEmp += data.paymentsTotal;
      const netCash = data.receiptsTotal - data.paymentsTotal;

      return {
        sno: idx + 1,
        employeeName,
        receiptsCount: data.receiptsCount,
        receiptsTotal: data.receiptsTotal,
        paymentsCount: data.paymentsCount,
        paymentsTotal: data.paymentsTotal,
        netCash,
      };
    });

    const csvHeaders = ['S.No', 'Employee / Cashier', 'Receipts Count', 'Collections (INR)', 'Payments Count', 'Payments (INR)', 'Net Handover (INR)'];
    const csvRows = rows.map((r) => [r.sno, r.employeeName, r.receiptsCount, r.receiptsTotal, r.paymentsCount, r.paymentsTotal, r.netCash]);

    return {
      reportType,
      title: 'Employee Collection & Counter Tally Report',
      subtitle: 'Staff-wise reconciliation of cash and bank collections, payments issued and daily counter tally.',
      periodText,
      generatedAt,
      summaryCards: [
        { title: 'Total Collections Logged', value: formatIndianCurrency(totalCollectionsEmp), subtitle: 'Recorded across staff', color: 'emerald' },
        { title: 'Total Payments Processed', value: formatIndianCurrency(totalPaymentsEmp), subtitle: 'Disbursed vouchers', color: 'rose' },
        { title: 'Net Counter Balance', value: formatIndianCurrency(totalCollectionsEmp - totalPaymentsEmp), subtitle: 'Surplus cash flow', color: 'blue' },
        { title: 'Employees Active', value: String(rows.length), subtitle: 'Cashiers & accountants', color: 'slate' },
      ],
      columns: [
        { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
        { key: 'employeeName', label: 'Employee / Cashier Name' },
        { key: 'receiptsCount', label: 'Receipts #', width: 'w-24', align: 'center' },
        { key: 'receiptsTotal', label: 'Collections (₹)', width: 'w-32', align: 'right' },
        { key: 'paymentsCount', label: 'Vouchers #', width: 'w-24', align: 'center' },
        { key: 'paymentsTotal', label: 'Payments (₹)', width: 'w-32', align: 'right' },
        { key: 'netCash', label: 'Net Cash Handover (₹)', width: 'w-36', align: 'right' },
      ],
      rows,
      totalRow: {
        employeeName: 'ALL EMPLOYEES CONSOLIDATED',
        receiptsCount: rows.reduce((s, r) => s + r.receiptsCount, 0),
        receiptsTotal: totalCollectionsEmp,
        paymentsCount: rows.reduce((s, r) => s + r.paymentsCount, 0),
        paymentsTotal: totalPaymentsEmp,
        netCash: totalCollectionsEmp - totalPaymentsEmp,
      },
      csvHeaders,
      csvRows,
    };
  }

  // 9. EXPENSE CATEGORY REPORT
  // Default to EXPENSE_CATEGORY
  const expenses = transactions.filter((t) => t.type === 'PAYMENT' && matchTxn(t));
  const categoryMap = new Map<string, { count: number; total: number; largest: number }>();

  let totalExpensesAll = 0;
  expenses.forEach((p) => {
    const cat = p.category || 'Office Expenses';
    totalExpensesAll += p.moneyOut;
    const cur = categoryMap.get(cat) || { count: 0, total: 0, largest: 0 };
    cur.count++;
    cur.total += p.moneyOut;
    cur.largest = Math.max(cur.largest, p.moneyOut);
    categoryMap.set(cat, cur);
  });

  const rows = Array.from(categoryMap.entries()).map(([category, data], idx) => {
    const share = totalExpensesAll > 0 ? ((data.total / totalExpensesAll) * 100).toFixed(1) : '0';
    return {
      sno: idx + 1,
      category,
      count: data.count,
      total: data.total,
      share: `${share}%`,
      largest: data.largest,
    };
  });

  const sortedRows = rows.sort((a, b) => b.total - a.total);
  const highestCat = sortedRows.length > 0 ? sortedRows[0].category : 'None';

  const csvHeaders = ['S.No', 'Expense Category', 'Vouchers Count', 'Total Spent (INR)', 'Share (%)', 'Largest Single Payment (INR)'];
  const csvRows = sortedRows.map((r) => [r.sno, r.category, r.count, r.total, r.share, r.largest]);

  return {
    reportType: 'EXPENSE_CATEGORY',
    title: 'Expense Category & Operational Overheads Report',
    subtitle: 'Cost-center breakdown of office overheads, salaries, utilities, rent and maintenance expenditures.',
    periodText,
    generatedAt,
    summaryCards: [
      { title: 'Total Operating Expenses', value: formatIndianCurrency(totalExpensesAll), subtitle: 'Consolidated overheads', color: 'rose' },
      { title: 'Highest Expense Category', value: highestCat, subtitle: sortedRows[0] ? formatIndianCurrency(sortedRows[0].total) : '₹ 0', color: 'indigo' },
      { title: 'Expense Vouchers', value: String(expenses.length), subtitle: 'Disbursed transactions', color: 'slate' },
      { title: 'Active Expense Heads', value: String(categoryMap.size), subtitle: 'Budget line items', color: 'blue' },
    ],
    columns: [
      { key: 'sno', label: 'S.No', width: 'w-12', align: 'center' },
      { key: 'category', label: 'Expense Category / Budget Head' },
      { key: 'count', label: 'Vouchers Count', width: 'w-28', align: 'center' },
      { key: 'total', label: 'Total Spent (₹)', width: 'w-36', align: 'right' },
      { key: 'share', label: 'Share (%)', width: 'w-24', align: 'center' },
      { key: 'largest', label: 'Largest Voucher (₹)', width: 'w-36', align: 'right' },
    ],
    rows: sortedRows,
    totalRow: {
      category: 'TOTAL OPERATIONAL EXPENDITURES',
      count: expenses.length,
      total: totalExpensesAll,
      share: '100%',
    },
    csvHeaders,
    csvRows,
  };
};
