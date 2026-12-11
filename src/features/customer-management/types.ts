export type TierRequestStatus = "pending" | "approved" | "declined";

export type DocumentReviewStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "resubmitted";

export type DocumentFileType = "image" | "pdf";

export type CustomerKind = "customer" | "partner";

export interface DocumentReviewEvent {
  id: string;
  status: DocumentReviewStatus | "uploaded";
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
  history: DocumentReviewEvent[];
}

export interface TierRequestDocument {
  id: string;
  name: string;
  required: boolean;
  /** Oldest first. The last submission is the current one. */
  submissions: DocumentSubmission[];
}

export interface TierUpgradeRequest {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  mobileNumber: string;
  customerKind: CustomerKind;
  partnerName?: string;
  currentTier: number;
  requestedTier: number;
  status: TierRequestStatus;
  submittedAt: string;
  channel: string;
  accountNumber?: string;
  documents: TierRequestDocument[];
  reviewedAt?: string;
  reviewedBy?: string;
  decisionNote?: string;
}
