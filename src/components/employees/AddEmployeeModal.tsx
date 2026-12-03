import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  AlertCircle,
  Save,
  ShieldCheck,
  Phone,
  Mail,
  Briefcase,
  Calendar,
  MapPin,
  FileText,
} from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { getTodayISO } from '@/utils/formatters';
import { Employee, EmployeeRole } from '@/data/mockEmployees';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (employee: Employee) => void;
  employeeToEdit?: Employee | null;
}

const DESIGNATION_PRESETS = [
  'Branch Manager',
  'Senior Accountant',
  'Assistant Accountant',
  'Cashier & Counter Executive',
  'Field Collection Agent',
  'Office Assistant & Verifier',
];

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  employeeToEdit,
}) => {
  const { employees, addEmployee, updateEmployee } = useAccounting();

  // Form states
  const [empId, setEmpId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('Field Collection Agent');
  const [customDesignation, setCustomDesignation] = useState('');
  const [isCustomDesig, setIsCustomDesig] = useState(false);
  const [role, setRole] = useState<EmployeeRole>('Employee');
  const [joiningDate, setJoiningDate] = useState(() => getTodayISO());
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  // Validation
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Auto-generate next employee ID
  const computeNextId = (): string => {
    const numericIds = employees.map((e) => {
      const match = e.id.match(/\d+$/);
      return match ? parseInt(match[0], 10) : 0;
    });
    const maxNum = numericIds.length > 0 ? Math.max(...numericIds) : 6;
    return `EMP-${String(maxNum + 1).padStart(3, '0')}`;
  };

  useEffect(() => {
    if (isOpen) {
      if (employeeToEdit) {
        setEmpId(employeeToEdit.id);
        setName(employeeToEdit.name);
        setPhone(employeeToEdit.phone);
        setEmail(employeeToEdit.email || '');
        if (DESIGNATION_PRESETS.includes(employeeToEdit.designation)) {
          setDesignation(employeeToEdit.designation);
          setIsCustomDesig(false);
          setCustomDesignation('');
        } else {
          setDesignation('Other');
          setIsCustomDesig(true);
          setCustomDesignation(employeeToEdit.designation);
        }
        setRole(employeeToEdit.role);
        setJoiningDate(employeeToEdit.joiningDate);
        setStatus(employeeToEdit.status);
        setAddress(employeeToEdit.address || '');
        setNotes(employeeToEdit.notes || '');
      } else {
        // Reset form for new entry
        setEmpId(computeNextId());
        setName('');
        setPhone('');
        setEmail('');
        setDesignation('Field Collection Agent');
        setIsCustomDesig(false);
        setCustomDesignation('');
        setRole('Employee');
        setJoiningDate(getTodayISO());
        setStatus('Active');
        setAddress('');
        setNotes('');
      }
      setErrors({});
      setDuplicateWarning(null);
    }
  }, [isOpen, employeeToEdit, employees.length]);

  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);

    if (cleaned.length === 10) {
      const existing = employees.find(
        (e) => e.phone === cleaned && (!employeeToEdit || e.id !== employeeToEdit.id)
      );
      if (existing) {
        setDuplicateWarning(
          `Notice: Mobile number ${cleaned} is already registered under "${existing.name}" (${existing.id} - ${existing.designation}).`
        );
      } else {
        setDuplicateWarning(null);
      }
    } else {
      setDuplicateWarning(null);
    }
  };

  const validate = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!name.trim()) {
      newErrors.name = 'Employee full name is required';
    }

    if (!phone.trim()) {
      newErrors.phone = 'Mobile number is required';
    } else if (phone.length < 10) {
      newErrors.phone = 'Mobile number must be at least 10 digits';
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (isCustomDesig && !customDesignation.trim()) {
      newErrors.designation = 'Please specify employee designation';
    }

    if (!joiningDate) {
      newErrors.joiningDate = 'Joining date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const finalDesignation = isCustomDesig ? customDesignation.trim() : designation;

    if (employeeToEdit) {
      updateEmployee(employeeToEdit.id, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        designation: finalDesignation,
        role,
        joiningDate,
        status,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      onSaved({
        ...employeeToEdit,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        designation: finalDesignation,
        role,
        joiningDate,
        status,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    } else {
      const created = addEmployee({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        designation: finalDesignation,
        role,
        joiningDate,
        status,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      onSaved(created);
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 backdrop-blur-xs p-4 sm:p-6 animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4.5 bg-gradient-to-r from-slate-50 via-white to-slate-50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {employeeToEdit ? `Edit Staff Member — ${employeeToEdit.name}` : 'Add New Staff Member / Agent'}
              </h2>
              <p className="text-xs text-slate-500">
                {employeeToEdit
                  ? `Update employee profile, role permissions, and branch assignment`
                  : 'Register branch employee, cashier, accountant, or field collection agent'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {duplicateWarning && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>{duplicateWarning}</div>
            </div>
          )}

          {/* Section: Basic Identity */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
              Employment & Designation Details
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Employee ID */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employee Code
                </label>
                <input
                  type="text"
                  value={empId}
                  readOnly
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold text-slate-700 cursor-not-allowed"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Auto-assigned ID</span>
              </div>

              {/* Full Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. S. Murthy or Narendra Varma"
                  className={`w-full rounded-lg border px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.name ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
                  }`}
                />
                {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Designation */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Designation / Position <span className="text-red-500">*</span>
                </label>
                <select
                  value={isCustomDesig ? 'Other' : designation}
                  onChange={(e) => {
                    if (e.target.value === 'Other') {
                      setIsCustomDesig(true);
                    } else {
                      setIsCustomDesig(false);
                      setDesignation(e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {DESIGNATION_PRESETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  <option value="Other">Other (Custom Title)...</option>
                </select>

                {isCustomDesig && (
                  <input
                    type="text"
                    value={customDesignation}
                    onChange={(e) => setCustomDesignation(e.target.value)}
                    placeholder="Enter custom designation..."
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}
                {errors.designation && (
                  <p className="text-[11px] text-red-500 mt-1">{errors.designation}</p>
                )}
              </div>

              {/* Role & Permissions */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  System Role & Access Level <span className="text-red-500">*</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as EmployeeRole)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                >
                  <option value="Admin">Admin (Full Control, Settings & Approvals)</option>
                  <option value="Accountant">Accountant (Ledgers, Reports & Schemes)</option>
                  <option value="Employee">Employee (Cashier, Collections & Field View)</option>
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  {role === 'Admin' && '• Unrestricted access to all books, staff directory, and enterprise settings.'}
                  {role === 'Accountant' && '• Can record transactions, reconcile bank books, and manage customer schemes.'}
                  {role === 'Employee' && '• Permitted to record collections and vouchers for assigned branch route.'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Joining Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-slate-500" />
                  Joining Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              {/* Account Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Status
                </label>
                <div className="flex items-center gap-4 mt-2">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="empStatus"
                      value="Active"
                      checked={status === 'Active'}
                      onChange={() => setStatus('Active')}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="font-semibold text-emerald-700">Active</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="empStatus"
                      value="Inactive"
                      checked={status === 'Inactive'}
                      onChange={() => setStatus('Inactive')}
                      className="text-slate-500 focus:ring-slate-400"
                    />
                    <span className="font-semibold text-slate-600">Inactive / Deactivated</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Contact & Communication */}
          <div className="space-y-4 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              Contact Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Phone */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-medium text-slate-400">+91</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="98480 12345"
                    className={`w-full rounded-lg border pl-11 pr-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.phone ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
                    }`}
                  />
                </div>
                {errors.phone && <p className="text-[11px] text-red-500 mt-1">{errors.phone}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Mail className="h-3 w-3 text-slate-400" />
                  Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@sivakaverichits.com"
                  className={`w-full rounded-lg border px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.email ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
                  }`}
                />
                {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email}</p>}
              </div>
            </div>

            {/* Residential Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                Residential Address / Location
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="D.No., Street, Colony, Village / Area, Visakhapatnam..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Notes / Route Assignment */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <FileText className="h-3 w-3 text-slate-400" />
                Route Assignment & Internal Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Counter cashier, Gajuwaka Main Road route, Steel Plant sector collector"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4 mt-6">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Role-based access credentials audit logged</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-200/80 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-6 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
              >
                <Save className="h-4 w-4" />
                {employeeToEdit ? 'Save Employee Profile' : 'Add Staff Member'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};