import type {
  PasswordResetRequestInput,
  PasswordResetRequestResult,
  ResetPasswordInput,
  ResetPasswordResult,
  SignInCredentials,
  SignInResult,
  VerifyTwoFactorInput,
  VerifyTwoFactorResult,
} from "@/features/auth/types";
import type { RecoveryTokenValidation } from "@/features/auth/types";

/**
 * The single boundary between authentication UI and transport.
 * A production integration implements this interface against the real CBA
 * authentication service and is bound in `adapters/index.ts`.
 */
export interface AuthAdapter {
  signIn(credentials: SignInCredentials): Promise<SignInResult>;
  verifyTwoFactor(
    input: VerifyTwoFactorInput,
  ): Promise<VerifyTwoFactorResult>;
  requestPasswordReset(
    input: PasswordResetRequestInput,
  ): Promise<PasswordResetRequestResult>;
  validateRecoveryToken(token: string): Promise<RecoveryTokenValidation>;
  resetPassword(input: ResetPasswordInput): Promise<ResetPasswordResult>;
}
