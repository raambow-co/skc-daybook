import React, { useState, useEffect } from 'react';
import { X, UserPlus, AlertCircle, Save, CheckCircle2, ShieldCheck, Phone, MapPin, UserCheck } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Customer } from '@/data/mockCustomers';
import { getTodayISO } from '@/utils/formatters';

interface AddCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (customer: Customer) => void;
  customerToEdit?: Customer | null;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  customerToEdit,
}) => {
  const { customers, chitGroups, addCustomer, updateCustomer, getNextCustomerId } = useAccounting();

  // Form states
  const [customerId, setCustomerId] = useState('');
  const [name, setName] = useState('');
  const [fatherOrSpouseName, setFatherOrSpouseName] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Visakhapatnam');
  const [district, setDistrict] = useState('Visakhapatnam');
  const [pinCode, setPinCode] = useState('530026');
  const [registrationDate, setRegistrationDate] = useState(() => getTodayISO());

  // Nominee states
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelation, setNomineeRelation] = useState('Spouse');
  const [nomineePhone, setNomineePhone] = useState('');

  // KYC and status
  const [kycStatus, setKycStatus] = useState<Customer['kycStatus']>('Verified');
  const [status, setStatus] = useState<Customer['status']>('Active');

  // Chit subscription
  const [chitGroup, setChitGroup] = useState('SKC-5L-50M');
  const [ticketNumber, setTicketNumber] = useState('TK-25');
  const [monthlyInstallment, setMonthlyInstallment] = useState<number>(10000);

  // Remarks
  const [remarks, setRemarks] = useState('');

  // Validation
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // When chit group changes, auto-fill standard installment
  const handleChitGroupChange = (groupCode: string) => {
    setChitGroup(groupCode);
    const matched = chitGroups.find((g) => g.groupCode === groupCode);
    if (matched && matched.monthlySubscription > 0) {
      setMonthlyInstallment(matched.monthlySubscription);
    }
  };

  // Realtime duplicate phone check
  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);

    if (cleaned.length === 10) {
      const existing = customers.find(
        (c) => c.phone === cleaned && (!customerToEdit || c.id !== customerToEdit.id)
      );
      if (existing) {
        setDuplicateWarning(
          `Notice: Mobile number ${cleaned} is already registered under "${existing.name}" (${existing.id}).`
        );
      } else {
        setDuplicateWarning(null);
      }
    } else {
      setDuplicateWarning(null);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (customerToEdit) {
        // Edit mode
        setCustomerId(customerToEdit.id);
        setName(customerToEdit.name);
        setFatherOrSpouseName(customerToEdit.fatherOrSpouseName);
        setPhone(customerToEdit.phone);
        setAltPhone(customerToEdit.altPhone || '');
        setEmail(customerToEdit.email || '');
        setAddress(customerToEdit.address);
        setCity(customerToEdit.city);
        setDistrict(customerToEdit.district);
        setPinCode(customerToEdit.pinCode);
        setRegistrationDate(customerToEdit.registrationDate);

        setNomineeName(customerToEdit.nomineeName);
        setNomineeRelation(customerToEdit.nomineeRelation);
        setNomineePhone(customerToEdit.nomineePhone || '');

        setKycStatus(customerToEdit.kycStatus);
        setStatus(customerToEdit.status);

        const sub = customerToEdit.subscriptions?.[0];
        setChitGroup(sub?.chitGroup || customerToEdit.chitGroup || 'SKC-5L-50M');
        setTicketNumber(sub?.ticketNumber || customerToEdit.ticketNumber || 'TK-01');
        setMonthlyInstallment(sub?.monthlyInstallment || customerToEdit.monthlyInstallment || 10000);

        setRemarks(customerToEdit.remarks || '');
      } else {
        // Add new mode
        setCustomerId(getNextCustomerId());
        setName('');
        setFatherOrSpouseName('');
        setPhone('');
        setAltPhone('');
        setEmail('');
        setAddress('');
        setCity('Visakhapatnam');
        setDistrict('Visakhapatnam');
        setPinCode('530026');
        setRegistrationDate(getTodayISO());

        setNomineeName('');
        setNomineeRelation('Spouse');
        setNomineePhone('');

        setKycStatus('Verified');
        setStatus('Active');

        setChitGroup('SKC-5L-50M');
        setTicketNumber('TK-25');
        setMonthlyInstallment(10000);
        setRemarks('');
      }

      setErrors({});
      setDuplicateWarning(null);
    }
  }, [isOpen, customerToEdit, getNextCustomerId]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const errs: { [key: string]: string } = {};

    if (!name.trim()) errs.name = 'Full customer name is required';
    if (!fatherOrSpouseName.trim()) errs.fatherOrSpouseName = 'Father / Spouse name is required';

    if (!phone.trim()) {
      errs.phone = 'Mobile number is required';
    } else if (phone.length !== 10) {
      errs.phone = 'Mobile number must be exactly 10 digits';
    }

    if (!address.trim()) errs.address = 'Residential address is required';
    if (!city.trim()) errs.city = 'Village / City is required';
    if (!district.trim()) errs.district = 'District is required';
    if (!pinCode.trim() || pinCode.length !== 6) errs.pinCode = 'Valid 6-digit PIN code required';

    if (!nomineeName.trim()) errs.nomineeName = 'Nominee name is required for chit registration';

    if (!ticketNumber.trim()) errs.ticketNumber = 'Ticket number is required';
    if (!monthlyInstallment || monthlyInstallment <= 0) errs.monthlyInstallment = 'Valid installment required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const subscriptions = [
      {
        chitGroup,
        ticketNumber: ticketNumber.trim().toUpperCase(),
        monthlyInstallment: Number(monthlyInstallment),
        status: 'Active' as const,
      },
    ];

    if (customerToEdit) {
      const updatedData: Partial<Customer> = {
        name: name.trim(),
        fatherOrSpouseName: fatherOrSpouseName.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        district: district.trim(),
        pinCode: pinCode.trim(),
        registrationDate,
        nomineeName: nomineeName.trim(),
        nomineeRelation: nomineeRelation.trim(),
        nomineePhone: nomineePhone.trim() || undefined,
        kycStatus,
        status,
        subscriptions,
        chitGroup,
        ticketNumber: ticketNumber.trim().toUpperCase(),
        monthlyInstallment: Number(monthlyInstallment),
        remarks: remarks.trim() || undefined,
      };

      updateCustomer(customerToEdit.id, updatedData);
      onSaved({ ...customerToEdit, ...updatedData } as Customer);
      onClose();
    } else {
      const created = addCustomer({
        name: name.trim(),
        fatherOrSpouseName: fatherOrSpouseName.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        district: district.trim(),
        pinCode: pinCode.trim(),
        registrationDate,
        nomineeName: nomineeName.trim(),
        nomineeRelation: nomineeRelation.trim(),
        nomineePhone: nomineePhone.trim() || undefined,
        kycStatus,
        status,
        subscriptions,
        chitGroup,
        ticketNumber: ticketNumber.trim().toUpperCase(),
        monthlyInstallment: Number(monthlyInstallment),
        remarks: remarks.trim() || undefined,
      });

      onSaved(created);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {customerToEdit ? 'Edit Subscriber Dossier' : 'Enroll New Subscriber'}
              </h2>
              <p className="text-xs text-slate-500">
                Register customer KYC, surety contact details and allocate to active chit fund scheme.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono font-bold">
              ID: {customerId}
            </div>
            <button
              onClick={onClose}
              type="button"
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {duplicateWarning && (
            <div className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-amber-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed font-medium">{duplicateWarning}</div>
            </div>
          )}

          {/* Section 1: Personal & Contact Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[11px]">
              <Phone className="h-3.5 w-3.5 text-blue-600" />
              <span>1. Subscriber Identification & Contact</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Full Customer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. P. Venkata Ramana"
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.name ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.name && <p className="mt-1 text-[11px] text-rose-600">{errors.name}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Father's / Spouse's Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={fatherOrSpouseName}
                  onChange={(e) => setFatherOrSpouseName(e.target.value)}
                  placeholder="e.g. P. Narayana Murthy"
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.fatherOrSpouseName ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.fatherOrSpouseName && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.fatherOrSpouseName}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Primary Mobile Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs">+91</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="9848112233"
                    className={`w-full rounded border py-1.5 pl-10 pr-3 font-mono font-medium text-slate-900 focus:outline-none ${
                      errors.phone ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                    }`}
                  />
                </div>
                {errors.phone && <p className="mt-1 text-[11px] text-rose-600">{errors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Alternative Phone (Optional)</label>
                <input
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="e.g. 9440123456"
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ramana@gmail.com"
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Registration Date</label>
                <input
                  type="date"
                  value={registrationDate}
                  onChange={(e) => setRegistrationDate(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Residential Address */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[11px]">
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
              <span>2. Residential Address</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Door No, Street & Area <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="D.No: 14-3-22, Market Yard Road"
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.address ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.address && <p className="mt-1 text-[11px] text-rose-600">{errors.address}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Village / Town / City <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Visakhapatnam"
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.city ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.city && <p className="mt-1 text-[11px] text-rose-600">{errors.city}</p>}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  PIN Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={pinCode}
                  maxLength={6}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="530026"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-medium text-slate-900 focus:outline-none ${
                    errors.pinCode ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.pinCode && <p className="mt-1 text-[11px] text-rose-600">{errors.pinCode}</p>}
              </div>
            </div>
          </div>

          {/* Section 3: Chit Scheme Assignment */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              <span>3. Chit Scheme & Ticket Assignment</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Chit Group Scheme <span className="text-rose-500">*</span>
                </label>
                <select
                  value={chitGroup}
                  onChange={(e) => handleChitGroupChange(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {chitGroups.map((g) => (
                    <option key={g.groupCode} value={g.groupCode}>
                      {g.groupCode} (₹ {(g.chitValue / 100000).toFixed(0)} Lakhs &bull; {g.durationMonths} Mos)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Ticket Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={ticketNumber}
                  onChange={(e) => setTicketNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. TK-25"
                  className={`w-full rounded border py-1.5 px-3 font-mono font-bold text-slate-900 focus:outline-none ${
                    errors.ticketNumber ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.ticketNumber && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.ticketNumber}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Monthly Installment (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={monthlyInstallment}
                  onChange={(e) => setMonthlyInstallment(Number(e.target.value))}
                  placeholder="10000"
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-mono font-bold text-emerald-700 focus:outline-none focus:border-blue-600"
                />
                {errors.monthlyInstallment && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.monthlyInstallment}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Nominee Details & KYC Status */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[11px]">
              <UserCheck className="h-3.5 w-3.5 text-blue-600" />
              <span>4. Nominee Particulars & KYC Verification</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominee Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={nomineeName}
                  onChange={(e) => setNomineeName(e.target.value)}
                  placeholder="e.g. P. Sunitha"
                  className={`w-full rounded border py-1.5 px-3 font-medium text-slate-900 focus:outline-none ${
                    errors.nomineeName ? 'border-rose-400 bg-rose-50/50' : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errors.nomineeName && (
                  <p className="mt-1 text-[11px] text-rose-600">{errors.nomineeName}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Relationship to Subscriber</label>
                <select
                  value={nomineeRelation}
                  onChange={(e) => setNomineeRelation(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="Spouse">Spouse (Wife / Husband)</option>
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Son">Son</option>
                  <option value="Daughter">Daughter</option>
                  <option value="Brother">Brother</option>
                  <option value="Sister">Sister</option>
                  <option value="Other">Other Family Relative</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nominee Phone Number</label>
                <input
                  type="tel"
                  value={nomineePhone}
                  onChange={(e) => setNomineePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="e.g. 9848112234"
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">KYC Verification Status</label>
                <select
                  value={kycStatus}
                  onChange={(e) => setKycStatus(e.target.value as Customer['kycStatus'])}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="Verified">Verified (Aadhaar / PAN & Photo Complete)</option>
                  <option value="Pending Document">Pending Document (Awaiting Signature / KYC)</option>
                  <option value="Under Review">Under Review (Surety Verification In Progress)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Standing Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Customer['status'])}
                  className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="Active">Active (Eligible for Monthly Bidding)</option>
                  <option value="Inactive">Inactive (Suspended / Closed)</option>
                </select>
              </div>
            </div>

            <div className="pt-2">
              <label className="block font-bold text-slate-700 mb-1">Internal Remarks / Office Notes</label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Local shop owner, reference given by K. Venkata Rao. Payout bank SBI Gajuwaka."
                className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 font-medium text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/50 px-6 py-4">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Subscriber profile is immediately stored in local registry.</span>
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
              <span>{customerToEdit ? 'Update Customer' : 'Save Subscriber'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
