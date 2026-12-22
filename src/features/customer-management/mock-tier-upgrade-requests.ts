import type {
  DocumentFileType,
  DocumentReviewEvent,
  DocumentReviewStatus,
  DocumentSubmission,
  TierRequestDocument,
  TierRequestHistoryEvent,
  TierRequestHistoryEventType,
  TierUpgradeRequest,
} from "@/features/customer-management/types";

/**
 * ILLUSTRATIVE TIER UPGRADE REQUESTS — NOT PRODUCTION DATA
 * --------------------------------------------------------
 * The queue supports two administrative upgrade paths with independent
 * document requirements:
 * - Tier 3 → Tier 4: four required customer-submitted documents and optional
 *   company directors.
 * - Tier 4 → Tier 5: documents auto-approved during the Tier 4 upgrade are
 *   reopened for manual Tier 5 verification.
 *
 * No backend endpoint, persistence rule or mobile-app behaviour is implied.
 */

export const TIER4_AUTO_REVIEWER = "Automatic (Tier 4 upgrade)";

let sequence = 0;
const nextId = (prefix: string) => `${prefix}_${++sequence}`;

function event(
  status: DocumentReviewEvent["status"],
  at: string,
  options?: { reviewer?: string; reason?: string; feedback?: string },
): DocumentReviewEvent {
  return { id: nextId("tier_doc_evt"), status, at, ...options };
}

function submission({
  fileName,
  fileType,
  uploadedAt,
  tier4ApprovedAt,
  reviewStatus,
  reviewedAt,
  reviewedBy,
  rejectionReason,
  rejectionFeedback,
}: {
  fileName: string;
  fileType: DocumentFileType;
  uploadedAt: string;
  tier4ApprovedAt: string;
  reviewStatus: DocumentReviewStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  rejectionFeedback?: string;
}): DocumentSubmission {
  const history: DocumentReviewEvent[] = [
    event("uploaded", uploadedAt, { reviewer: "customer" }),
    event("auto-approved", tier4ApprovedAt, {
      reviewer: TIER4_AUTO_REVIEWER,
    }),
  ];

  if (reviewStatus === "accepted") {
    history.push(
      event("accepted", reviewedAt ?? tier4ApprovedAt, {
        reviewer: reviewedBy ?? "Demo Operator",
      }),
    );
  } else if (reviewStatus === "rejected") {
    history.push(
      event("rejected", reviewedAt ?? tier4ApprovedAt, {
        reviewer: reviewedBy ?? "Demo Operator",
        reason: rejectionReason,
        feedback: rejectionFeedback,
      }),
    );
  }

  return {
    id: nextId("tier_doc_sub"),
    fileName,
    fileType,
    uploadedAt,
    uploadedBy: "customer",
    reviewStatus,
    rejectionReason,
    rejectionFeedback,
    reviewedAt,
    reviewedBy,
    autoApprovedDuringTier4: true,
    autoApprovedAt: tier4ApprovedAt,
    autoApprovedBy: TIER4_AUTO_REVIEWER,
    history,
  };
}

function tier4Submission({
  fileName,
  fileType,
  uploadedAt,
  reviewStatus = "pending",
  reviewedAt,
  reviewedBy,
  rejectionReason,
  rejectionFeedback,
}: {
  fileName: string;
  fileType: DocumentFileType;
  uploadedAt: string;
  reviewStatus?: DocumentReviewStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  rejectionFeedback?: string;
}): DocumentSubmission {
  const history: DocumentReviewEvent[] = [
    event("uploaded", uploadedAt, { reviewer: "customer" }),
  ];
  if (reviewStatus === "accepted") {
    history.push(
      event("accepted", reviewedAt ?? uploadedAt, {
        reviewer: reviewedBy ?? "Demo Operator",
      }),
    );
  } else if (reviewStatus === "rejected") {
    history.push(
      event("rejected", reviewedAt ?? uploadedAt, {
        reviewer: reviewedBy ?? "Demo Operator",
        reason: rejectionReason,
        feedback: rejectionFeedback,
      }),
    );
  }
  return {
    id: nextId("tier_doc_sub"),
    fileName,
    fileType,
    uploadedAt,
    uploadedBy: "customer",
    reviewStatus,
    rejectionReason,
    rejectionFeedback,
    reviewedAt,
    reviewedBy,
    history,
  };
}

