"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { loginAction } from "./actions";
import type { UserRole } from "@/lib/auth";

const ROLES: {
  value: UserRole;
  label: string;
  description: string;
  placeholder: string;
  icon: typeof Briefcase;
  badgeBg: string;
  badgeText: string;
  accentBg: string;
  accentHover: string;
  accentShadow: string;
  accentRing: string;
  accentBorder: string;
}[] = [
  {
    value: "employee",
    label: "Employee",
    description: "Access attendance, leave balance, holidays, and personal records.",
    placeholder: "emp01@shl.com",
    icon: Briefcase,
    badgeBg: "bg-[#f0efff]",
    badgeText: "text-[#514ed5]",
    accentBg: "bg-[#514ed5]",
    accentHover: "hover:bg-[#4340be]",
    accentShadow: "shadow-[#514ed5]/25",
    accentRing: "focus:ring-[#514ed5]/15",
    accentBorder: "focus:border-[#514ed5]",
  },
  {
    value: "hr",
    label: "HR",
    description: "Manage employee directory, leave approvals, and portal credentials.",
    placeholder: "hr@shl.com",
    icon: Users,
    badgeBg: "bg-[#eaf7f0]",
    badgeText: "text-[#27875c]",
    accentBg: "bg-[#27875c]",
    accentHover: "hover:bg-[#1f6e4b]",
    accentShadow: "shadow-[#27875c]/25",
    accentRing: "focus:ring-[#27875c]/15",
    accentBorder: "focus:border-[#27875c]",
  },
  {
    value: "admin",
    label: "Admin",
    description: "Full organization oversight, system settings, and workforce analytics.",
    placeholder: "admin@shl.com",
    icon: ShieldCheck,
    badgeBg: "bg-[#edf5ff]",
    badgeText: "text-[#3976c5]",
    accentBg: "bg-[#3976c5]",
    accentHover: "hover:bg-[#2e61a4]",
    accentShadow: "shadow-[#3976c5]/25",
    accentRing: "focus:ring-[#3976c5]/15",
    accentBorder: "focus:border-[#3976c5]",
  },
];

export function LoginForm() {
  const [role, setRole] = useState<UserRole>("employee");
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, isPending] = useActionState(loginAction, null);

  const selectedRole = ROLES.find((r) => r.value === role) ?? ROLES[0];

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {/* Touch-Safe Role Selector */}
      <div>
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#747a87]">
            Select Portal Role
          </label>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors duration-200 ${selectedRole.badgeBg} ${selectedRole.badgeText}`}
          >
            {selectedRole.label} Access
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Select Portal Role"
          className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl border border-[#e7e8ee] bg-[#f7f8fa] p-1.5"
        >
          {ROLES.map((item) => {
            const Icon = item.icon;
            const active = role === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRole(item.value)}
                className={`flex min-h-13 cursor-pointer touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-lg py-2.5 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? `${item.accentBg} text-white shadow-sm`
                    : "text-[#646a78] active:bg-white"
                }`}
              >
                <Icon
                  size={15}
                  className={`pointer-events-none transition-transform duration-200 ${
                    active ? "scale-110 text-white" : "text-[#828795]"
                  }`}
                />
                <span className="pointer-events-none">{item.label}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-2 min-h-8 text-xs leading-relaxed text-[#747a87]">
          {selectedRole.description}
        </p>
        <input type="hidden" name="role" value={role} />
      </div>

      {/* ID / Email Input */}
      <div>
        <label
          htmlFor="id"
          className="block text-xs font-semibold text-[#252833]"
        >
          {role.toUpperCase()} ID
        </label>
        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#858a97]">
            <UserCheck size={16} />
          </span>
          <input
            id="id"
            name="id"
            type="text"
            required
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
            placeholder={selectedRole.placeholder}
            className={`h-11 w-full rounded-xl border border-[#e7e8ee] bg-white/85 pl-10 pr-3.5 text-base text-[#252833] placeholder:text-[#9ca1ae] transition focus:bg-white focus:outline-none focus:ring-3 sm:text-sm ${selectedRole.accentBorder} ${selectedRole.accentRing}`}
          />
        </div>
      </div>

      {/* Password Input with Show/Hide Toggle */}
      <div>
        <label
          htmlFor="password"
          className="block text-xs font-semibold text-[#252833]"
        >
          Password
        </label>
        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#858a97]">
            <Lock size={16} />
          </span>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            className={`h-11 w-full rounded-xl border border-[#e7e8ee] bg-white/85 pl-10 pr-11 text-base text-[#252833] placeholder:text-[#9ca1ae] transition focus:bg-white focus:outline-none focus:ring-3 sm:text-sm ${selectedRole.accentBorder} ${selectedRole.accentRing}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer touch-manipulation items-center justify-center text-[#858a97] transition active:text-[#252833]"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {state?.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/95 px-3.5 py-3 text-xs font-medium text-red-900"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-600" />
          <span>{state.error}</span>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isPending}
        className={`group flex h-11 w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white shadow-sm transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${selectedRole.accentBg} ${selectedRole.accentHover} ${selectedRole.accentShadow}`}
      >
        {isPending ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <span>Continue as {selectedRole.label}</span>
            <ArrowRight
              size={16}
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </>
        )}
      </button>
    </form>
  );
}