"use client";

import { useActionState } from "react";
import { ArrowRight, LoaderCircle, Mail } from "lucide-react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/app/login/actions";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    null
  );

  return (
    <form action={formAction} className="mt-8 space-y-5" aria-busy={isPending}>
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-[13px] font-semibold text-[#20211f]"
        >
          Work email
        </label>
        <div className="group relative">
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

      {state?.error && (
        <div
          role="alert"
          aria-live="assertive"
          className="auth-message-enter rounded-xl border border-[#e5c9c4] bg-[#fff8f6] px-4 py-3 text-[13px] leading-5 text-[#87463c]"
        >
          {state.error}
        </div>
      )}
      {state?.success && (
        <div
          role="status"
          className="auth-message-enter rounded-xl border border-[#d9e4d7] bg-[#f5faf3] px-4 py-3 text-[13px] leading-5 text-[#456346]"
        >
          {state.success}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#c2a86d] px-5 text-[14px] font-semibold text-[#171711] shadow-[0_7px_18px_rgba(111,87,36,0.12)] transition duration-200 hover:bg-[#cfb77f] hover:shadow-[0_10px_24px_rgba(111,87,36,0.18)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8e7135] disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />
            <span>Sending link</span>
          </>
        ) : (
          <>
            <span>Send reset link</span>
            <ArrowRight
              aria-hidden="true"
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </>
        )}
      </button>

      <p className="text-center text-sm text-[#77766f]">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#8c7138] underline-offset-4 transition hover:text-[#5e4b25] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a58a50]"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
