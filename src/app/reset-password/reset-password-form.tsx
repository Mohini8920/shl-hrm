"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePasswordAction } from "@/app/login/actions";

export function ResetPasswordForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [state, formAction, isPending] = useActionState(updatePasswordAction, null);

  return (
    <form action={formAction} className="mt-9 space-y-6" aria-busy={isPending}>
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
          className="rounded-md border border-[#e2c9c4] bg-[#fff8f6] px-4 py-3 text-sm leading-5 text-[#87463c]"
        >
          {state.error}
        </div>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" size={17} className="animate-spin" />
            <span>Updating password</span>
          </>
        ) : (
          <span>Save new password</span>
        )}
      </Button>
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
      <Label htmlFor={id}>
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          disabled={disabled}
          placeholder={placeholder}
          className="pr-12"
        />
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1 inline-flex w-10 items-center justify-center rounded text-[#6f706b] hover:bg-[#f3f1ec] hover:text-[#252725] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#a98e54] disabled:cursor-wait"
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
