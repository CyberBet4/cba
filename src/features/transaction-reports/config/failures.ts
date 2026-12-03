import type { TransactionSourceId } from "@/features/transaction-reports/types";

/**
 * ILLUSTRATIVE FAILURE RESPONSES — NOT PRODUCTION CODES
 * -----------------------------------------------------
 * These fixtures exercise response-code reporting. They do not represent a
 * confirmed CBA response-code taxonomy, provider mapping or operational rule.
 */
export interface FailureResponseConfig {
  code: string;
  message: string;
}

const RESPONSE_MESSAGES: Record<string, string> = {
  "05": "Do not honour",
  "12": "Invalid transaction",
  "13": "Invalid amount",
  "51": "Insufficient funds",
  "55": "Incorrect PIN",
  "57": "Transaction not permitted",
  "68": "Late response",
  "91": "Issuer or switch inoperative",
  "96": "System malfunction",
  "99": "Timeout",
};

const SOURCE_RESPONSE_CODES: Record<TransactionSourceId, string[]> = {
  baas: ["05", "12", "13", "68", "91", "96", "99"],
  "mobile-banking": ["51", "55", "91", "96", "99"],
  pos: ["05", "51", "55", "91", "96"],
  "physical-bank": ["12", "51", "55", "91", "96"],
};

export const FAILURE_RESPONSE_CODES: Record<
  TransactionSourceId,
  FailureResponseConfig[]
> = Object.fromEntries(
  Object.entries(SOURCE_RESPONSE_CODES).map(([sourceId, codes]) => [
    sourceId,
    codes.map((code) => ({
      code,
      message: RESPONSE_MESSAGES[code],
    })),
  ]),
) as Record<TransactionSourceId, FailureResponseConfig[]>;
