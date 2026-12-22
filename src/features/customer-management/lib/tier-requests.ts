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

/** Required documents that still block overall approval. */
export function approvalBlockers(request: TierUpgradeRequest) {
  return request.documents.filter(
    (document) => document.required && !isRequiredDocumentAccepted(document),
  );
}

export function directorApprovalBlockers(request: TierUpgradeRequest) {
  return (request.companyDirectors ?? []).filter(
    (director) => director.identificationDocument.reviewStatus !== "accepted",
  );
}

export function canApproveRequest(request: TierUpgradeRequest) {
  return (
    request.status === "pending" &&
    isSupportedTierUpgradeRequest(request) &&
    request.documents.every(
      (document) =>
        !document.required || isRequiredDocumentAccepted(document),
    ) &&
    (request.companyDirectors ?? []).every(
      (director) => director.identificationDocument.reviewStatus === "accepted",
    )
  );
}

/** Fixed platform tiers for the supported customer upgrade paths. */
export const TIER4_SOURCE_TIER = 3;
export const TIER4_TARGET_TIER = 4;
export const TIER5_SOURCE_TIER = 4;
export const TIER5_TARGET_TIER = 5;
export const TIER5_REVERTED_TIER = 3;

export function isTier4UpgradeRequest(request: TierUpgradeRequest) {
  return (
    request.currentTier === TIER4_SOURCE_TIER &&
    request.requestedTier === TIER4_TARGET_TIER
  );
}

export function isTier5UpgradeRequest(request: TierUpgradeRequest) {
  return (
    request.currentTier === TIER5_SOURCE_TIER &&
    request.requestedTier === TIER5_TARGET_TIER
  );
}

export function isSupportedTierUpgradeRequest(request: TierUpgradeRequest) {
  return (
    isTier4UpgradeRequest(request) || isTier5UpgradeRequest(request)
  );
}

export function declinedTierForRequest(request: TierUpgradeRequest) {
  if (isTier4UpgradeRequest(request)) {
    return request.currentTier ?? TIER4_SOURCE_TIER;
  }
  return TIER5_REVERTED_TIER;
}

/**
 * Customer tier after the request's current state. Pending requests leave the
 * customer at their current tier; approval moves them to the requested tier;
 * decline keeps Tier 3 → Tier 4 applicants at Tier 3 and reverts Tier 4 → Tier 5
 * applicants to Tier 3.
 */
export function customerTierForRequest(request: TierUpgradeRequest) {
  if (request.status === "approved") return request.requestedTier;
  if (request.status === "declined") return declinedTierForRequest(request);
  return request.currentTier ?? TIER5_SOURCE_TIER;
}

export function requestHistoryLabel(type: TierRequestHistoryEventType) {
  if (type === "submitted") return "Request submitted";
  if (type === "document-rejected") return "Document rejected";
  if (type === "director-accepted") return "Director document accepted";
  if (type === "director-rejected") return "Director document rejected";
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
