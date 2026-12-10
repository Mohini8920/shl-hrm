"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Mail, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { loginAction } from "./actions";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, isPending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="mt-8 space-y-5" aria-busy={isPending}>
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-[13px] font-semibold text-[#20211f]"
        >
          Work email
        </label>
        <div className="auth-input-wrap group relative">
          <Mail
            aria-hidden="true"
            size={17}
            strokeWidth={1.7}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8982] transition-colors group-focus-within:text-[#9b7e42]"
          />
          <input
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
            placeholder="you@socialhouselearning.com"
            className="h-[54px] w-full rounded-xl border border-[#dedbd2] bg-white pl-12 pr-4 text-[15px] text-[#20211f] outline-none transition placeholder:text-[#aaa79f] hover:border-[#c5bfae] focus:border-[#a58a50] focus:ring-4 focus:ring-[#b79a5e]/15 disabled:cursor-wait disabled:opacity-65"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="password"
            className="block text-[13px] font-semibold text-[#20211f]"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="rounded-sm text-xs font-semibold text-[#8c7138] underline-offset-4 transition hover:text-[#5e4b25] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a58a50]"
          >
            Forgot password?
          </Link>
        </div>
        <div className="auth-input-wrap group relative">
          <LockKeyhole
            aria-hidden="true"
            size={17}
            strokeWidth={1.7}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8982] transition-colors group-focus-within:text-[#9b7e42]"
          />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={1024}
            disabled={isPending}
            placeholder="Enter your password"
            className="h-[54px] w-full rounded-xl border border-[#dedbd2] bg-white pl-12 pr-12 text-[15px] text-[#20211f] outline-none transition placeholder:text-[#aaa79f] hover:border-[#c5bfae] focus:border-[#a58a50] focus:ring-4 focus:ring-[#b79a5e]/15 disabled:cursor-wait disabled:opacity-65"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            disabled={isPending}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1.5 inline-flex w-10 items-center justify-center rounded-lg text-[#77766f] transition hover:bg-[#f4f1ea] hover:text-[#34332e] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#a58a50] disabled:cursor-wait"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" size={17} strokeWidth={1.7} />
            ) : (
              <Eye aria-hidden="true" size={17} strokeWidth={1.7} />
            )}
          </button>
        </div>
      </div>

      {state?.error && (
        <div
          id="login-error"
          role="alert"
          aria-live="assertive"
          className="auth-message-enter rounded-xl border border-[#e5c9c4] bg-[#fff8f6] px-4 py-3 text-[13px] leading-5 text-[#87463c]"
        >
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#c2a86d] px-5 text-[14px] font-semibold text-[#171711] shadow-[0_7px_18px_rgba(111,87,36,0.12)] transition duration-200 hover:bg-[#cfb77f] hover:shadow-[0_10px_24px_rgba(111,87,36,0.18)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8e7135] disabled:cursor-wait disabled:opacity-70 disabled:hover:shadow-[0_7px_18px_rgba(111,87,36,0.12)]"
      >
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />
            <span>Signing in</span>
          </>
        ) : (
          <>
            <span>Sign in to SHL HRM</span>
            <ArrowRight
              aria-hidden="true"
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </>
        )}
      </button>

      <p className="pt-1 text-center text-xs leading-5 text-[#77766f]">
        Your account must be connected to the SHL HRM workspace.
      </p>
    </form>
  );
}
