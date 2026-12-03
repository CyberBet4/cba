import { mockAuthAdapter } from "@/features/auth/adapters/mock-auth-adapter";
import type { AuthAdapter } from "@/features/auth/adapters/auth-adapter";

/**
 * INTEGRATION POINT
 * -----------------
 * When the real CBA authentication API is available, implement `AuthAdapter`
 * in an HTTP adapter and swap the binding below. No form or screen code needs
 * to change. Do not ship the mock binding to any shared environment.
 */
export const authAdapter: AuthAdapter = mockAuthAdapter;

export { MOCK_DEMO_CREDENTIALS } from "@/features/auth/adapters/mock-auth-adapter";
export {
  MOCK_EXPIRED_RECOVERY_TOKEN,
  MOCK_EXPIRED_TOTP_CODE,
  MOCK_RECOVERY_TOKEN,
  MOCK_TOTP_CODE,
} from "@/features/auth/adapters/mock-auth-adapter";
