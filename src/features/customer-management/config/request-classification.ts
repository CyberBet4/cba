import type {
  AccountTypeId,
  SubmissionChannelId,
} from "@/features/customer-management/types";

export interface SubmissionChannelConfig {
  id: SubmissionChannelId;
  label: string;
}

/**
 * Established CBA submission channels. These labels are used by both the
 * request table and the request details sidebar.
 */
export const SUBMISSION_CHANNELS: SubmissionChannelConfig[] = [
  { id: "mobile-banking", label: "Mobile Banking" },
  { id: "api-baas", label: "API / BAAS" },
  { id: "teller", label: "Teller" },
  { id: "ussd", label: "USSD" },
  { id: "pos", label: "POS" },
  { id: "physical-bank", label: "Physical Bank" },
];

export function submissionChannelLabel(channel: SubmissionChannelId) {
  return (
    SUBMISSION_CHANNELS.find((entry) => entry.id === channel)?.label ?? channel
  );
}

export interface AccountTypeConfig {
  id: AccountTypeId;
  label: string;
}

export const ACCOUNT_TYPES: AccountTypeConfig[] = [
  { id: "personal", label: "Personal Account" },
  { id: "business", label: "Business Account" },
];

export function accountTypeLabel(accountType: AccountTypeId) {
  return (
    ACCOUNT_TYPES.find((entry) => entry.id === accountType)?.label ??
    accountType
  );
}
