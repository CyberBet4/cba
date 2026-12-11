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

export function reviewableDocuments(request: TierUpgradeRequest) {
  if (request.status !== "pending") return [];
  return request.documents.filter((document) =>
    isReviewable(currentSubmission(document)),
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

export function tierLabel(tier: number) {
  return `Tier ${tier}`;
}
