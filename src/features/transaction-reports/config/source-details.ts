import type { TransactionSourceId } from "@/features/transaction-reports/types";

export interface SourceDetailConfig {
  title: string;
  description: string;
  /** Which breakdown structure is supported by confirmed data. */
  breakdown: "mobile-services" | "pending";
  /** Honest note for sections that cannot be rendered yet. */
  pendingBreakdownNote: string;
  /** Optional source-specific performance section, only when data exists. */
  additionalPerformance?: "terminal" | "branch";
}

/**
 * Source-specific reporting copy and capabilities. Shared presentation reads
 * this configuration; adding a source does not require a new page component.
 */
export const SOURCE_DETAIL_CONFIG: Record<
  TransactionSourceId,
  SourceDetailConfig
> = {
  baas: {
    title: "BAAS Transaction Report",
    description:
      "Transaction activity and performance across BaaS operations. Activity types are illustrative; the financial model awaits product discovery.",
    breakdown: "pending",
    pendingBreakdownNote:
      "BaaS activity categories are illustrative and await product discovery.",
  },
  "mobile-banking": {
    title: "Mobile Banking Transaction Report",
    description:
      "Transaction activity and service performance across mobile banking.",
    breakdown: "mobile-services",
    pendingBreakdownNote: "",
  },
  pos: {
    title: "POS Transaction Report",
    description:
      "Transaction activity across POS operations. Activity types are illustrative; terminal identifiers and terminal-level performance await discovery.",
    breakdown: "pending",
    pendingBreakdownNote:
      "POS activity categories are illustrative. Terminal identifiers are not part of the current data model.",
  },
  "physical-bank": {
    title: "Physical Bank Transaction Report",
    description:
      "Transaction activity across physical banking operations. Activity types are illustrative; branch-level performance awaits discovery.",
    breakdown: "pending",
    pendingBreakdownNote:
      "Physical banking activity categories are illustrative. Branch identifiers are not part of the current data model.",
  },
};

export function getSourceDetailConfig(
  sourceId: TransactionSourceId,
): SourceDetailConfig {
  return SOURCE_DETAIL_CONFIG[sourceId];
}
