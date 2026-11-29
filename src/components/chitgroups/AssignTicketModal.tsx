import React, { useState, useEffect } from 'react';
import { X, UserCheck, AlertCircle, CheckCircle2, Search, Ticket, ShieldAlert } from 'lucide-react';
import { useAccounting } from '@/context/AccountingContext';
import { Customer } from '@/data/mockCustomers';
import { formatIndianCurrency } from '@/utils/formatters';

interface AssignTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupCode: string;
  preselectedTicket?: string | null;
  onAssigned?: (ticketNumber: string, customerId: string) => void;
}

export const AssignTicketModal: React.FC<AssignTicketModalProps> = ({
  isOpen,
  onClose,
  groupCode,
  preselectedTicket,
  onAssigned,
}) => {
  const { chitGroups, customers, assignTicket } = useAccounting();

  const group = chitGroups.find((g) => g.groupCode === groupCode);

  const [ticketNumber, setTicketNumber] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Available tickets for this group
  const availableTickets = group?.tickets.filter((t) => t.status === 'Available') || [];
  const allocatedTickets = group?.tickets.filter((t) => t.status === 'Allocated') || [];

  useEffect(() => {
    if (isOpen && group) {
      if (preselectedTicket) {
        setTicketNumber(preselectedTicket);
      } else if (availableTickets.length > 0) {
        setTicketNumber(availableTickets[0].ticketNumber);
      } else {
        setTicketNumber('');
      }

      setCustomerSearch('');
      setSelectedCustomer(null);
      setShowCustomerDropdown(false);
      setRemarks('');
      setError(null);
    }
  }, [isOpen, groupCode, preselectedTicket]);

  if (!isOpen || !group) return null;

  // Filter customers for dropdown search
  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  // Check if selected ticket is already occupied (duplicate check)
  const isTicketAlreadyOccupied = allocatedTickets.some((t) => t.ticketNumber === ticketNumber);
  const occupiedTicketHolder = allocatedTickets.find((t) => t.ticketNumber === ticketNumber);

  // Count how many tickets the selected customer already holds in this group
  const customerTicketsInThisGroup = selectedCustomer
    ? group.tickets.filter((t) => t.customerId === selectedCustomer.id).map((t) => t.ticketNumber)
    : [];

  const handleSelectCustomer = (cust: Customer) => {
    setSelectedCustomer(cust);
    setCustomerSearch(cust.name);
    setShowCustomerDropdown(false);
    setError(null);
  };

  const handleConfirmAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketNumber) {
      setError('Please select a ticket number');
      return;
    }

    if (isTicketAlreadyOccupied) {
      setError(`Cannot allocate: Ticket ${ticketNumber} is already occupied by ${occupiedTicketHolder?.customerName || 'another subscriber'}. Duplicate allocation is prevented.`);
      return;
    }

    if (!selectedCustomer) {
      setError('Please select a registered customer to assign to this ticket');
      return;
    }

    const success = assignTicket(group.groupCode, ticketNumber, selectedCustomer.id, remarks.trim() || undefined);
    if (success) {
      if (onAssigned) {
        onAssigned(ticketNumber, selectedCustomer.id);
      }
      onClose();
    } else {
      setError('Failed to assign ticket: Ticket may have already been allocated.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Assign Ticket Slot</h2>
              <p className="text-xs text-slate-500">
                Scheme: <span className="font-mono font-bold text-blue-700">{group.groupCode}</span> &bull; {formatIndianCurrency(group.chitValue)} ({group.durationMonths} Mos)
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
        <form onSubmit={handleConfirmAssignment} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-300 p-3.5 text-rose-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed font-medium">{error}</div>
            </div>
          )}

          {/* Group Stats Quick Pill */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 block font-bold uppercase">Monthly Installment</span>
              <span className="font-mono font-bold text-emerald-700 text-sm">
                ₹ {group.monthlySubscription.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-bold uppercase">Occupancy Standing</span>
              <span className="font-mono font-bold text-slate-800 text-xs">
                {allocatedTickets.length} / {group.totalTickets} slots occupied ({availableTickets.length} vacant)
              </span>
            </div>
          </div>

          {/* Ticket Selection */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Select Ticket Slot <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <select
                value={ticketNumber}
                onChange={(e) => {
                  setTicketNumber(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-200/80 bg-white py-2 px-3 font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
              >
                <optgroup label="Vacant Available Tickets (Recommended)">
                  {availableTickets.map((t) => (
                    <option key={t.ticketNumber} value={t.ticketNumber}>
                      {t.ticketNumber} — Available (Vacant)
                    </option>
                  ))}
                </optgroup>
                {allocatedTickets.length > 0 && (
                  <optgroup label="Currently Occupied Tickets (Duplicate Guard)">
                    {allocatedTickets.map((t) => (
                      <option key={t.ticketNumber} value={t.ticketNumber} disabled>
                        {t.ticketNumber} — Occupied ({t.customerName})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            {isTicketAlreadyOccupied && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 bg-rose-50 p-2 rounded border border-rose-200">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Ticket is occupied by {occupiedTicketHolder?.customerName}. Cannot duplicate.</span>
              </div>
            )}
          </div>

          {/* Searchable Customer Selection */}
          <div className="relative">
            <label className="block font-bold text-slate-700 mb-1">
              Select Subscriber <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setSelectedCustomer(null);
                  setShowCustomerDropdown(true);
                  setError(null);
                }}
                onFocus={() => setShowCustomerDropdown(true)}
                placeholder="Search registered subscriber by name, mobile, ID..."
                className="w-full rounded border border-slate-300 bg-white py-2 pl-9 pr-8 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
              />
              {selectedCustomer && (
                <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
              )}
            </div>

            {/* Dropdown search list */}
            {showCustomerDropdown && filteredCustomers.length > 0 && (
              <div className="absolute left-0 right-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-lg text-xs divide-y divide-slate-100">
                <div className="bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 uppercase">
                  Select Subscriber:
                </div>
                {filteredCustomers.map((c) => (
                  <div
                    key={c.id}
                    onMouseDown={() => handleSelectCustomer(c)}
                    className="flex items-center justify-between px-3 py-2 hover:bg-blue-50 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900">{c.name}</span>
                        <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-200">
                          {c.id}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        +91 {c.phone} &bull; {c.city}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-mono font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        {c.subscriptions?.length || 0} active chit(s)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Multiple Tickets Info Banner */}
          {selectedCustomer && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-blue-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <UserCheck className="h-4 w-4 text-blue-600" />
                <span>Selected: {selectedCustomer.name} ({selectedCustomer.id})</span>
              </div>
              <div className="text-[11px] text-blue-700 leading-relaxed">
                {customerTicketsInThisGroup.length > 0 ? (
                  <span>
                    This customer already holds <strong>{customerTicketsInThisGroup.length} ticket(s)</strong> ({customerTicketsInThisGroup.join(', ')}) in this group. Multi-ticket holding is permitted.
                  </span>
                ) : (
                  <span>First ticket assignment in this scheme for this customer.</span>
                )}
              </div>
            </div>
          )}

          {/* Remarks */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Office Remarks (Optional)</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Assigned on referral, surety documents verified"
              className="w-full rounded border border-slate-300 bg-white py-1.5 px-3 text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/80 px-6 py-4">
          <div className="text-[11px] text-slate-500">
            {availableTickets.length > 0 ? `${availableTickets.length} vacant ticket(s) available` : 'All tickets occupied'}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isTicketAlreadyOccupied || !ticketNumber || !selectedCustomer}
              onClick={handleConfirmAssignment}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors ${
                isTicketAlreadyOccupied || !ticketNumber || !selectedCustomer
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirm Ticket Allotment</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
