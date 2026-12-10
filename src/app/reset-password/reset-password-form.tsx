"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { updatePasswordAction } from "@/app/login/actions";

export function ResetPasswordForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [state, formAction, isPending] = useActionState(updatePasswordAction, null);

  return (
    <form action={formAction} className="mt-8 space-y-5" aria-busy={isPending}>
      <PasswordField
        id="new-password"
        name="password"
        label="New password"
        placeholder="At least 8 characters"
        visible={showPassword}
        disabled={isPending}
        onToggle={() => setShowPassword((visible) => !visible)}
      />
      <PasswordField
        id="password-confirmation"
        name="passwordConfirmation"
        label="Confirm new password"
        placeholder="Enter your new password again"
        visible={showConfirmation}
        disabled={isPending}
        onToggle={() => setShowConfirmation((visible) => !visible)}
      />

      {state?.error && (
        <div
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
        className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#c2a86d] px-5 text-[14px] font-semibold text-[#171711] shadow-[0_7px_18px_rgba(111,87,36,0.12)] transition duration-200 hover:bg-[#cfb77f] hover:shadow-[0_10px_24px_rgba(111,87,36,0.18)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8e7135] disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />
            <span>Updating password</span>
          </>
        ) : (
          <>
            <span>Save new password</span>
            <ArrowRight
              aria-hidden="true"
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </>
        )}
      </button>
    </form>
  );
}

function PasswordField({
  id,
  name,
  label,
  placeholder,
  visible,
  disabled,
  onToggle,
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  visible: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[13px] font-semibold text-[#20211f]">
        {label}
      </label>
      <div className="group relative">
        <LockKeyhole
          aria-hidden="true"
          size={17}
          strokeWidth={1.7}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8982] transition-colors group-focus-within:text-[#9b7e42]"
        />
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          disabled={disabled}
          placeholder={placeholder}
          className="h-[54px] w-full rounded-xl border border-[#dedbd2] bg-white pl-12 pr-12 text-[15px] text-[#20211f] outline-none transition placeholder:text-[#aaa79f] hover:border-[#c5bfae] focus:border-[#a58a50] focus:ring-4 focus:ring-[#b79a5e]/15 disabled:cursor-wait disabled:opacity-65"
        />
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1.5 inline-flex w-10 items-center justify-center rounded-lg text-[#77766f] transition hover:bg-[#f4f1ea] hover:text-[#34332e] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#a58a50] disabled:cursor-wait"
        >
          {visible ? (
            <EyeOff aria-hidden="true" size={17} strokeWidth={1.7} />
          ) : (
            <Eye aria-hidden="true" size={17} strokeWidth={1.7} />
          )}
        </button>
      </div>
    </div>
  );
}
