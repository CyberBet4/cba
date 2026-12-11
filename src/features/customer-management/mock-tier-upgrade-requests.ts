import type {
  DocumentFileType,
  DocumentReviewEvent,
  DocumentReviewStatus,
  DocumentSubmission,
  TierRequestDocument,
  TierUpgradeRequest,
} from "@/features/customer-management/types";

/**
 * ILLUSTRATIVE TIER UPGRADE REQUESTS — NOT PRODUCTION DATA
 * --------------------------------------------------------
 * Document-level review, rejection reasons and resubmission states are local
 * frontend fixtures. No backend endpoint, persistence rule or mobile-app
 * replacement upload is implied.
 */

let sequence = 0;
const nextId = () => `tier_doc_${++sequence}`;

function event(
  status: DocumentReviewEvent["status"],
  at: string,
  options?: { reviewer?: string; reason?: string; feedback?: string },
): DocumentReviewEvent {
  return {
    id: nextId(),
    status,
    at,
    ...options,
  };
}

function submission({
  fileName,
  fileType,
  uploadedAt,
  reviewStatus,
  uploadedBy = "customer",
  rejectionReason,
  rejectionFeedback,
  reviewedAt,
  reviewedBy,
  history,
}: {
  fileName: string;
  fileType: DocumentFileType;
  uploadedAt: string;
  reviewStatus: DocumentReviewStatus;
  uploadedBy?: DocumentSubmission["uploadedBy"];
  rejectionReason?: string;
  rejectionFeedback?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  history?: DocumentReviewEvent[];
}): DocumentSubmission {
  return {
    id: nextId(),
    fileName,
    fileType,
    uploadedAt,
    uploadedBy,
    reviewStatus,
    rejectionReason,
    rejectionFeedback,
    reviewedAt,
    reviewedBy,
    history:
      history ??
      [event("uploaded", uploadedAt, { reviewer: uploadedBy })],
  };
}

function pendingDocument(
  name: string,
  fileName: string,
  fileType: DocumentFileType,
  uploadedAt: string,
  required = true,
): TierRequestDocument {
  return {
    id: nextId(),
    name,
    required,
    submissions: [
      submission({ fileName, fileType, uploadedAt, reviewStatus: "pending" }),
    ],
  };
}

function acceptedDocument(
  name: string,
  fileName: string,
  fileType: DocumentFileType,
  uploadedAt: string,
  reviewedAt: string,
  required = true,
): TierRequestDocument {
  return {
    id: nextId(),
    name,
    required,
    submissions: [
      submission({
        fileName,
        fileType,
        uploadedAt,
        reviewStatus: "accepted",
        reviewedAt,
        reviewedBy: "Demo Operator",
        history: [
          event("uploaded", uploadedAt, { reviewer: "customer" }),
          event("accepted", reviewedAt, { reviewer: "Demo Operator" }),
        ],
      }),
    ],
  };
}

function rejectedDocument(
  name: string,
  fileName: string,
  fileType: DocumentFileType,
  uploadedAt: string,
  reviewedAt: string,
  reason: string,
  feedback?: string,
  required = true,
): TierRequestDocument {
  return {
    id: nextId(),
    name,
    required,
    submissions: [
      submission({
        fileName,
        fileType,
        uploadedAt,
        reviewStatus: "rejected",
        rejectionReason: reason,
        rejectionFeedback: feedback,
        reviewedAt,
        reviewedBy: "Demo Operator",
        history: [
          event("uploaded", uploadedAt, { reviewer: "customer" }),
          event("rejected", reviewedAt, {
            reviewer: "Demo Operator",
            reason,
            feedback,
          }),
        ],
      }),
    ],
  };
}