function tier4Document(
  name: string,
  fileName: string,
  fileType: DocumentFileType,
  uploadedAt: string,
  review?: {
    status: DocumentReviewStatus;
    reviewedAt?: string;
    reviewedBy?: string;
  },
): TierRequestDocument {
  return {
    id: nextId("tier_document"),
    name,
    required: true,
    submissions: [
      tier4Submission({
        fileName,
        fileType,
        uploadedAt,
        reviewStatus: review?.status ?? "pending",
        reviewedAt: review?.reviewedAt,
        reviewedBy: review?.reviewedBy,
      }),
    ],
  };
}

function tier4Submitted(at: string): TierRequestHistoryEvent {
  return historyEvent("submitted", at, "Customer", {
    detail: "Tier 4 upgrade request submitted. Current tier: Tier 3.",
  });
}

function directorIdentificationDocument(
  fileName: string,
  fileType: DocumentFileType,
  uploadedAt: string,
): DocumentSubmission {
  return {
    id: nextId("director_id_document"),
    fileName,
    fileType,
    uploadedAt,
    uploadedBy: "customer",
    reviewStatus: "pending",
    history: [event("uploaded", uploadedAt, { reviewer: "customer" })],
  };
}

function document_(
  name: string,
  fileName: string,
  fileType: DocumentFileType,
  uploadedAt: string,
  tier4ApprovedAt: string,
  tier5?: {
    status: DocumentReviewStatus;
    reviewedAt?: string;
    reviewedBy?: string;
    rejectionReason?: string;
    rejectionFeedback?: string;
  },
): TierRequestDocument {
  return {
    id: nextId("tier_document"),
    name,
    required: true,
    submissions: [
      submission({
        fileName,
        fileType,
        uploadedAt,
        tier4ApprovedAt,
        reviewStatus: tier5?.status ?? "pending",
        reviewedAt: tier5?.reviewedAt,
        reviewedBy: tier5?.reviewedBy,
        rejectionReason: tier5?.rejectionReason,
        rejectionFeedback: tier5?.rejectionFeedback,
      }),
    ],
  };
}

function historyEvent(
  type: TierRequestHistoryEventType,
  at: string,
  actor: string,
  options?: {
    detail?: string;
    reason?: string;
    feedback?: string;
    tierAfter?: number;
  },
): TierRequestHistoryEvent {
  return { id: nextId("tier_request_hist"), type, at, actor, ...options };
}

function submitted(at: string): TierRequestHistoryEvent {
  return historyEvent(
    "submitted",
    at,
    "Customer",
    { detail: "Tier 5 upgrade request submitted. Current tier: Tier 4." },
  );
}

function approvedAt(at: string): TierRequestHistoryEvent[] {
  return [
    historyEvent("approved", at, "Demo Operator", {
      detail: "Tier 5 upgrade approved. Customer tier updated to Tier 5.",
      tierAfter: 5,
    }),
  ];
}

function declinedAfterDocumentRejection(
  at: string,
  documentName: string,
  reason: string,
  feedback: string,
): TierRequestHistoryEvent[] {
  return [
    historyEvent("document-rejected", at, "Demo Operator", {
      detail: `Required document rejected during Tier 5 verification: ${documentName}.`,
      reason,
      feedback,
    }),
    historyEvent("declined", at, "System", {
      detail: `Tier 5 upgrade request declined because ${documentName} was rejected.`,
      reason,
      feedback,
    }),
    historyEvent("tier-reverted", at, "System", {
      detail: "Customer tier reverted from Tier 4 to Tier 3.",
      tierAfter: 3,
    }),
  ];
}

function declinedManually(at: string, note: string): TierRequestHistoryEvent[] {
  return [
    historyEvent("declined", at, "Demo Operator", {
      detail: `Tier 5 upgrade request declined. ${note}`,
    }),
    historyEvent("tier-reverted", at, "System", {
      detail: "Customer tier reverted from Tier 4 to Tier 3.",
      tierAfter: 3,
    }),
  ];
}

