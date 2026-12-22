export type TierRequestStatus = "pending" | "approved" | "declined";

export type DocumentReviewStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "resubmitted";

export type DocumentFileType = "image" | "pdf";

export type CustomerKind = "customer" | "partner";

/** Established CBA submission channels. */
export type SubmissionChannelId =
  | "mobile-banking"
  | "api-baas"
  | "teller"
  | "ussd"
  | "pos"
  | "physical-bank";

/** Account classification recorded against the request. */
export type AccountTypeId = "personal" | "business";

export interface DocumentReviewEvent {
  id: string;
  status: DocumentReviewStatus | "uploaded" | "auto-approved";
  at: string;
  reviewer?: string;
  reason?: string;
  feedback?: string;
}

export interface DocumentSubmission {
  id: string;
  fileName: string;
  fileType: DocumentFileType;
  uploadedAt: string;
  uploadedBy: "customer" | "partner";
  reviewStatus: DocumentReviewStatus;
  rejectionReason?: string;
  rejectionFeedback?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  /**
   * Historical documents auto-approved during a prior Tier 4 upgrade still
   * require manual verification for Tier 5.
   */
  autoApprovedDuringTier4?: boolean;
  autoApprovedAt?: string;
  autoApprovedBy?: string;
  history: DocumentReviewEvent[];
}

export type TierRequestHistoryEventType =
  | "submitted"
  | "document-rejected"
  | "director-accepted"
  | "director-rejected"
  | "approved"
  | "declined"
  | "tier-reverted";

export interface TierRequestHistoryEvent {
  id: string;
  type: TierRequestHistoryEventType;
  at: string;
  actor: string;
  detail?: string;
  reason?: string;
  feedback?: string;
  /** Customer tier after this event, where the event changes it. */
  tierAfter?: number;
}

export interface TierRequestDocument {
  id: string;
  name: string;
  required: boolean;
  /** Oldest first. The last submission is the current one. */
  submissions: DocumentSubmission[];
}

export interface CompanyDirector {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  meansOfIdentification: string;
  /** Uploaded identification document reviewed independently per director. */
  identificationDocument: DocumentSubmission;
}

export interface TierUpgradeRequest {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  mobileNumber: string;
  customerKind: CustomerKind;
  partnerName?: string;
  currentTier?: number;
  requestedTier: number;
  status: TierRequestStatus;
  submittedAt: string;
  channel: SubmissionChannelId;
  /** Undefined when the account classification is not recorded. */
  accountType?: AccountTypeId;
  accountNumber?: string;
  documents: TierRequestDocument[];
  /** Optional Tier 3 → Tier 4 applicant information. */
  companyDirectors?: CompanyDirector[];
  reviewedAt?: string;
  reviewedBy?: string;
  decisionNote?: string;
  /** Append-only request lifecycle, including tier changes. */
  history: TierRequestHistoryEvent[];
}