function resubmittedDocument(
  name: string,
  originalFileName: string,
  replacementFileName: string,
  fileType: DocumentFileType,
  originalUploadedAt: string,
  rejectedAt: string,
  reason: string,
  feedback: string,
  replacementUploadedAt: string,
  required = true,
): TierRequestDocument {
  const original = submission({
    fileName: originalFileName,
    fileType,
    uploadedAt: originalUploadedAt,
    reviewStatus: "rejected",
    rejectionReason: reason,
    rejectionFeedback: feedback,
    reviewedAt: rejectedAt,
    reviewedBy: "Demo Operator",
    history: [
      event("uploaded", originalUploadedAt, { reviewer: "customer" }),
      event("rejected", rejectedAt, {
        reviewer: "Demo Operator",
        reason,
        feedback,
      }),
    ],
  });
  const replacement = submission({
    fileName: replacementFileName,
    fileType,
    uploadedAt: replacementUploadedAt,
    reviewStatus: "resubmitted",
    history: [
      event("uploaded", replacementUploadedAt, { reviewer: "customer" }),
      event("resubmitted", replacementUploadedAt, {
        reviewer: "customer",
        feedback: "Replacement document uploaded from the mobile app.",
      }),
    ],
  });

  return {
    id: nextId(),
    name,
    required,
    submissions: [original, replacement],
  };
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
      currentTier: 1,
      requestedTier: 2,
      status: "pending",
      submittedAt: "2026-12-09T09:20:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2014488720",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate.pdf",
          "pdf",
          "2026-12-09T09:22:00.000Z",
          "2026-12-09T11:10:00.000Z",
        ),
        acceptedDocument(
          "Status Report",
          "status-report.pdf",
          "pdf",
          "2026-12-09T09:24:00.000Z",
          "2026-12-09T11:12:00.000Z",
        ),
        pendingDocument(
          "Proof of Address",
          "proof-of-address.jpg",
          "image",
          "2026-12-09T09:26:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_002",
      reference: "TIR-2402",
      customerId: "cus_1002",
      customerName: "Musa Bello",
      mobileNumber: "+234 806 337 9014",
      customerKind: "customer",
      currentTier: 1,
      requestedTier: 2,
      status: "pending",
      submittedAt: "2026-12-08T13:05:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2019981234",
      documents: [
        pendingDocument(
          "CAC Certificate",
          "cac-certificate-mb.pdf",
          "pdf",
          "2026-12-08T13:08:00.000Z",
        ),
        rejectedDocument(
          "Proof of Address",
          "utility-bill-old.jpg",
          "image",
          "2026-12-08T13:10:00.000Z",
          "2026-12-09T08:40:00.000Z",
          "address-does-not-match",
          "The uploaded address differs from the registered customer address.",
        ),
        acceptedDocument(
          "Status Report",
          "status-report-mb.pdf",
          "pdf",
          "2026-12-08T13:12:00.000Z",
          "2026-12-09T08:42:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_003",
      reference: "TIR-2403",
      customerId: "cus_1003",
      customerName: "Chiamaka Adeyemi",
      mobileNumber: "+234 810 225 6672",
      customerKind: "customer",
      currentTier: 2,
      requestedTier: 3,
      status: "pending",
      submittedAt: "2026-12-07T10:30:00.000Z",
      channel: "mobile-banking",
      accountType: "business",
      accountNumber: "2013378921",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-ca.pdf",
          "pdf",
          "2026-12-07T10:32:00.000Z",
          "2026-12-08T09:15:00.000Z",
        ),
        acceptedDocument(
          "Status Report",
          "status-report-ca.pdf",
          "pdf",
          "2026-12-07T10:34:00.000Z",
          "2026-12-08T09:18:00.000Z",
        ),
        resubmittedDocument(
          "Proof of Address",
          "address-old.jpg",
          "address-replacement.jpg",
          "image",
          "2026-12-07T10:36:00.000Z",
          "2026-12-08T09:20:00.000Z",
          "address-not-clearly-visible",
          "The address line was blurred. Upload a clearer utility bill.",
          "2026-12-09T15:40:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_004",
      reference: "TIR-2404",
      customerId: "cus_1004",
      customerName: "Tunde Ibrahim",
      mobileNumber: "+234 802 771 6650",
      customerKind: "customer",
      currentTier: 1,
      requestedTier: 2,
      status: "pending",
      submittedAt: "2026-12-06T08:45:00.000Z",
      channel: "teller",
      accountType: "personal",
      accountNumber: "2016629013",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-ti.pdf",
          "pdf",
          "2026-12-06T08:48:00.000Z",
          "2026-12-07T10:02:00.000Z",
        ),
        acceptedDocument(
          "Status Report",
          "status-report-ti.pdf",
          "pdf",
          "2026-12-06T08:51:00.000Z",
          "2026-12-07T10:04:00.000Z",
        ),
        acceptedDocument(
          "Proof of Address",
          "address-ti.jpg",
          "image",
          "2026-12-06T08:54:00.000Z",
          "2026-12-07T10:06:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_005",
      reference: "TIR-2398",
      customerId: "cus_1005",
      customerName: "Ngozi Eze",
      mobileNumber: "+234 809 103 4472",
      customerKind: "customer",
      currentTier: 2,
      requestedTier: 3,
      status: "approved",
      submittedAt: "2026-12-02T11:15:00.000Z",
      channel: "mobile-banking",
      accountType: "business",
      accountNumber: "2017743201",
      reviewedAt: "2026-12-04T14:20:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-ne.pdf",
          "pdf",
          "2026-12-02T11:18:00.000Z",
          "2026-12-04T14:10:00.000Z",
        ),
        acceptedDocument(
          "Status Report",
          "status-report-ne.pdf",
          "pdf",
          "2026-12-02T11:20:00.000Z",
          "2026-12-04T14:12:00.000Z",
        ),
        acceptedDocument(
          "Proof of Address",
          "address-ne.jpg",
          "image",
          "2026-12-02T11:22:00.000Z",
          "2026-12-04T14:14:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_006",
      reference: "TIR-2391",
      customerId: "cus_1006",
      customerName: "Samuel Balogun",
      mobileNumber: "+234 805 550 0187",
      customerKind: "customer",
      currentTier: 1,
      requestedTier: 2,
      status: "declined",
      submittedAt: "2026-11-29T09:00:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2015589120",
      reviewedAt: "2026-12-01T16:05:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        rejectedDocument(
          "Proof of Address",
          "address-sb.jpg",
          "image",
          "2026-11-29T09:04:00.000Z",
          "2026-12-01T16:05:00.000Z",
          "document-is-invalid",
          "The document could not be verified.",
        ),
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-sb.pdf",
          "pdf",
          "2026-11-29T09:02:00.000Z",
          "2026-12-01T16:02:00.000Z",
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
      currentTier: 1,
      requestedTier: 2,
      status: "pending",
      submittedAt: "2026-12-10T08:10:00.000Z",
      channel: "api-baas",
      accountType: "business",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-km.pdf",
          "pdf",
          "2026-12-10T08:12:00.000Z",
          "2026-12-10T13:15:00.000Z",
        ),
        pendingDocument(
          "Board Resolution",
          "board-resolution-km.pdf",
          "pdf",
          "2026-12-10T08:15:00.000Z",
        ),
        pendingDocument(
          "Proof of Address",
          "address-km.jpg",
          "image",
          "2026-12-10T08:17:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_008",
      reference: "TIR-2400",
      customerId: "cus_1008",
      customerName: "Olamide Adebayo",
      mobileNumber: "+234 807 391 6603",
      customerKind: "partner",
      partnerName: "Adebayo Merchants",
      currentTier: 3,
      requestedTier: 5,
      status: "approved",
      submittedAt: "2026-12-01T10:40:00.000Z",
      channel: "api-baas",
      accountType: "business",
      reviewedAt: "2026-12-03T12:30:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-oa.pdf",
          "pdf",
          "2026-12-01T10:42:00.000Z",
          "2026-12-03T12:20:00.000Z",
        ),
        acceptedDocument(
          "Board Resolution",
          "board-resolution-oa.pdf",
          "pdf",
          "2026-12-01T10:44:00.000Z",
          "2026-12-03T12:22:00.000Z",
        ),
        acceptedDocument(
          "Proof of Address",
          "address-oa.jpg",
          "image",
          "2026-12-01T10:46:00.000Z",
          "2026-12-03T12:24:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_009",
      reference: "TIR-2406",
      customerId: "cus_1009",
      customerName: "Rita Nwosu",
      mobileNumber: "+234 808 610 3329",
      customerKind: "customer",
      currentTier: 1,
      requestedTier: 2,
      status: "pending",
      submittedAt: "2026-12-10T15:25:00.000Z",
      channel: "mobile-banking",
      accountType: "personal",
      accountNumber: "2019903812",
      documents: [
        pendingDocument(
          "CAC Certificate",
          "cac-certificate-rn.pdf",
          "pdf",
          "2026-12-10T15:28:00.000Z",
        ),
        pendingDocument(
          "Status Report",
          "status-report-rn.pdf",
          "pdf",
          "2026-12-10T15:30:00.000Z",
        ),
        pendingDocument(
          "Proof of Address",
          "address-rn.jpg",
          "image",
          "2026-12-10T15:32:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_010",
      reference: "TIR-2407",
      customerId: "cus_1010",
      customerName: "Fatima Lawal",
      mobileNumber: "+234 806 119 2257",
      customerKind: "customer",
      currentTier: 1,
      requestedTier: 3,
      status: "pending",
      submittedAt: "2026-12-11T07:40:00.000Z",
      channel: "ussd",
      accountType: "personal",
      accountNumber: "2011129904",
      documents: [
        pendingDocument(
          "CAC Certificate",
          "cac-certificate-fl.pdf",
          "pdf",
          "2026-12-11T07:42:00.000Z",
        ),
        rejectedDocument(
          "Status Report",
          "status-report-fl.pdf",
          "pdf",
          "2026-12-11T07:44:00.000Z",
          "2026-12-11T09:10:00.000Z",
          "information-missing",
          "The status report does not include the registered business address.",
        ),
        acceptedDocument(
          "Proof of Address",
          "address-fl.jpg",
          "image",
          "2026-12-11T07:46:00.000Z",
          "2026-12-11T09:12:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_011",
      reference: "TIR-2394",
      customerId: "cus_1011",
      customerName: "John Okonkwo",
      mobileNumber: "+234 802 889 1134",
      customerKind: "customer",
      currentTier: 2,
      requestedTier: 4,
      status: "approved",
      submittedAt: "2026-11-30T12:20:00.000Z",
      channel: "physical-bank",
      accountType: "personal",
      accountNumber: "2012247819",
      reviewedAt: "2026-12-02T11:45:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-jo.pdf",
          "pdf",
          "2026-11-30T12:22:00.000Z",
          "2026-12-02T11:40:00.000Z",
        ),
        acceptedDocument(
          "Proof of Address",
          "address-jo.jpg",
          "image",
          "2026-11-30T12:24:00.000Z",
          "2026-12-02T11:42:00.000Z",
        ),
      ],
    },
    {
      id: "tier_req_012",
      reference: "TIR-2390",
      customerId: "cus_1012",
      customerName: "Halima Sani",
      mobileNumber: "+234 809 443 8826",
      customerKind: "customer",
      currentTier: 3,
      requestedTier: 4,
      status: "declined",
      submittedAt: "2026-11-28T10:05:00.000Z",
      channel: "pos",
      accountType: "business",
      accountNumber: "2017750930",
      reviewedAt: "2026-11-30T09:25:00.000Z",
      reviewedBy: "Demo Operator",
      documents: [
        rejectedDocument(
          "CAC Certificate",
          "cac-certificate-hs.pdf",
          "pdf",
          "2026-11-28T10:08:00.000Z",
          "2026-11-30T09:25:00.000Z",
          "name-does-not-match",
          "The registered business name does not match CBA records.",
        ),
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
      currentTier: 1,
      requestedTier: 2,
      status: "pending",
      submittedAt: "2026-12-11T09:00:00.000Z",
      channel: "api-baas",
      documents: [
        pendingDocument(
          "CAC Certificate",
          "cac-certificate-du.pdf",
          "pdf",
          "2026-12-11T09:03:00.000Z",
        ),
        acceptedDocument(
          "Board Resolution",
          "board-resolution-du.pdf",
          "pdf",
          "2026-12-11T09:05:00.000Z",
          "2026-12-11T12:10:00.000Z",
        ),
      ],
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
        acceptedDocument(
          "CAC Certificate",
          "cac-certificate-ba.pdf",
          "pdf",
          "2026-11-27T14:12:00.000Z",
          "2026-11-29T10:30:00.000Z",
        ),
        acceptedDocument(
          "Proof of Address",
          "address-ba.jpg",
          "image",
          "2026-11-27T14:14:00.000Z",
          "2026-11-29T10:32:00.000Z",
        ),
      ],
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