export function createTierUpgradeRequests(): TierUpgradeRequest[] {
  sequence = 0;

  return [
    {
      id: "tier_req_001",
      reference: "TIR-2401",
      customerId: "cus_1001",
      customerName: "Adaeze Okafor",
      mobileNumber: "+234 803 412 7781",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-09T09:20:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2014488720",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate.pdf",
          "pdf",
          "2026-11-18T09:00:00.000Z",
          "2026-11-18T09:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-09T11:10:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Status Report",
          "status-report.pdf",
          "pdf",
          "2026-11-18T09:02:00.000Z",
          "2026-11-18T09:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-09T11:12:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "proof-of-address.jpg",
          "image",
          "2026-11-18T09:04:00.000Z",
          "2026-11-18T09:09:00.000Z",
        ),
      ],
      history: [submitted("2026-12-09T09:20:00.000Z")],
    },
    {
      id: "tier_req_002",
      reference: "TIR-2402",
      customerId: "cus_1002",
      customerName: "Musa Bello",
      mobileNumber: "+234 806 337 9014",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-08T13:05:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2019981234",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-mb.pdf",
          "pdf",
          "2026-11-15T13:00:00.000Z",
          "2026-11-15T13:05:00.000Z",
        ),
        document_(
          "Proof of Address",
          "utility-bill-mb.jpg",
          "image",
          "2026-11-15T13:02:00.000Z",
          "2026-11-15T13:07:00.000Z",
        ),
        document_(
          "Status Report",
          "status-report-mb.pdf",
          "pdf",
          "2026-11-15T13:04:00.000Z",
          "2026-11-15T13:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-09T08:42:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [submitted("2026-12-08T13:05:00.000Z")],
    },
    {
      id: "tier_req_003",
      reference: "TIR-2403",
      customerId: "cus_1003",
      customerName: "Chiamaka Adeyemi",
      mobileNumber: "+234 810 225 6672",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-07T10:30:00.000Z",
      channel: "mobile-banking",
      accountType: "business",
      accountNumber: "2013378921",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-ca.pdf",
          "pdf",
          "2026-11-10T10:00:00.000Z",
          "2026-11-10T10:05:00.000Z",
        ),
        document_(
          "Status Report",
          "status-report-ca.pdf",
          "pdf",
          "2026-11-10T10:02:00.000Z",
          "2026-11-10T10:07:00.000Z",
        ),
        document_(
          "Proof of Address",
          "address-ca.jpg",
          "image",
          "2026-11-10T10:04:00.000Z",
          "2026-11-10T10:09:00.000Z",
        ),
      ],
      history: [submitted("2026-12-07T10:30:00.000Z")],
    },
    {
      id: "tier_req_004",
      reference: "TIR-2404",
      customerId: "cus_1004",
      customerName: "Tunde Ibrahim",
      mobileNumber: "+234 802 771 6650",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-06T08:45:00.000Z",
      channel: "teller",
      accountType: "personal",
      accountNumber: "2016629013",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-ti.pdf",
          "pdf",
          "2026-11-05T08:00:00.000Z",
          "2026-11-05T08:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-07T10:02:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Status Report",
          "status-report-ti.pdf",
          "pdf",
          "2026-11-05T08:02:00.000Z",
          "2026-11-05T08:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-07T10:04:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "address-ti.jpg",
          "image",
          "2026-11-05T08:04:00.000Z",
          "2026-11-05T08:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-07T10:06:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [submitted("2026-12-06T08:45:00.000Z")],
    },
    {
      id: "tier_req_005",
      reference: "TIR-2398",
      customerId: "cus_1005",
      customerName: "Ngozi Eze",
      mobileNumber: "+234 809 103 4472",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "approved",
      submittedAt: "2026-12-02T11:15:00.000Z",
      channel: "mobile-banking",
      accountType: "business",
      accountNumber: "2017743201",
      reviewedAt: "2026-12-04T14:20:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-ne.pdf",
          "pdf",
          "2026-11-01T11:00:00.000Z",
          "2026-11-01T11:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-04T14:10:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Status Report",
          "status-report-ne.pdf",
          "pdf",
          "2026-11-01T11:02:00.000Z",
          "2026-11-01T11:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-04T14:12:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "address-ne.jpg",
          "image",
          "2026-11-01T11:04:00.000Z",
          "2026-11-01T11:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-04T14:14:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [
        submitted("2026-12-02T11:15:00.000Z"),
        ...approvedAt("2026-12-04T14:20:00.000Z"),
      ],
    },
    {
      id: "tier_req_006",
      reference: "TIR-2391",
      customerId: "cus_1006",
      customerName: "Samuel Balogun",
      mobileNumber: "+234 805 550 0187",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "declined",
      submittedAt: "2026-11-29T09:00:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2015589120",
      reviewedAt: "2026-12-01T16:05:00.000Z",
      reviewedBy: "Demo Operator",
      decisionNote:
        "Tier 5 request declined after required document rejection: Proof of Address.",
      documents: [
        document_(
          "Proof of Address",
          "address-sb.jpg",
          "image",
          "2026-10-25T09:04:00.000Z",
          "2026-10-25T09:09:00.000Z",
          {
            status: "rejected",
            reviewedAt: "2026-12-01T16:05:00.000Z",
            reviewedBy: "Demo Operator",
            rejectionReason: "address-not-visible",
            rejectionFeedback:
              "The address line is blurred and cannot be verified.",
          },
        ),
        document_(
          "CAC Certificate",
          "cac-certificate-sb.pdf",
          "pdf",
          "2026-10-25T09:02:00.000Z",
          "2026-10-25T09:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-01T16:02:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [
        submitted("2026-11-29T09:00:00.000Z"),
        ...declinedAfterDocumentRejection(
          "2026-12-01T16:05:00.000Z",
          "Proof of Address",
          "address-not-visible",
          "The address line is blurred and cannot be verified.",
        ),
      ],
    },
    {
      id: "tier_req_007",
      reference: "TIR-2405",
      customerId: "cus_1007",
      customerName: "Kemi Musa",
      mobileNumber: "+234 813 248 7710",
      customerKind: "partner",
      partnerName: "Musa Ventures",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-10T08:10:00.000Z",
      channel: "api-baas",
      accountType: "business",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-km.pdf",
          "pdf",
          "2026-11-20T08:00:00.000Z",
          "2026-11-20T08:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-10T13:15:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Board Resolution",
          "board-resolution-km.pdf",
          "pdf",
          "2026-11-20T08:02:00.000Z",
          "2026-11-20T08:07:00.000Z",
        ),
        document_(
          "Proof of Address",
          "address-km.jpg",
          "image",
          "2026-11-20T08:04:00.000Z",
          "2026-11-20T08:09:00.000Z",
        ),
      ],
      history: [submitted("2026-12-10T08:10:00.000Z")],
    },
    {
      id: "tier_req_008",
      reference: "TIR-2400",
      customerId: "cus_1008",
      customerName: "Olamide Adebayo",
      mobileNumber: "+234 807 391 6603",
      customerKind: "partner",
      partnerName: "Adebayo Merchants",
      currentTier: 4,
      requestedTier: 5,
      status: "approved",
      submittedAt: "2026-12-01T10:40:00.000Z",
      channel: "api-baas",
      accountType: "business",
      reviewedAt: "2026-12-03T12:30:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-oa.pdf",
          "pdf",
          "2026-10-30T10:00:00.000Z",
          "2026-10-30T10:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-03T12:20:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Board Resolution",
          "board-resolution-oa.pdf",
          "pdf",
          "2026-10-30T10:02:00.000Z",
          "2026-10-30T10:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-03T12:22:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "address-oa.jpg",
          "image",
          "2026-10-30T10:04:00.000Z",
          "2026-10-30T10:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-03T12:24:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [
        submitted("2026-12-01T10:40:00.000Z"),
        ...approvedAt("2026-12-03T12:30:00.000Z"),
      ],
    },
    {
      id: "tier_req_009",
      reference: "TIR-2406",
      customerId: "cus_1009",
      customerName: "Rita Nwosu",
      mobileNumber: "+234 808 610 3329",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-10T15:25:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2019903812",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-rn.pdf",
          "pdf",
          "2026-11-22T15:00:00.000Z",
          "2026-11-22T15:05:00.000Z",
        ),
        document_(
          "Status Report",
          "status-report-rn.pdf",
          "pdf",
          "2026-11-22T15:02:00.000Z",
          "2026-11-22T15:07:00.000Z",
        ),
        document_(
          "Proof of Address",
          "address-rn.jpg",
          "image",
          "2026-11-22T15:04:00.000Z",
          "2026-11-22T15:09:00.000Z",
        ),
      ],
      history: [submitted("2026-12-10T15:25:00.000Z")],
    },
    {
      id: "tier_req_010",
      reference: "TIR-2407",
      customerId: "cus_1010",
      customerName: "Fatima Lawal",
      mobileNumber: "+234 806 119 2257",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-11T07:40:00.000Z",
      channel: "ussd",
      accountType: "personal",
      accountNumber: "2011129904",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-fl.pdf",
          "pdf",
          "2026-11-25T07:00:00.000Z",
          "2026-11-25T07:05:00.000Z",
        ),
        document_(
          "Status Report",
          "status-report-fl.pdf",
          "pdf",
          "2026-11-25T07:02:00.000Z",
          "2026-11-25T07:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-11T09:10:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "address-fl.jpg",
          "image",
          "2026-11-25T07:04:00.000Z",
          "2026-11-25T07:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-11T09:12:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [submitted("2026-12-11T07:40:00.000Z")],
    },
    {
      id: "tier_req_011",
      reference: "TIR-2394",
      customerId: "cus_1011",
      customerName: "John Okonkwo",
      mobileNumber: "+234 802 889 1134",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "approved",
      submittedAt: "2026-11-30T12:20:00.000Z",
      channel: "physical-bank",
      accountType: "personal",
      accountNumber: "2012247819",
      reviewedAt: "2026-12-02T11:45:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-jo.pdf",
          "pdf",
          "2026-10-28T12:00:00.000Z",
          "2026-10-28T12:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-02T11:40:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "address-jo.jpg",
          "image",
          "2026-10-28T12:04:00.000Z",
          "2026-10-28T12:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-02T11:42:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [
        submitted("2026-11-30T12:20:00.000Z"),
        ...approvedAt("2026-12-02T11:45:00.000Z"),
      ],
    },
    {
      id: "tier_req_012",
      reference: "TIR-2390",
      customerId: "cus_1012",
      customerName: "Halima Sani",
      mobileNumber: "+234 809 443 8826",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "declined",
      submittedAt: "2026-11-28T10:05:00.000Z",
      channel: "pos",
      accountType: "business",
      accountNumber: "2017750930",
      reviewedAt: "2026-11-30T09:25:00.000Z",
      reviewedBy: "Demo Operator",
      decisionNote: "Tier 5 criteria not met.",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-hs.pdf",
          "pdf",
          "2026-10-24T10:00:00.000Z",
          "2026-10-24T10:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-11-30T09:20:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [
        submitted("2026-11-28T10:05:00.000Z"),
        ...declinedManually("2026-11-30T09:25:00.000Z", "Tier 5 criteria not met."),
      ],
    },
    {
      id: "tier_req_013",
      reference: "TIR-2408",
      customerId: "cus_1013",
      customerName: "David Umeh",
      mobileNumber: "+234 811 027 9940",
      customerKind: "partner",
      partnerName: "Umeh & Co.",
      currentTier: 4,
      requestedTier: 5,
      status: "pending",
      submittedAt: "2026-12-11T09:00:00.000Z",
      channel: "api-baas",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-du.pdf",
          "pdf",
          "2026-11-26T09:00:00.000Z",
          "2026-11-26T09:05:00.000Z",
        ),
        document_(
          "Board Resolution",
          "board-resolution-du.pdf",
          "pdf",
          "2026-11-26T09:02:00.000Z",
          "2026-11-26T09:07:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-12-11T12:10:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [submitted("2026-12-11T09:00:00.000Z")],
    },
    {
      id: "tier_req_014",
      reference: "TIR-2388",
      customerId: "cus_1014",
      customerName: "Blessing Ali",
      mobileNumber: "+234 807 888 6719",
      customerKind: "customer",
      currentTier: 4,
      requestedTier: 5,
      status: "approved",
      submittedAt: "2026-11-27T14:10:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2019983654",
      reviewedAt: "2026-11-29T10:40:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        document_(
          "CAC Certificate",
          "cac-certificate-ba.pdf",
          "pdf",
          "2026-10-20T14:00:00.000Z",
          "2026-10-20T14:05:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-11-29T10:30:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
        document_(
          "Proof of Address",
          "address-ba.jpg",
          "image",
          "2026-10-20T14:04:00.000Z",
          "2026-10-20T14:09:00.000Z",
          {
            status: "accepted",
            reviewedAt: "2026-11-29T10:32:00.000Z",
            reviewedBy: "Demo Operator",
          },
        ),
      ],
      history: [
        submitted("2026-11-27T14:10:00.000Z"),
        ...approvedAt("2026-11-29T10:40:00.000Z"),
      ],
    },
    {
      id: "tier_req_015",
      reference: "TIR-2410",
      customerId: "cus_1015",
      customerName: "Chinedu Nwankwo",
      mobileNumber: "+234 803 555 0115",
      customerKind: "customer",
      currentTier: 3,
      requestedTier: 4,
      status: "pending",
      submittedAt: "2026-12-12T09:15:00.000Z",
      channel: "mobile-banking",
      accountType: "business",
      accountNumber: "2018845015",
      documents: [
        tier4Document(
          "Proof of Address",
          "proof-of-address-cn.jpg",
          "image",
          "2026-12-11T08:10:00.000Z",
        ),
        tier4Document(
          "Memorandum & Articles of Association",
          "memorandum-articles-cn.pdf",
          "pdf",
          "2026-12-11T08:12:00.000Z",
        ),
        tier4Document(
          "Certificate of Incorporation",
          "certificate-incorporation-cn.pdf",
          "pdf",
          "2026-12-11T08:14:00.000Z",
        ),
        tier4Document(
          "Board Resolution",
          "board-resolution-cn.pdf",
          "pdf",
          "2026-12-11T08:16:00.000Z",
        ),
      ],
      companyDirectors: [
        {
          id: "director_cn_1",
          firstName: "Chinedu",
          lastName: "Nwankwo",
          email: "chinedu.nwankwo@example.com",
          phoneNumber: "+234 803 555 0115",
          dateOfBirth: "1986-04-12",
          meansOfIdentification: "National Identity Card (NIN)",
          identificationDocument: directorIdentificationDocument(
            "chinedu-nin-card.pdf",
            "pdf",
            "2026-12-11T08:08:00.000Z",
          ),
        },
        {
          id: "director_cn_2",
          firstName: "Amaka",
          lastName: "Nwankwo",
          email: "amaka.nwankwo@example.com",
          phoneNumber: "+234 806 555 0116",
          dateOfBirth: "1990-09-23",
          meansOfIdentification: "International Passport",
          identificationDocument: directorIdentificationDocument(
            "amaka-passport.jpg",
            "image",
            "2026-12-11T08:09:00.000Z",
          ),
        },
      ],
      history: [tier4Submitted("2026-12-12T09:15:00.000Z")],
    },
    {
      id: "tier_req_016",
      reference: "TIR-2411",
      customerId: "cus_1016",
      customerName: "Kelechi Umeh",
      mobileNumber: "+234 809 555 0116",
      customerKind: "customer",
      currentTier: 3,
      requestedTier: 4,
      status: "pending",
      submittedAt: "2026-12-11T16:40:00.000Z",
      channel: "teller",
      accountType: "business",
      accountNumber: "2019955016",
      documents: [
        tier4Document(
          "Proof of Address",
          "proof-of-address-ku.jpg",
          "image",
          "2026-12-10T15:05:00.000Z",
        ),
        tier4Document(
          "Memorandum & Articles of Association",
          "memorandum-articles-ku.pdf",
          "pdf",
          "2026-12-10T15:07:00.000Z",
        ),
        tier4Document(
          "Certificate of Incorporation",
          "certificate-incorporation-ku.pdf",
          "pdf",
          "2026-12-10T15:09:00.000Z",
        ),
        tier4Document(
          "Board Resolution",
          "board-resolution-ku.pdf",
          "pdf",
          "2026-12-10T15:11:00.000Z",
        ),
      ],
      history: [tier4Submitted("2026-12-11T16:40:00.000Z")],
    },
  ];
}

export const DOCUMENT_REJECTION_REASONS = [
  {
    id: "unclear",
    label: "Document is unclear or unreadable",
  },
  {
    id: "missing-information",
    label: "Required information is missing",
  },
  {
    id: "name-mismatch",
    label: "Name does not match customer records",
  },
  {
    id: "address-mismatch",
    label: "Address does not match customer records",
  },
  {
    id: "address-not-visible",
    label: "Address is not clearly visible",
  },
  {
    id: "expired",
    label: "Document is expired",
  },
  {
    id: "wrong-type",
    label: "Document type is incorrect",
  },
  {
    id: "incomplete",
    label: "Document appears incomplete",
  },
  {
    id: "invalid",
    label: "Document is invalid or unverifiable",
  },
  {
    id: "other",
    label: "Other",
  },
] as const;

export function rejectionReasonLabel(reason: string | undefined) {
  if (!reason) return "";
  return (
    DOCUMENT_REJECTION_REASONS.find((entry) => entry.id === reason)?.label ??
    reason
  );
}
