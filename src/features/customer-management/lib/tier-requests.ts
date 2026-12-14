import type {
  DocumentSubmission,
  TierRequestDocument,
  TierRequestHistoryEventType,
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

function isRequiredDocumentAccepted(document: TierRequestDocument) {
  return (
    document.submissions.length > 0 &&
    currentSubmission(document).reviewStatus === "accepted"
  );
}

/** Required documents that still block overall Tier 5 approval. */
export function approvalBlockers(request: TierUpgradeRequest) {
  return request.documents.filter(
    (document) => document.required && !isRequiredDocumentAccepted(document),
  );
}

export function canApproveRequest(request: TierUpgradeRequest) {
  return (
    request.status === "pending" &&
    request.currentTier === TIER5_SOURCE_TIER &&
    request.requestedTier === TIER5_TARGET_TIER &&
    request.documents.every(
      (document) =>
        !document.required || isRequiredDocumentAccepted(document),
    )
  );
}

/** Fixed platform tiers for the only customer-submitted upgrade: 4 → 5. */
export const TIER5_SOURCE_TIER = 4;
export const TIER5_TARGET_TIER = 5;
export const TIER5_REVERTED_TIER = 3;

export function isTier5UpgradeRequest(request: TierUpgradeRequest) {
  return (
    request.currentTier === TIER5_SOURCE_TIER &&
    request.requestedTier === TIER5_TARGET_TIER
  );
}

/**
 * Customer tier after the request's current state. Pending requests leave the
 * customer at Tier 4; approval moves them to Tier 5; any decline reverts to
 * Tier 3.
 */
export function customerTierForRequest(request: TierUpgradeRequest) {
  if (request.status === "approved") return TIER5_TARGET_TIER;
  if (request.status === "declined") return TIER5_REVERTED_TIER;
  return request.currentTier ?? TIER5_SOURCE_TIER;
}

export function requestHistoryLabel(type: TierRequestHistoryEventType) {
  if (type === "submitted") return "Request submitted";
  if (type === "document-rejected") return "Document rejected";
  if (type === "approved") return "Request approved";
  if (type === "declined") return "Request declined";
  return "Tier reverted";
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
