import React, { useState, useEffect } from 'react';
import { X, Layers, AlertCircle, Save, CheckCircle2, ShieldCheck, Calendar, DollarSign } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { ChitGroup } from '@/data/mockChitGroups';

interface CreateChitGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (group: ChitGroup) => void;
  groupToEdit?: ChitGroup | null;
}

export const CreateChitGroupModal: React.FC<CreateChitGroupModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  groupToEdit,
}) => {
  const { chitGroups, addChitGroup, updateChitGroup } = useAccounting();

  // Form state
  const [groupCode, setGroupCode] = useState('');
  const [chitValue, setChitValue] = useState<number | string>(200000);
  const [durationMonths, setDurationMonths] = useState<number | string>(50);
  const [totalTickets, setTotalTickets] = useState<number | string>(50);
  const [monthlySubscription, setMonthlySubscription] = useState<number | string>(4000);
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2031-01-01');
  const [monthlyDueDate, setMonthlyDueDate] = useState<number>(10);
  const [regRefNumber, setRegRefNumber] = useState('');
  const [status, setStatus] = useState<ChitGroup['status']>('Active');
  const [remarks, setRemarks] = useState('');

  // Validation
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Auto calculate monthly subscription and end date when value, duration or start date change
  const handleChitValueChange = (val: string) => {
    const num = Number(val);
    setChitValue(val);
    const months = Number(durationMonths);
    if (num > 0 && months > 0) {
      setMonthlySubscription(Math.round(num / months));
    }
  };

  const handleDurationChange = (val: string) => {
    const months = Number(val);
    setDurationMonths(val);
    setTotalTickets(val); // Standard chit fund rule: tickets count equals duration in months

    const valNum = Number(chitValue);
    if (valNum > 0 && months > 0) {
      setMonthlySubscription(Math.round(valNum / months));
    }

    // Auto-calculate tentative end date
    if (startDate && months > 0) {
      const start = new Date(startDate);
      if (!isNaN(start.getTime())) {
        start.setMonth(start.getMonth() + months);
        setEndDate(start.toISOString().slice(0, 10));
      }
    }
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    const months = Number(durationMonths);
    if (val && months > 0) {
      const start = new Date(val);
      if (!isNaN(start.getTime())) {
        start.setMonth(start.getMonth() + months);
        setEndDate(start.toISOString().slice(0, 10));
      }
    }
  };

  const handleGroupCodeChange = (val: string) => {
    const code = val.trim().toUpperCase();
    setGroupCode(code);

    if (code) {
      const existing = chitGroups.find(
        (g) => g.groupCode === code && (!groupToEdit || g.groupCode !== groupToEdit.groupCode)
      );
      if (existing) {
        setDuplicateWarning(`Warning: Chit Group Code "${code}" already exists! Group codes must be unique.`);
      } else {
        setDuplicateWarning(null);
      }
    } else {
      setDuplicateWarning(null);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (groupToEdit) {
        // Edit mode
        setGroupCode(groupToEdit.groupCode);
        setChitValue(groupToEdit.chitValue);
        setDurationMonths(groupToEdit.durationMonths);
        setTotalTickets(groupToEdit.totalTickets);
        setMonthlySubscription(groupToEdit.monthlySubscription);
        setStartDate(groupToEdit.startDate);
        setEndDate(groupToEdit.endDate);
        setMonthlyDueDate(groupToEdit.monthlyDueDate);
        setRegRefNumber(groupToEdit.regRefNumber);
        setStatus(groupToEdit.status);
        setRemarks(groupToEdit.remarks || '');
      } else {
        // Create new mode
        const defaultCode = `SK-${String(chitGroups.length + 1).padStart(3, '0')}`;
        setGroupCode(defaultCode);
        setChitValue(200000);
        setDurationMonths(50);
        setTotalTickets(50);
        setMonthlySubscription(4000);
        setStartDate('2026-12-01');
        setEndDate('2031-01-01');
        setMonthlyDueDate(10);
        setRegRefNumber(`DR/CF/VSP/2026/${String(chitGroups.length + 10).padStart(2, '0')}`);
        setStatus('Active');
        setRemarks('');
      }

      setErrors({});
      setDuplicateWarning(null);
    }
  }, [isOpen, groupToEdit, chitGroups.length]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const errs: { [key: string]: string } = {};

    if (!groupCode.trim()) {
      errs.groupCode = 'Unique group code is required';
    } else if (
      !groupToEdit &&
      chitGroups.some((g) => g.groupCode.toLowerCase() === groupCode.trim().toLowerCase())
    ) {
      errs.groupCode = 'Group code already exists';
    }

    const valNum = Number(chitValue);
    if (!chitValue || isNaN(valNum) || valNum <= 0) {
      errs.chitValue = 'Valid chit value required';
    }

    const durNum = Number(durationMonths);
    if (!durationMonths || isNaN(durNum) || durNum <= 0) {
      errs.durationMonths = 'Valid duration in months required';
    }

    const tktNum = Number(totalTickets);
    if (!totalTickets || isNaN(tktNum) || tktNum <= 0) {
      errs.totalTickets = 'Valid number of tickets required';
    }

    const subNum = Number(monthlySubscription);
    if (!monthlySubscription || isNaN(subNum) || subNum <= 0) {
      errs.monthlySubscription = 'Valid monthly installment required';
    }

    if (!startDate) errs.startDate = 'Commencement date required';
    if (!endDate) errs.endDate = 'End date required';
    if (!regRefNumber.trim()) errs.regRefNumber = 'Sanction/Registration reference required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (groupToEdit) {
      const updatedData: Partial<ChitGroup> = {
        chitValue: Number(chitValue),
        durationMonths: Number(durationMonths),
        totalTickets: Number(totalTickets),
        monthlySubscription: Number(monthlySubscription),
        startDate,
        endDate,
        monthlyDueDate: Number(monthlyDueDate),
        regRefNumber: regRefNumber.trim(),
        status,
        remarks: remarks.trim() || undefined,
      };

      updateChitGroup(groupToEdit.groupCode, updatedData);
      onSaved({ ...groupToEdit, ...updatedData } as ChitGroup);
      onClose();
    } else {
      const created = addChitGroup({
        groupCode: groupCode.trim().toUpperCase(),
        chitValue: Number(chitValue),
        durationMonths: Number(durationMonths),
        totalTickets: Number(totalTickets),
        monthlySubscription: Number(monthlySubscription),
        startDate,
        endDate,
        monthlyDueDate: Number(monthlyDueDate),
        regRefNumber: regRefNumber.trim(),
        status,
        remarks: remarks.trim() || undefined,
      });

      onSaved(created);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {groupToEdit ? `Edit Chit Scheme: ${groupToEdit.groupCode}` : 'Create New Chit Group Scheme'}
              </h2>
              <p className="text-xs text-slate-500">
                Configure scheme pot value, duration, monthly subscription dues and statutory registration details.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {duplicateWarning && (
            <div className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-amber-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed font-medium">{duplicateWarning}</div>
            </div>
          )}

          {/* Section 1: Core Scheme Parameters */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[11px]">
              <DollarSign className="h-3.5 w-3.5 text-blue-600" />
              <span>1. Scheme Identification & Financial Terms</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Unique Group Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={groupCode}
                  disabled={!!groupToEdit}
                  onChange={(e) => handleGroupCodeChange(e.target.value)}
                  placeholder="e.g. SK-001 or SKC-5L-50M"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-bold text-slate-900 uppercase focus:outline-none ${
                    groupToEdit ? 'bg-slate-100 cursor-not-allowed' : ''
                  } ${
                    errors.groupCode ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.groupCode && <p className="mt-1 text-[11px] text-rose-600">{errors.groupCode}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Total Chit Pot Value (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={chitValue}
                  onChange={(e) => handleChitValueChange(e.target.value)}
                  placeholder="200000"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-bold text-blue-700 focus:outline-none ${
                    errors.chitValue ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.chitValue && <p className="mt-1 text-[11px] text-rose-600">{errors.chitValue}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Duration (Months) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={durationMonths}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  placeholder="50"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-medium text-slate-900 focus:outline-none ${
                    errors.durationMonths ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.durationMonths && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.durationMonths}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Total Ticket Slots <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={totalTickets}
                  onChange={(e) => setTotalTickets(e.target.value)}
                  placeholder="50"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-medium text-slate-900 focus:outline-none ${
                    errors.totalTickets ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.totalTickets && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.totalTickets}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Gross Monthly Subscription (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={monthlySubscription}
                  onChange={(e) => setMonthlySubscription(e.target.value)}
                  placeholder="4000"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-bold text-emerald-700 focus:outline-none ${
                    errors.monthlySubscription
                      ? 'border-rose-400 bg-rose-50/50'
                      : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.monthlySubscription && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.monthlySubscription}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Monthly Due Date (Day of Month)
                </label>
                <select
                  value={monthlyDueDate}
                  onChange={(e) => setMonthlyDueDate(Number(e.target.value))}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value={1}>1st of every month</option>
                  <option value={5}>5th of every month</option>
                  <option value={10}>10th of every month</option>
                  <option value={15}>15th of every month</option>
                  <option value={20}>20th of every month</option>
                  <option value={25}>25th of every month</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Statutory Timeline & Registration */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[11px]">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              <span>2. Timeline, Sanction Reference & Status</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Commencement Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.startDate ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.startDate && <p className="mt-1 text-[11px] text-rose-600">{errors.startDate}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Estimated End Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.endDate ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.endDate && <p className="mt-1 text-[11px] text-rose-600">{errors.endDate}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Scheme Operational Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ChitGroup['status'])}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="Active">Active (Currently Running)</option>
                  <option value="Upcoming">Upcoming (In Formation / Enrolling)</option>
                  <option value="Completed">Completed (Audited & Closed)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Registration / Sanction Reference # <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <ShieldCheck className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={regRefNumber}
                    onChange={(e) => setRegRefNumber(e.target.value)}
                    placeholder="e.g. DR/CF/VSP/2026/01"
                    className={`w-full rounded border py-1.5 pl-8 pr-3 font-mono text-slate-900 focus:outline-none ${
                      errors.regRefNumber
                        ? 'border-rose-400 bg-rose-50/50'
                        : 'border-slate-300 bg-white focus:border-blue-600'
                    }`}
                  />
                </div>
                {errors.regRefNumber && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.regRefNumber}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Internal Scheme Notes / Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Main Road Gajuwaka commercial merchants group"
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/50 px-6 py-4">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Scheme slots will be created automatically in available state.</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 shadow-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{groupToEdit ? 'Update Scheme' : 'Launch Chit Group'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
