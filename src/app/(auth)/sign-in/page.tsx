import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/features/auth/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the PayRep Core Banking Application.",
};

export default function SignInPage() {
  return (
    <AuthCard>
      <SignInForm />
    </AuthCard>
  );
}
