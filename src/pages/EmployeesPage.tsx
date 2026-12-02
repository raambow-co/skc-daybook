import React, { useState, useMemo } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Plus,
  Download,
  Search,
  Filter,
  Edit2,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  KeyRound,
  Check,
  X,
  Briefcase,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { useAccounting } from '@/context/AccountingContext';
import { Employee, EmployeeRole, ROLE_DEFINITIONS } from '@/data/mockEmployees';
import { AddEmployeeModal } from '@/components/employees/AddEmployeeModal';
import { exportToCSV } from '@/utils/csvExport';

export const EmployeesPage: React.FC = () => {
  const {
    employees,
    toggleEmployeeStatus,
    activeRole,
    setActiveRole,
    activeEmployee,
    setActiveEmployee,
  } = useAccounting();

  // Tab state
  const [activeTab, setActiveTab] = useState<'roster' | 'roles'>('roster');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState<Employee | null>(null);

  // Selected role for permissions matrix inspect
  const [inspectRole, setInspectRole] = useState<EmployeeRole>('Admin');

  // Toast / notification
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Metrics
  const totalEmployees = employees.length;
  const activeEmployees = employees.filter((e) => e.status === 'Active').length;
  const inactiveEmployees = employees.filter((e) => e.status === 'Inactive').length;
  const totalAdmins = employees.filter((e) => e.role === 'Admin' && e.status === 'Active').length;
  const totalAccountants = employees.filter((e) => e.role === 'Accountant' && e.status === 'Active').length;
  const totalFieldStaff = employees.filter((e) => e.role === 'Employee' && e.status === 'Active').length;

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (roleFilter !== 'ALL' && emp.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && emp.status !== statusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = emp.name.toLowerCase().includes(q);
        const matchId = emp.id.toLowerCase().includes(q);
        const matchPhone = emp.phone.includes(q);
        const matchDesig = emp.designation.toLowerCase().includes(q);
        const matchNotes = emp.notes?.toLowerCase().includes(q);
        if (!matchName && !matchId && !matchPhone && !matchDesig && !matchNotes) {
          return false;
        }
      }

      return true;
    });
  }, [employees, roleFilter, statusFilter, searchQuery]);

  // Date formatter
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  // Export Staff Directory CSV
  const handleExportCSV = () => {
    const headers = [
      'Employee ID',
      'Full Name',
      'Mobile Number',
      'Email',
      'Designation',
      'Role',
      'Joining Date',
      'Status',
      'Assigned Route / Notes',
      'Residential Address',
    ];

    const rows = filteredEmployees.map((e) => [
      e.id,
      e.name,
      e.phone,
      e.email || '-',
      e.designation,
      e.role,
      formatDate(e.joiningDate),
      e.status,
      e.notes || '-',
      e.address || '-',
    ]);

    exportToCSV(`skc_staff_directory_${new Date().toISOString().slice(0, 10)}`, headers, rows);
    showNotification('Staff directory exported to CSV successfully');
  };

  // Toggle status with notification
  const handleToggleStatus = (emp: Employee) => {
    toggleEmployeeStatus(emp.id);
    const newStatus = emp.status === 'Active' ? 'Deactivated' : 'Activated';
    showNotification(`${newStatus} account for ${emp.name} (${emp.id})`);
  };

  const getRoleBadge = (role: EmployeeRole) => {
    switch (role) {
      case 'Admin':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <KeyRound className="h-3 w-3 text-purple-600" />
            Admin
          </span>
        );
      case 'Accountant':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Briefcase className="h-3 w-3 text-blue-600" />
            Accountant
          </span>
        );
      case 'Employee':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <Users className="h-3 w-3 text-emerald-600" />
            Employee
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 shadow-xl animate-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        title="Employees & Access Management"
        subtitle="Maintain staff directory, field collection agents, counter cashiers, role security credentials, and system privileges."
        breadcrumbs={[
          { label: 'Administration' },
          { label: 'Employees & Settings' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
            >
              <Download className="h-4 w-4 text-slate-500" />
              Export Staff CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEmployeeToEdit(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-all"
            >
              <Plus className="h-4 w-4" />
              + Add Staff Member
            </button>
          </div>
        }
      />

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <MetricCard
          title="Total Staff"
          value={String(totalEmployees)}
          subtitle="Branch & Field personnel"
          icon={Users}
          accentColor="blue"
        />
        <MetricCard
          title="Active Employees"
          value={String(activeEmployees)}
          subtitle={`${totalFieldStaff} Field / ${totalAccountants} Accounts`}
          icon={UserCheck}
          accentColor="emerald"
        />
        <MetricCard
          title="Deactivated Staff"
          value={String(inactiveEmployees)}
          subtitle={inactiveEmployees > 0 ? 'Accounts on leave / paused' : 'Zero deactivated accounts'}
          icon={UserX}
          accentColor="rose"
        />
        <MetricCard
          title="Security Roles"
          value={`${totalAdmins} Admin / ${totalAccountants} Acct`}
          subtitle={`Active Demo Role: ${activeRole}`}
          icon={ShieldCheck}
          accentColor="purple"
        />
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border-2 border-slate-300 rounded-2xl sm:rounded-full w-full sm:w-fit shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('roster')}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeTab === 'roster'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-4 w-4" />
          Staff Directory & Roster ({filteredEmployees.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            activeTab === 'roles'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <KeyRound className="h-4 w-4" />
          Roles & Permissions Matrix
        </button>
      </div>

      {/* Tab 1: Staff Directory & Roster */}
      {activeTab === 'roster' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs">
            <div className="flex flex-1 items-center gap-2 min-w-0 w-full sm:w-auto">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by staff name, ID, phone, designation, or route..."
                  className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9.5 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 shadow-xs transition-all"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Role filter */}
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-500">Role:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500"
                >
                  <option value="ALL">All Roles</option>
                  <option value="Admin">Admin</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Employee">Employee</option>
                </select>
              </div>

              {/* Status filter */}
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-500">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Active">Active Only</option>
                  <option value="Inactive">Inactive / Paused</option>
                </select>
              </div>

              {(searchQuery || roleFilter !== 'ALL' || statusFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setRoleFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 shadow-xs transition-colors"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Employees Table */}
          <div className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 divide-y divide-slate-200">
                <thead className="border-b-2 border-slate-300 bg-slate-200/90 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                  <tr>
                    <th scope="col" className="px-4 py-3 w-28 border-r border-slate-200">Emp ID</th>
                    <th scope="col" className="px-4 py-3 border-r border-slate-200">Employee Name & Designation</th>
                    <th scope="col" className="px-4 py-3 w-36 border-r border-slate-200">Mobile Number</th>
                    <th scope="col" className="px-4 py-3 w-32 border-r border-slate-200">Role</th>
                    <th scope="col" className="px-4 py-3 w-28 border-r border-slate-200">Joining Date</th>
                    <th scope="col" className="px-4 py-3 w-32 text-center border-r border-slate-200">Status</th>
                    <th scope="col" className="px-4 py-3 w-36 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                        <Users className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-600">No staff records match your filter</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Try searching with a different term or clear filters</p>
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const isCurrentActive = activeEmployee.id === emp.id;

                      return (
                        <tr
                          key={emp.id}
                          className={`even:bg-slate-50/70 odd:bg-white hover:bg-blue-50/70 transition-colors ${
                            isCurrentActive ? 'bg-blue-50/80 font-bold' : ''
                          }`}
                        >
                          {/* Emp ID */}
                          <td className="px-4 py-3.5 whitespace-nowrap border-r border-slate-200">
                            <span className="font-mono font-bold text-slate-900">{emp.id}</span>
                            {isCurrentActive && (
                              <span className="ml-1.5 inline-block text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-blue-600 text-white rounded">
                                Active User
                              </span>
                            )}
                          </td>

                          {/* Name & Designation */}
                          <td className="px-4 py-3.5 border-r border-slate-200">
                            <div className="font-bold text-slate-900">{emp.name}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                              <span>{emp.designation}</span>
                              {emp.notes && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="text-slate-400 italic truncate max-w-[220px]">
                                    {emp.notes}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          {/* Mobile */}
                          <td className="px-4 py-3.5 whitespace-nowrap font-mono text-slate-700 border-r border-slate-200">
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3 text-slate-400" />
                              <span>{emp.phone}</span>
                            </div>
                            {emp.email && (
                              <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 font-sans">
                                <Mail className="h-2.5 w-2.5 text-slate-400" />
                                <span className="truncate max-w-[130px]">{emp.email}</span>
                              </div>
                            )}
                          </td>

                          {/* Role */}
                          <td className="px-4 py-3.5 whitespace-nowrap border-r border-slate-200">
                            {getRoleBadge(emp.role)}
                          </td>

                          {/* Joining Date */}
                          <td className="px-4 py-3.5 whitespace-nowrap font-mono text-slate-600 text-[11px] border-r border-slate-200">
                            {formatDate(emp.joiningDate)}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5 whitespace-nowrap text-center border-r border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(emp)}
                              title={`Click to ${emp.status === 'Active' ? 'deactivate' : 'activate'} ${emp.name}`}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                                emp.status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              {emp.status === 'Active' ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  <span>Active</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="h-3 w-3 text-slate-400" />
                                  <span>Inactive</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3.5 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Simulate login as this user */}
                              {emp.status === 'Active' && !isCurrentActive && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveEmployee(emp);
                                    showNotification(`Logged in as ${emp.name} (${emp.role})`);
                                  }}
                                  title="Simulate acting as this staff member"
                                  className="rounded px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 transition-colors border border-blue-200"
                                >
                                  Act As
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setEmployeeToEdit(emp);
                                  setIsAddModalOpen(true);
                                }}
                                title="Edit employee details"
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t-2 border-slate-300 px-4 py-3 text-xs text-slate-600 bg-slate-100/90">
              <span>
                Showing <strong>{filteredEmployees.length}</strong> of <strong>{employees.length}</strong> staff members
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  Active: {activeEmployees}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-400"></span>
                  Deactivated: {inactiveEmployees}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Roles & Permissions Matrix */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          {/* Active Demo Role Switcher Banner */}
          <div className="rounded-2xl border-2 border-blue-300 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/80 p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">Live Role Simulator & Access Controller</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800 border border-blue-200">
                      Active: {activeRole}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Switching the active role re-configures the navigation bar and simulates permissions for testing without needing actual server logins.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(['Admin', 'Accountant', 'Employee'] as EmployeeRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setActiveRole(r);
                      setInspectRole(r);
                      showNotification(`Switched active demo role to ${r}`);
                    }}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                      activeRole === r
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Three Role Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {(['Admin', 'Accountant', 'Employee'] as EmployeeRole[]).map((r) => {
              const def = ROLE_DEFINITIONS[r];
              const isSelected = inspectRole === r;

              return (
                <div
                  key={r}
                  onClick={() => setInspectRole(r)}
                  className={`rounded-2xl border-2 p-5 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-white shadow-sm ring-2 ring-blue-500/20'
                      : 'border-slate-300 bg-white hover:border-slate-400 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${def.badgeColor}`}>
                      {def.role}
                    </span>
                    {activeRole === r && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full">
                        <Check className="h-3 w-3" />
                        Current Role
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 mt-3">{def.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 min-h-[36px]">{def.description}</p>

                  <div className="mt-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Core Responsibilities
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {def.responsibilities.slice(0, 3).map((resp, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />
                          <span className="text-[11px]">{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveRole(r);
                      setInspectRole(r);
                      showNotification(`Switched active demo role to ${r}`);
                    }}
                    className={`mt-4 w-full rounded-xl py-2 text-xs font-bold transition-all ${
                      activeRole === r
                        ? 'bg-slate-100 text-slate-700 cursor-default'
                        : 'border border-blue-600 text-blue-600 hover:bg-blue-50 shadow-xs'
                    }`}
                  >
                    {activeRole === r ? 'Active in System' : `Switch to ${r}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Full Permissions Matrix Table */}
          <div className="rounded-2xl border-2 border-slate-300 bg-white shadow-xs overflow-hidden">
            <div className="border-b-2 border-slate-300 px-6 py-4 bg-slate-100/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Granular Permissions Matrix — Role: <span className="text-blue-600">{ROLE_DEFINITIONS[inspectRole].title}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Detailed CRUD (Create, Read, Update, Delete/Approve) and reporting export authorizations per module.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-white border-2 border-slate-300 rounded-full p-1 text-xs shadow-xs">
                {(['Admin', 'Accountant', 'Employee'] as EmployeeRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setInspectRole(r)}
                    className={`px-3 py-1 rounded-full font-semibold transition-all ${
                      inspectRole === r
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 divide-y divide-slate-200">
                <thead className="border-b-2 border-slate-300 bg-slate-200/90 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                  <tr>
                    <th scope="col" className="px-5 py-3 border-r border-slate-200">Module Name</th>
                    <th scope="col" className="px-4 py-3 text-center w-24 border-r border-slate-200">View</th>
                    <th scope="col" className="px-4 py-3 text-center w-24 border-r border-slate-200">Create</th>
                    <th scope="col" className="px-4 py-3 text-center w-24 border-r border-slate-200">Edit / Modify</th>
                    <th scope="col" className="px-4 py-3 text-center w-24 border-r border-slate-200">Approve</th>
                    <th scope="col" className="px-4 py-3 text-center w-24 border-r border-slate-200">Export / Print</th>
                    <th scope="col" className="px-5 py-3">Operational Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {ROLE_DEFINITIONS[inspectRole].permissions.map((perm, idx) => (
                    <tr key={idx} className="even:bg-slate-50/70 odd:bg-white hover:bg-slate-100/70 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-slate-900 border-r border-slate-200">
                        {perm.module}
                      </td>

                      {/* View */}
                      <td className="px-4 py-3.5 text-center border-r border-slate-200">
                        {perm.view ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <X className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        )}
                      </td>

                      {/* Create */}
                      <td className="px-4 py-3.5 text-center">
                        {perm.create ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <X className="h-3.5 w-3.5 stroke-[2]" />
                          </span>
                        )}
                      </td>

                      {/* Edit */}
                      <td className="px-4 py-3.5 text-center">
                        {perm.edit ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <X className="h-3.5 w-3.5 stroke-[2]" />
                          </span>
                        )}
                      </td>

                      {/* Approve */}
                      <td className="px-4 py-3.5 text-center">
                        {perm.approve ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <X className="h-3.5 w-3.5 stroke-[2]" />
                          </span>
                        )}
                      </td>

                      {/* Export */}
                      <td className="px-4 py-3.5 text-center">
                        {perm.export ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <X className="h-3.5 w-3.5 stroke-[2]" />
                          </span>
                        )}
                      </td>

                      {/* Notes */}
                      <td className="px-5 py-3.5 text-[11px] text-slate-500">
                        {perm.notes || (perm.view ? 'Full standard privileges' : 'Locked for this security tier')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-6 py-3.5 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  Authorized
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-400"></span>
                  Restricted / Prohibited
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Configured in accordance with Andhra Pradesh Chit Funds Rules
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      <AddEmployeeModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSaved={(savedEmp) => {
          showNotification(
            employeeToEdit
              ? `Saved profile updates for ${savedEmp.name}`
              : `Added new staff member ${savedEmp.name} (${savedEmp.id})`
          );
        }}
        employeeToEdit={employeeToEdit}
      />
    </div>
  );
};