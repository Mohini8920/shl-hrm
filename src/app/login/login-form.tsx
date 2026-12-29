"use client";

import { useActionState, useState } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "./actions";
import styles from "./auth-layout.module.css";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const syncCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(event.getModifierState("CapsLock"));
  };

  return (
    <form action={formAction} className={styles.form} aria-busy={isPending}>
      <div className={styles.field}>
        <Label htmlFor="email">Work email</Label>
        <div className={styles.inputWithIcon}>
          <Mail aria-hidden="true" className={styles.fieldIcon} size={17} strokeWidth={1.8} />
          <Input
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect="off"
            className={styles.iconInput}
            disabled={isPending}
            id="email"
            maxLength={254}
            name="email"
            placeholder="name@company.com"
            required
            spellCheck={false}
            type="email"
          />
        </div>
      </div>

      <div className={styles.field}>
        <div className={styles.fieldLabelRow}>
          <Label htmlFor="password">Password</Label>
          <Link
            className="rounded-sm text-xs font-medium text-[#766239] underline-offset-4 hover:text-[#4e422a] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a98e54]"
            href="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>
        <div className={`${styles.passwordWrap} ${capsLockOn ? styles.capsLockOn : ""}`}>
          <LockKeyhole aria-hidden="true" className={styles.fieldIcon} size={17} strokeWidth={1.8} />
          <Input
            autoComplete="current-password"
            aria-describedby={capsLockOn ? "password-caps-lock" : undefined}
            className={styles.passwordInput}
            disabled={isPending}
            id="password"
            maxLength={1024}
            name="password"
            onFocus={syncCapsLock}
            onKeyDown={syncCapsLock}
            onKeyUp={syncCapsLock}
            placeholder="Enter your password"
            required
            type={showPassword ? "text" : "password"}
          />
          {capsLockOn && (
            <span aria-live="polite" className={styles.capsLockBadge} id="password-caps-lock" role="status">
              Caps Lock
            </span>
          )}
          <button
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className={styles.passwordToggle}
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
          className={styles.error}
          role="alert"
        >
          {state.error}
        </div>
      )}

      <Button className={styles.primaryButton} disabled={isPending} type="submit">
        {isPending ? (
          <>
            <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
            <span>Signing in</span>
          </>
        ) : (
          <span>Sign in</span>
        )}
        {!isPending && <ArrowRight aria-hidden="true" size={17} strokeWidth={1.9} />}
      </Button>

      <details className={styles.help}>
        <summary>
          Need help signing in?
          <span aria-hidden="true">+</span>
        </summary>
        <p>
          Ask your SHL HRM administrator to confirm your account access. If you
          forgot your password, use the recovery link above.
        </p>
      </details>
    </form>
  );
}
