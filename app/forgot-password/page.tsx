import { AuthLayout } from "@/app/login/auth-layout";
import { ForgotPasswordForm } from "./forgot-password-form";

export const instant = false;

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const params = await searchParams;

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="Reset your password"
      description="Enter the work email for your SHL account and we'll send a reset link if it matches."
      notice={
        params.expired === "1"
          ? {
              kind: "info",
              text: "That reset link has expired or couldn't be verified. Request a fresh link to continue.",
            }
          : undefined
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
