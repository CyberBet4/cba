import type {
  DocumentSubmission,
  TierRequestDocument,
  TierUpgradeRequest,
} from "@/features/customer-management/types";

export function currentSubmission(document: TierRequestDocument) {
  return document.submissions[document.submissions.length - 1];
}

export function previousSubmissions(document: TierRequestDocument) {
  return document.submissions.slice(0, -1);
}

export function isReviewable(submission: DocumentSubmission) {
  return (
    submission.reviewStatus === "pending" ||
    submission.reviewStatus === "resubmitted"
  );
}

export function approvalBlockers(request: TierUpgradeRequest) {
  return request.documents.filter(
    (document) => currentSubmission(document).reviewStatus !== "accepted",
  );
}

export function canApproveRequest(request: TierUpgradeRequest) {
  return (
    request.status === "pending" &&
    approvalBlockers(request).length === 0 &&
    request.documents.every(
      (document) =>
        !document.required ||
        currentSubmission(document).reviewStatus === "accepted",
    )
  );
}

export function documentStatusLabel(value: DocumentSubmission["reviewStatus"]) {
  if (value === "pending") return "Pending Review";
  if (value === "accepted") return "Accepted";
  if (value === "rejected") return "Rejected";
  return "Resubmitted";
}

/** Platform-wide customer tier range. */
export const TIER_MIN = 1;
export const TIER_MAX = 5;
export const CUSTOMER_TIERS = [1, 2, 3, 4, 5] as const;

export function isValidTier(tier: number | undefined): tier is number {
  return (
    typeof tier === "number" &&
    Number.isInteger(tier) &&
    tier >= TIER_MIN &&
    tier <= TIER_MAX
  );
}

export function tierLabel(tier: number) {
  return `Tier ${tier}`;
}
