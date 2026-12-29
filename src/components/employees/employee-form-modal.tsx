"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  UserPlus,
  X,
} from "lucide-react";
import { saveEmployeeAction } from "@/app/(workspace)/employees/actions";
import { generateNextEmployeeCode } from "@/lib/employees/schema";
import { buildEmployeeLoginEmail } from "@/lib/hrm/employee-credentials";
import {
  EMPLOYEE_STATUS_META,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_TYPES,
  type EmployeeActionState,
  type EmployeeDepartmentOption,
  type EmployeeDesignationOption,
  type EmployeeRecord,
  type EmployeeStatus,
  type EmploymentType,
} from "@/lib/employees/types";

const INITIAL_ACTION_STATE: EmployeeActionState = {};

interface EmployeeFormModalProps {
  open: boolean;
  editingEmployee: EmployeeRecord | null;
  allEmployees: EmployeeRecord[];
  departments: EmployeeDepartmentOption[];
  designations: EmployeeDesignationOption[];
  hasExtendedProfileColumns: boolean;
  onClose: () => void;
  onSaved: (
    saved: EmployeeRecord,
    message: string,
    isEdit: boolean,
    credentials?: { email: string; password: string },
  ) => void;
}

export function EmployeeFormModal({
  open,
  editingEmployee,
  allEmployees,
  departments,
  designations,
  hasExtendedProfileColumns,
  onClose,
  onSaved,
}: EmployeeFormModalProps) {
  const isEditing = Boolean(editingEmployee);
  const existingCodes = useMemo(
    () => allEmployees.map((e) => e.employee_code),
    [allEmployees],
  );

  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    editingEmployee?.employment_type ?? "full_time",
  );
  const [employeeCode, setEmployeeCode] = useState<string>(() =>
    editingEmployee
      ? editingEmployee.employee_code
      : generateNextEmployeeCode(existingCodes),
  );

  const [firstName, setFirstName] = useState(editingEmployee?.first_name ?? "");
  const [lastName, setLastName] = useState(editingEmployee?.last_name ?? "");
  const [email, setEmail] = useState(editingEmployee?.email ?? "");
  const [emailManuallyEdited, setEmailManuallyEdited] = useState(
    Boolean(editingEmployee?.email),
  );
  const [phone, setPhone] = useState(editingEmployee?.phone ?? "");
  const [departmentId, setDepartmentId] = useState(
    editingEmployee?.department_id ?? "",
  );
  const [designationId, setDesignationId] = useState(
    editingEmployee?.designation_id ?? "",
  );
  const [managerId, setManagerId] = useState(editingEmployee?.manager_id ?? "");
  const [hireDate, setHireDate] = useState(editingEmployee?.hire_date ?? "");
  const [status, setStatus] = useState<EmployeeStatus>(
    editingEmployee?.status ?? "active",
  );
  const [avatarUrl, setAvatarUrl] = useState(editingEmployee?.avatar_url ?? "");
  const [workLocation, setWorkLocation] = useState(
    editingEmployee?.work_location ?? "",
  );
  const [address, setAddress] = useState(editingEmployee?.address ?? "");
  const [notes, setNotes] = useState(editingEmployee?.notes ?? "");

  const [state, formAction, isPending] = useActionState(
    saveEmployeeAction,
    INITIAL_ACTION_STATE,
  );
  const handledTimestampRef = useRef<number | undefined>(undefined);

  const computedLoginEmail = useMemo(() => {
    if (!firstName.trim() || !lastName.trim()) return "";
    return buildEmployeeLoginEmail(firstName, lastName, employmentType);
  }, [firstName, lastName, employmentType]);

  // Automatically close ONLY when the database confirms the save succeeded.
  useEffect(() => {
    if (
      state?.savedEmployee &&
      state.timestamp &&
      state.timestamp !== handledTimestampRef.current
    ) {
      handledTimestampRef.current = state.timestamp;
      onSaved(
        state.savedEmployee,
        state.success ??
          (isEditing
            ? "Employee record updated."
            : "Employee created successfully."),
        isEditing,
        state.credentials,
      );
      onClose();
    }
  }, [state, isEditing, onSaved, onClose]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isPending, onClose]);

  // Manager candidates exclude the employee being edited (prevents self-reporting)
  const managerOptions = useMemo(
    () =>
      allEmployees
        .filter((e) => e.id !== editingEmployee?.id)
        .sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [allEmployees, editingEmployee?.id],
  );

  // Organize designations so ones belonging to the selected department appear first
  const groupedDesignations = useMemo(() => {
    if (!departmentId) {
      return { matched: designations, others: [] as EmployeeDesignationOption[] };
    }
    const matched = designations.filter(
      (d) => d.department_id === departmentId || d.department_id === null,
    );
    const others = designations.filter(
      (d) => d.department_id !== departmentId && d.department_id !== null,
    );
    return { matched, others };
  }, [designations, departmentId]);

  if (!open) return null;

  const handleTypeChange = (nextType: EmploymentType) => {
    setEmploymentType(nextType);
    if (!isEditing && !emailManuallyEdited && firstName.trim() && lastName.trim()) {
      setEmail(buildEmployeeLoginEmail(firstName, lastName, nextType));
    }
  };

  const handleRegenerateCode = () => {
    if (isEditing) return;
    setEmployeeCode(generateNextEmployeeCode(existingCodes));
  };

  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <div
      aria-labelledby="employee-modal-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171923]/40 p-3 backdrop-blur-[2px] sm:p-6"
      onClick={() => {
        if (!isPending) onClose();
      }}
      role="dialog"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e3e6f0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#A6DDE0]/50 bg-gradient-to-r from-[#EAF9F6] via-white to-[#A6DDE0]/30 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#286B85] to-[#193B54] text-white shadow-sm shadow-[#193B54]/30">
              {isEditing ? <Save size={18} /> : <UserPlus size={18} />}
            </span>
            <div>
              <h2
                className="text-base font-semibold tracking-tight text-[#1e222e]"
                id="employee-modal-title"
              >
                {isEditing ? "Edit Employee Record" : "Add Employee / Intern"}
              </h2>
              <p className="text-xs text-[#767c8c]">
                {isEditing
                  ? `Updating profile for ${editingEmployee?.full_name}`
                  : "Create a new employee or intern record in SHL HRM."}
              </p>
            </div>
          </div>

          <button
            aria-label="Close modal"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-[#e4e7f0] bg-white text-[#646a78] transition hover:bg-slate-100 hover:text-[#1e222e] disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form action={formAction} className="flex min-h-0 flex-1 flex-col">
          {isEditing && editingEmployee ? (
            <input name="record_id" type="hidden" value={editingEmployee.id} />
          ) : null}
          <input
            name="has_extended_profile"
            type="hidden"
            value={hasExtendedProfileColumns ? "1" : "0"}
          />

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Server / Validation Error Banner */}
            {state?.error ? (
              <div
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
                role="alert"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold">Unable to save employee</p>
                  <p className="mt-0.5 leading-5">{state.error}</p>
                </div>
              </div>
            ) : null}

            {/* Section 1: Identity & Role */}
            <fieldset className="space-y-3.5" disabled={isPending}>
              <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                Identity & Employment
              </legend>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {/* Employee ID: Editable on Create (with auto-gen), Strictly READ-ONLY on Edit */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="text-xs font-medium text-[#3b4050]"
                      htmlFor="emp-code-input"
                    >
                      Employee ID {!isEditing && <span className="text-red-500">*</span>}
                    </label>
                    {isEditing ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        <Lock size={10} />
                        Read-only
                      </span>
                    ) : (
                      <button
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#286B85] hover:underline"
                        onClick={handleRegenerateCode}
                        type="button"
                      >
                        <RefreshCw size={10} />
                        Auto-generate
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <>
                      <div className="relative mt-1.5">
                        <input
                          aria-readonly="true"
                          className="h-10 w-full cursor-not-allowed rounded-xl border border-[#e3e6ef] bg-[#f4f5f9] px-3 pr-9 font-mono text-sm font-medium text-[#5b6172] outline-none"
                          disabled
                          id="emp-code-input"
                          readOnly
                          type="text"
                          value={editingEmployee?.employee_code ?? ""}
                        />
                        <Lock
                          size={14}
                          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#9197a6]"
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-[#7f8594]">
                        Employee ID is permanent and cannot be modified.
                      </p>
                    </>
                  ) : (
                    <>
                      <input
                        className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 font-mono text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                          fieldErrors.employee_code
                            ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                            : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                        }`}
                        id="emp-code-input"
                        maxLength={40}
                        name="employee_code"
                        onChange={(e) => {
                          setEmployeeCode(e.target.value.toUpperCase());
                        }}
                        placeholder="SHL-001"
                        required
                        type="text"
                        value={employeeCode}
                      />
                      {fieldErrors.employee_code ? (
                        <p className="mt-1 text-[11px] text-red-600">
                          {fieldErrors.employee_code}
                        </p>
                      ) : null}
                    </>
                  )}
                </div>

                {/* Employment Type */}
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-type-select"
                  >
                    Employment Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                    id="emp-type-select"
                    name="employment_type"
                    onChange={(e) =>
                      handleTypeChange(e.target.value as EmploymentType)
                    }
                    required
                    value={employmentType}
                  >
                    {EMPLOYMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {EMPLOYMENT_TYPE_META[t].label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* First Name */}
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-first-name"
                  >
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                      fieldErrors.first_name
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                        : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                    }`}
                    id="emp-first-name"
                    maxLength={100}
                    name="first_name"
                    onChange={(e) => {
                      const nextFirst = e.target.value;
                      setFirstName(nextFirst);
                      if (
                        !isEditing &&
                        !emailManuallyEdited &&
                        nextFirst.trim() &&
                        lastName.trim()
                      ) {
                        setEmail(
                          buildEmployeeLoginEmail(
                            nextFirst,
                            lastName,
                            employmentType,
                          ),
                        );
                      }
                    }}
                    placeholder="e.g., Aarav"
                    required
                    type="text"
                    value={firstName}
                  />
                  {fieldErrors.first_name ? (
                    <p className="mt-1 text-[11px] text-red-600">
                      {fieldErrors.first_name}
                    </p>
                  ) : null}
                </div>

                {/* Last Name */}
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-last-name"
                  >
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                      fieldErrors.last_name
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                        : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                    }`}
                    id="emp-last-name"
                    maxLength={100}
                    name="last_name"
                    onChange={(e) => {
                      const nextLast = e.target.value;
                      setLastName(nextLast);
                      if (
                        !isEditing &&
                        !emailManuallyEdited &&
                        firstName.trim() &&
                        nextLast.trim()
                      ) {
                        setEmail(
                          buildEmployeeLoginEmail(
                            firstName,
                            nextLast,
                            employmentType,
                          ),
                        );
                      }
                    }}
                    placeholder="e.g., Sharma"
                    required
                    type="text"
                    value={lastName}
                  />
                  {fieldErrors.last_name ? (
                    <p className="mt-1 text-[11px] text-red-600">
                      {fieldErrors.last_name}
                    </p>
                  ) : null}
                </div>

                {/* Employment Status */}
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-status-select"
                  >
                    Employment Status <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                    id="emp-status-select"
                    name="status"
                    onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
                    required
                    value={status}
                  >
                    {EMPLOYEE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {EMPLOYEE_STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Joining Date */}
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-hire-date"
                  >
                    Joining Date
                  </label>
                  <input
                    className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                      fieldErrors.hire_date
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                        : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                    }`}
                    id="emp-hire-date"
                    name="hire_date"
                    onChange={(e) => setHireDate(e.target.value)}
                    type="date"
                    value={hireDate}
                  />
                  {fieldErrors.hire_date ? (
                    <p className="mt-1 text-[11px] text-red-600">
                      {fieldErrors.hire_date}
                    </p>
                  ) : null}
                </div>
              </div>
            </fieldset>

            {/* Section 2: Contact Information */}
            <fieldset
              className="space-y-3.5 border-t border-[#f0f2f7] pt-5"
              disabled={isPending}
            >
              <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                Contact Details
              </legend>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-email"
                  >
                    Email Address
                  </label>
                  <input
                    autoComplete="email"
                    className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                      fieldErrors.email
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                        : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                    }`}
                    id="emp-email"
                    maxLength={254}
                    name="email"
                    onChange={(e) => {
                      setEmailManuallyEdited(true);
                      setEmail(e.target.value);
                    }}
                    placeholder={
                      computedLoginEmail || "firstname.lastname@shl.com"
                    }
                    type="email"
                    value={email}
                  />
                  {!isEditing && computedLoginEmail ? (
                    <p className="mt-1 text-[11px] text-[#7f8594]">
                      Provisioned login ID will be{" "}
                      <span className="font-mono text-[#3b4050]">
                        {computedLoginEmail}
                      </span>
                      .
                    </p>
                  ) : null}
                  {fieldErrors.email ? (
                    <p className="mt-1 text-[11px] text-red-600">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-phone"
                  >
                    Phone Number
                  </label>
                  <input
                    autoComplete="tel"
                    className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                      fieldErrors.phone
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                        : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                    }`}
                    id="emp-phone"
                    maxLength={40}
                    name="phone"
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    type="tel"
                    value={phone}
                  />
                  {fieldErrors.phone ? (
                    <p className="mt-1 text-[11px] text-red-600">
                      {fieldErrors.phone}
                    </p>
                  ) : null}
                </div>
              </div>
            </fieldset>

            {/* Section 3: Organization & Reporting */}
            <fieldset
              className="space-y-3.5 border-t border-[#f0f2f7] pt-5"
              disabled={isPending}
            >
              <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                Organization & Reporting
              </legend>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-department"
                  >
                    Department
                  </label>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                    id="emp-department"
                    name="department_id"
                    onChange={(e) => setDepartmentId(e.target.value)}
                    value={departmentId}
                  >
                    <option value="">Not assigned</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-designation"
                  >
                    Designation
                  </label>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                    id="emp-designation"
                    name="designation_id"
                    onChange={(e) => setDesignationId(e.target.value)}
                    value={designationId}
                  >
                    <option value="">Not assigned</option>
                    {groupedDesignations.others.length > 0 ? (
                      <>
                        {groupedDesignations.matched.length > 0 ? (
                          <optgroup label="Selected Department">
                            {groupedDesignations.matched.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.title}
                              </option>
                            ))}
                          </optgroup>
                        ) : null}
                        <optgroup label="Other Designations">
                          {groupedDesignations.others.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.title}
                            </option>
                          ))}
                        </optgroup>
                      </>
                    ) : (
                      groupedDesignations.matched.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    className="block text-xs font-medium text-[#3b4050]"
                    htmlFor="emp-manager"
                  >
                    Reporting Manager
                  </label>
                  <select
                    className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                      fieldErrors.manager_id
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                        : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                    }`}
                    id="emp-manager"
                    name="manager_id"
                    onChange={(e) => setManagerId(e.target.value)}
                    value={managerId}
                  >
                    <option value="">No reporting manager</option>
                    {managerOptions.map((mgr) => (
                      <option key={mgr.id} value={mgr.id}>
                        {mgr.full_name} ({mgr.employee_code}
                        {mgr.designation_title ? ` · ${mgr.designation_title}` : ""})
                      </option>
                    ))}
                  </select>
                  {fieldErrors.manager_id ? (
                    <p className="mt-1 text-[11px] text-red-600">
                      {fieldErrors.manager_id}
                    </p>
                  ) : null}
                </div>
              </div>
            </fieldset>

            {/* Section 4: Extended Profile Fields (automatically enabled once additive migration is applied) */}
            {hasExtendedProfileColumns ? (
              <fieldset
                className="space-y-3.5 border-t border-[#f0f2f7] pt-5"
                disabled={isPending}
              >
                <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Profile & Additional Information
                </legend>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      className="block text-xs font-medium text-[#3b4050]"
                      htmlFor="emp-avatar-url"
                    >
                      Profile Photo URL
                    </label>
                    <input
                      className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1e222e] outline-none transition focus:ring-3 ${
                        fieldErrors.avatar_url
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                          : "border-[#A6DDE0]/80 focus:border-[#286B85] focus:ring-[#4AA7B6]/20"
                      }`}
                      id="emp-avatar-url"
                      maxLength={500}
                      name="avatar_url"
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://…"
                      type="url"
                      value={avatarUrl}
                    />
                    {fieldErrors.avatar_url ? (
                      <p className="mt-1 text-[11px] text-red-600">
                        {fieldErrors.avatar_url}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <label
                      className="block text-xs font-medium text-[#3b4050]"
                      htmlFor="emp-work-location"
                    >
                      Work Location
                    </label>
                    <input
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                      id="emp-work-location"
                      maxLength={120}
                      name="work_location"
                      onChange={(e) => setWorkLocation(e.target.value)}
                      placeholder="e.g., Remote · Bengaluru"
                      type="text"
                      value={workLocation}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      className="block text-xs font-medium text-[#3b4050]"
                      htmlFor="emp-address"
                    >
                      Address
                    </label>
                    <input
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                      id="emp-address"
                      maxLength={400}
                      name="address"
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street, City, State, PIN"
                      type="text"
                      value={address}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      className="block text-xs font-medium text-[#3b4050]"
                      htmlFor="emp-notes"
                    >
                      Additional Notes
                    </label>
                    <textarea
                      className="mt-1.5 min-h-20 w-full rounded-xl border border-[#A6DDE0]/80 bg-white px-3 py-2 text-sm text-[#111D2D] outline-none transition focus:border-[#286B85] focus:ring-3 focus:ring-[#4AA7B6]/20"
                      id="emp-notes"
                      maxLength={1500}
                      name="notes"
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Onboarding details, skills, or HR notes…"
                      value={notes}
                    />
                  </div>
                </div>
              </fieldset>
            ) : null}
          </div>

          {/* Sticky Modal Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#eceef4] bg-[#fbfcfe] px-5 py-4 sm:px-6">
            <button
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#dfe2ec] bg-white px-4 text-xs font-semibold text-[#4a5060] transition hover:bg-slate-50 disabled:opacity-50"
              disabled={isPending}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-5 text-xs font-semibold text-white shadow-sm shadow-[#193B54]/25 transition hover:from-[#307c99] hover:to-[#1d4563] disabled:cursor-not-allowed disabled:opacity-65"
              disabled={isPending}
              type="submit"
            >
              {isPending ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  {isEditing ? "Saving changes…" : "Adding employee…"}
                </>
              ) : isEditing ? (
                <>
                  <Save size={14} />
                  Save Changes
                </>
              ) : (
                <>
                  <UserPlus size={14} />
                  Add Employee
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}