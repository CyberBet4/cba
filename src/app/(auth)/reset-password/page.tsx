import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
  description:
    "Choose a new password for the PayRep Core Banking Application.",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;
  const token =
    typeof params.token === "string" ? params.token : "";

  return (
    <AuthCard>
      <ResetPasswordForm key={token} token={token} />
    </AuthCard>
  );
}
