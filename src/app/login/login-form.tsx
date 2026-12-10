"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "./actions";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, isPending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="mt-9 space-y-6" aria-busy={isPending}>
      <div className="space-y-2">
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={254}
          disabled={isPending}
          placeholder="name@socialhouselearning.com"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          <Link
            href="/forgot-password"
            className="rounded-sm text-xs font-medium text-[#766239] underline-offset-4 hover:text-[#4e422a] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a98e54]"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={1024}
            disabled={isPending}
            placeholder="Enter your password"
            className="pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            disabled={isPending}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1 inline-flex w-10 items-center justify-center rounded text-[#6f706b] hover:bg-[#f3f1ec] hover:text-[#252725] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#a98e54] disabled:cursor-wait"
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
          id="login-error"
          role="alert"
          aria-live="assertive"
          className="rounded-md border border-[#e2c9c4] bg-[#fff8f6] px-4 py-3 text-sm leading-5 text-[#87463c]"
        >
          {state.error}
        </div>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />
            <span>Signing in</span>
          </>
        ) : (
          <span>Sign in</span>
        )}
      </Button>

      <p className="pt-0.5 text-xs leading-5 text-[#777770]">
        Sign in with your SHL account.
      </p>
    </form>
  );
}
