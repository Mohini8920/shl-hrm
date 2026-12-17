"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserRole } from "@/lib/auth";
import { loginAction } from "./actions";

const roles: {
  value: UserRole;
  label: string;
  description: string;
  placeholder: string;
}[] = [
  {
    value: "hr",
    label: "HR",
    description: "People operations and employee records.",
    placeholder: "hr@shl.com",
  },
  {
    value: "admin",
    label: "Admin",
    description: "Organization settings and HRM access.",
    placeholder: "admin@shl.com",
  },
];

export function LoginForm({ initialRole = "hr" }: { initialRole?: UserRole }) {
  const [role, setRole] = useState<UserRole>(initialRole);

  return (
    <div className="mt-8 space-y-6">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-[#292b29]">Choose your workspace</legend>
        <div className="grid grid-cols-2 gap-2">
          {roles.map((item) => (
            <label className="cursor-pointer" key={item.value}>
              <input
                checked={role === item.value}
                className="peer sr-only"
                name="portal"
                onChange={() => setRole(item.value)}
                type="radio"
                value={item.value}
              />
              <span className="flex h-11 items-center justify-center rounded-md border border-[#d8d6cf] bg-white text-sm font-medium text-[#5d5e59] transition-colors peer-checked:border-[#11171a] peer-checked:bg-[#11171a] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#a98e54]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <p className="-mt-4 text-xs leading-5 text-[#777770]" aria-live="polite">
        {roles.find((item) => item.value === role)?.description}
      </p>

      {/* Remount on portal changes so an old role's error and credentials disappear. */}
      <CredentialsForm key={role} role={role} />
    </div>
  );
}

function CredentialsForm({ role }: { role: UserRole }) {
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const selectedRole = roles.find((item) => item.value === role) ?? roles[0];

  return (
    <form action={formAction} className="space-y-6" aria-busy={isPending}>
      <input name="role" type="hidden" value={role} />
      <div className="space-y-2">
        <Label htmlFor="id">{selectedRole.label} email</Label>
        <Input
          autoCapitalize="none"
          autoComplete="username"
          autoCorrect="off"
          disabled={isPending}
          id="id"
          maxLength={254}
          name="id"
          placeholder={selectedRole.placeholder}
          required
          spellCheck={false}
          type="email"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          <Link
            className="rounded-sm text-xs font-medium text-[#766239] underline-offset-4 hover:text-[#4e422a] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a98e54]"
            href="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            autoComplete="current-password"
            className="pr-12"
            disabled={isPending}
            id="password"
            maxLength={1024}
            name="password"
            placeholder="Enter your password"
            required
            type={showPassword ? "text" : "password"}
          />
          <button
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1 inline-flex w-10 items-center justify-center rounded text-[#6f706b] hover:bg-[#f3f1ec] hover:text-[#252725] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#a98e54] disabled:cursor-wait"
            disabled={isPending}
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" size={17} strokeWidth={1.8} />
            ) : (
              <Eye aria-hidden="true" size={17} strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>

      {state?.error && (
        <div
          aria-live="assertive"
          id="login-error"
          className="rounded-md border border-[#e2c9c4] bg-[#fff8f6] px-4 py-3 text-sm leading-5 text-[#87463c]"
          role="alert"
        >
          {state.error}
        </div>
      )}

      <Button disabled={isPending} type="submit">
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
            <span>Signing in</span>
          </>
        ) : (
          <span>Sign in</span>
        )}
      </Button>
    </form>
  );
}
