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
      title="Reset your password."
      description="Enter the work email connected to your SHL account. We’ll send a secure link if an account is found."
      notice={
        params.expired === "1"
          ? {
              kind: "info",
              text: "That reset link has expired or could not be verified. Request a fresh link to continue.",
            }
          : undefined
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
