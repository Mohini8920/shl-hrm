"use client";

import Link from "next/link";
import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordResetAction } from "@/app/login/actions";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    null,
  );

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

      {state?.error && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-md border border-[#e2c9c4] bg-[#fff8f6] px-4 py-3 text-sm leading-5 text-[#87463c]"
        >
          {state.error}
        </div>
      )}
      {state?.success && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-[#d3dfd0] bg-[#f4f8f2] px-4 py-3 text-sm leading-5 text-[#456346]"
        >
          {state.success}
        </div>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />
            <span>Sending link</span>
          </>
        ) : (
          <span>Send reset link</span>
        )}
      </Button>

      <p className="text-center text-sm text-[#77766f]">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-medium text-[#766239] underline-offset-4 hover:text-[#4e422a] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a98e54]"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
