import type { AuthAdapter } from "@/features/auth/adapters/auth-adapter";
import { maskEmail } from "@/features/auth/lib/mask-email";
import type {
  AuthSession,
  PasswordResetRequestInput,
  PasswordResetRequestResult,
  RecoveryTokenValidation,
  ResetPasswordInput,
  ResetPasswordResult,
  SignInCredentials,
  SignInResult,
  TwoFactorChallenge,
  VerifyTwoFactorInput,
  VerifyTwoFactorResult,
} from "@/features/auth/types";

/**
 * ---------------------------------------------------------------------------
 * PROTOTYPE MOCK — NOT AUTHENTICATION
 * ---------------------------------------------------------------------------
 * This adapter exists so the interface can be built and reviewed without the
 * CBA backend. It performs no real security checks, has no server component,
 * and must be replaced before any real deployment. See docs/developer-handoff.md.
 * ---------------------------------------------------------------------------
 */

/** Displayed in the development-only prototype access panel. */
export const MOCK_DEMO_CREDENTIALS = {
  email: "operations@payrep.ng",
  password: "Cba-demo-2026",
} as const;

/** Simulated Google Authenticator codes. Not real TOTP values. */
export const MOCK_TOTP_CODE = "123456";
export const MOCK_EXPIRED_TOTP_CODE = "000000";

/**
 * Prototype test instrumentation: counts verification calls per browser tab so
 * the suite can prove that automatic and manual submission never double-fire.
 * It has no effect on authentication behaviour.
 */
export const MOCK_VERIFY_ATTEMPTS_KEY =
  "cba.prototype.mock.verify-attempts";

/** Simulated recovery link tokens used by the development-only shortcut. */
export const MOCK_RECOVERY_TOKEN = "demo-recovery-token";
export const MOCK_EXPIRED_RECOVERY_TOKEN = "expired-recovery-token";

/**
 * Deterministic QA hooks. These addresses exercise failure states when paired
 * with the demo password. They are intentionally not surfaced in the UI.
 */
const MOCK_SCENARIO_EMAILS = {
  locked: "locked@payrep.ng",
  offline: "offline@payrep.ng",
} as const;

const MOCK_USER = {
  id: "usr_mock_operations_01",
  email: MOCK_DEMO_CREDENTIALS.email,
  displayName: "Demo Operator",
  role: "Banking Operations",
} as const;

const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;
const CHALLENGE_DURATION_MS = 10 * 60 * 1000;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSession(): AuthSession {
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + SESSION_DURATION_MS);

  return {
    user: { ...MOCK_USER },
    token: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

function buildChallenge(email: string): TwoFactorChallenge {
  return {
    id: `mock_challenge_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    method: "totp",
    expiresAt: new Date(Date.now() + CHALLENGE_DURATION_MS).toISOString(),
    maskedEmail: maskEmail(email),
  };
}

async function signIn({
  email,
  password,
}: SignInCredentials): Promise<SignInResult> {
  // Deliberate latency keeps loading and disabled states reviewable.
  await wait(650 + Math.random() * 400);

  const normalizedEmail = email.trim().toLowerCase();
  const isDemoPassword = password === MOCK_DEMO_CREDENTIALS.password;

  if (normalizedEmail === MOCK_SCENARIO_EMAILS.offline && isDemoPassword) {
    return {
      ok: false,
      error: {
        code: "network_error",
        message:
          "We couldn't reach the authentication service. Check your connection and try again.",
      },
    };
  }

  if (normalizedEmail === MOCK_SCENARIO_EMAILS.locked && isDemoPassword) {
    return {
      ok: false,
      error: {
        code: "account_locked",
        message:
          "This account is locked. Contact your CBA administrator to restore access.",
      },
    };
  }

  if (
    normalizedEmail !== MOCK_DEMO_CREDENTIALS.email ||
    !isDemoPassword
  ) {
    return {
      ok: false,
      error: {
        code: "invalid_credentials",
        message:
          "The email or password you entered is incorrect. Check your details and try again.",
      },
    };
  }

  return {
    ok: true,
    status: "two-factor-required",
    challenge: buildChallenge(normalizedEmail),
  };
}

async function verifyTwoFactor({
  challengeId,
  code,
}: VerifyTwoFactorInput): Promise<VerifyTwoFactorResult> {
  if (
    process.env.NODE_ENV !== "production" &&
    typeof window !== "undefined"
  ) {
    try {
      const attempts = Number(
        window.sessionStorage.getItem(MOCK_VERIFY_ATTEMPTS_KEY) ?? "0",
      );
      window.sessionStorage.setItem(
        MOCK_VERIFY_ATTEMPTS_KEY,
        String(attempts + 1),
      );
    } catch {
      // Instrumentation is best-effort only.
    }
  }

  await wait(600 + Math.random() * 300);

  if (!challengeId) {
    return {
      ok: false,
      error: {
        code: "invalid_code",
        message: "This verification session has ended. Sign in again.",
      },
    };
  }

  if (code === MOCK_EXPIRED_TOTP_CODE) {
    return {
      ok: false,
      error: {
        code: "code_expired",
        message:
          "That verification code has expired. Enter the current code from Google Authenticator.",
        fieldErrors: {
          code: "This code has expired. Try the current code.",
        },
      },
    };
  }

  if (code !== MOCK_TOTP_CODE) {
    return {
      ok: false,
      error: {
        code: "invalid_code",
        message:
          "That verification code isn't valid. Check Google Authenticator and try again.",
        fieldErrors: {
          code: "That code isn't valid. Check the code and try again.",
        },
      },
    };
  }

  return { ok: true, session: buildSession() };
}

async function requestPasswordReset({
  email,
}: PasswordResetRequestInput): Promise<PasswordResetRequestResult> {
  await wait(700 + Math.random() * 300);

  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedEmail === MOCK_SCENARIO_EMAILS.offline) {
    return {
      ok: false,
      error: {
        code: "network_error",
        message:
          "We couldn't reach the recovery service. Check your connection and try again.",
      },
    };
  }

  // Never reveal whether the address belongs to an account.
  return { ok: true, maskedEmail: maskEmail(normalizedEmail) };
}

async function validateRecoveryToken(
  token: string,
): Promise<RecoveryTokenValidation> {
  await wait(350 + Math.random() * 250);

  if (token === MOCK_RECOVERY_TOKEN) {
    return {
      status: "valid",
      maskedEmail: maskEmail(MOCK_DEMO_CREDENTIALS.email),
    };
  }

  if (token === MOCK_EXPIRED_RECOVERY_TOKEN) {
    return { status: "expired" };
  }

  return { status: "invalid" };
}

async function resetPassword({
  token,
}: ResetPasswordInput): Promise<ResetPasswordResult> {
  await wait(750 + Math.random() * 350);

  if (token === MOCK_EXPIRED_RECOVERY_TOKEN) {
    return {
      ok: false,
      error: {
        code: "token_expired",
        message:
          "This recovery link has expired. Request a new password reset email.",
      },
    };
  }

  if (token !== MOCK_RECOVERY_TOKEN) {
    return {
      ok: false,
      error: {
        code: "invalid_token",
        message:
          "This recovery link is invalid. Request a new password reset email.",
      },
    };
  }

  return { ok: true };
}

export const mockAuthAdapter: AuthAdapter = {
  signIn,
  verifyTwoFactor,
  requestPasswordReset,
  validateRecoveryToken,
  resetPassword,
};
