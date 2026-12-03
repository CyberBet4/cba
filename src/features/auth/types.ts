/**
 * Domain types for the authentication module.
 * These are transport-agnostic: the mock adapter and a future HTTP adapter
 * must both satisfy them.
 */

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
}

export interface AuthSession {
  user: AuthUser;
  /** Opaque session token. Prototype tokens are prefixed `mock_`. */
  token: string;
  issuedAt: string;
  expiresAt: string;
}

export interface SignInCredentials {
  email: string;
  password: string;
  remember: boolean;
}

export type AuthField = "email" | "password" | "confirmPassword" | "code";

export type AuthErrorCode =
  | "invalid_credentials"
  | "account_locked"
  | "network_error"
  | "unexpected"
  | "invalid_code"
  | "code_expired"
  | "invalid_token"
  | "token_expired"
  | "weak_password";

export interface AuthError {
  code: AuthErrorCode;
  /** Human-readable, safe to render. Backend messages may be passed through. */
  message: string;
  /** Optional field-level messages supplied by the server. */
  fieldErrors?: Partial<Record<AuthField, string>>;
}

/** A first-factor success that still requires a TOTP challenge. */
export interface TwoFactorChallenge {
  id: string;
  method: "totp";
  expiresAt: string;
  maskedEmail: string;
}

export type SignInResult =
  | { ok: true; status: "authenticated"; session: AuthSession }
  | {
      ok: true;
      status: "two-factor-required";
      challenge: TwoFactorChallenge;
    }
  | { ok: false; error: AuthError };

export interface VerifyTwoFactorInput {
  challengeId: string;
  code: string;
  remember: boolean;
}

export type VerifyTwoFactorResult =
  | { ok: true; session: AuthSession }
  | { ok: false; error: AuthError };

export interface PasswordResetRequestInput {
  email: string;
}

/**
 * Recovery requests always resolve successfully for a well-formed email,
 * whether or not an account exists. Only transport failures surface an error.
 */
export type PasswordResetRequestResult =
  | { ok: true; maskedEmail: string }
  | { ok: false; error: AuthError };

export type RecoveryTokenStatus = "valid" | "expired" | "invalid";

export interface RecoveryTokenValidation {
  status: RecoveryTokenStatus;
  maskedEmail?: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export type ResetPasswordResult =
  | { ok: true }
  | { ok: false; error: AuthError };
