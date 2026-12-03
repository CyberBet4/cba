import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { TwoFactorForm } from "@/features/auth/components/two-factor-form";

export const metadata: Metadata = {
  title: "Verify your identity",
  description: "Two-factor verification for the PayRep Core Banking Application.",
};

export default function TwoFactorPage() {
  return (
    <AuthCard>
      <TwoFactorForm />
    </AuthCard>
  );
}
