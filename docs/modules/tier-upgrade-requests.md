# Tier Upgrade Requests — module notes

**Status:** Frontend-only prototype with illustrative fixtures. Document review, request decisions and customer tier changes are held in React state only. No backend persistence, file storage, notification or mobile-app change is implemented.

**Route**

| Route | Purpose |
| --- | --- |
| `/customers/tier-upgrade-requests` | Tier 3 → Tier 4 and Tier 4 → Tier 5 request listing, summary cards, audience tabs, filters, search, pagination and the shared verification sidebar |

## 1. Business rules

Both upgrade paths use the same request table, filters and detail drawer, with their own document requirements:

### Tier 3 → Tier 4

- Pending requests keep the customer at **Tier 3**.
- Four required documents must be reviewed: **Proof of Address**, **Memorandum & Articles of Association**, **Certificate of Incorporation** and **Board Resolution**.
- Each required document supports preview, **Accept Document**, **Reject Document**, review status and review history using the shared document review component.
- Approval is blocked until all four required documents are accepted.
- **Company Directors** is optional and shown in a compact expandable list below the required documents. Each director shows first name, last name, email, phone number, date of birth, means of identification and an uploaded identification document with its own independent review status and history. Missing directors never block approval.
- Once all four required documents and any submitted director identification documents are accepted, **Approve Request** becomes available and approval moves the customer to **Tier 4**. Pending or rejected director identification documents block approval; rejecting a director does not automatically reject other directors or the request.
- Rejecting any required document or declining the request keeps the customer at **Tier 3**, records the reason and preserves the review history.

### Tier 4 → Tier 5 (preserved)

- Pending requests keep the customer at **Tier 4**.
- All Tier 4 documents are retrieved with their original auto-approval records and reopened as **Pending Review** for manual Tier 5 verification.
- Every required document must be manually accepted before approval moves the customer to **Tier 5**.
- Rejecting any required document or declining the request reverts the customer to **Tier 3** and records the reason, feedback and tier-reversion history.
- This workflow's document requirements and review rules are unchanged.

| Event | Customer tier | Request status |
| --- | --- | --- |
| Tier 3 → Tier 4 request submitted | Tier 3 | Pending Review |
| All four Tier 4 required documents accepted | Tier 3 | Pending Review |
| Tier 3 → Tier 4 request approved | Tier 4 | Approved |
| Required Tier 4 document rejected / request declined | Tier 3 | Declined |
| Tier 4 → Tier 5 request submitted | Tier 4 | Pending Review |
| All required Tier 5 documents accepted | Tier 4 | Pending Review |
| Tier 4 → Tier 5 request approved | Tier 5 | Approved |
| Required Tier 5 document rejected / request declined | Tier 3 | Declined |

Key consequences:

- Manual acceptance of every required document does **not** upgrade the customer. Explicit overall approval is still required.
- Rejecting any required document declines the entire request and preserves the rejection reason, feedback and review history.
- Bulk document review does not exist. Documents are accepted or rejected individually.
- Approved and declined requests are read-only.

## 2. Data model

Illustrative fixtures live in [`src/features/customer-management/mock-tier-upgrade-requests.ts`](../../src/features/customer-management/mock-tier-upgrade-requests.ts).

```
TierUpgradeRequest
├── currentTier: 3 | 4
├── requestedTier: 4 | 5
├── status: pending | approved | declined
├── channel: SubmissionChannelId
├── accountType?: personal | business
├── documents: TierRequestDocument[]
│   └── submissions: DocumentSubmission[]   // oldest first, last = current
│       ├── reviewStatus: pending | accepted | rejected | resubmitted
│       ├── autoApprovedDuringTier4, autoApprovedAt, autoApprovedBy  // Tier 4 → Tier 5 history
│       ├── rejectionReason, rejectionFeedback
│       ├── reviewedAt, reviewedBy
│       └── history: uploaded, auto-approved, accepted/rejected events
├── companyDirectors?: CompanyDirector[]   // optional for Tier 3 → Tier 4
│   ├── id, firstName, lastName, email, phoneNumber
│   ├── dateOfBirth, meansOfIdentification
│   └── identificationDocument: DocumentSubmission  // independent review status/history
└── history: TierRequestHistoryEvent[]      // submitted, document-rejected,
                                            // declined, approved, tier-reverted
```

Helpers in [`src/features/customer-management/lib/tier-requests.ts`](../../src/features/customer-management/lib/tier-requests.ts):

- `isTier4UpgradeRequest` / `isTier5UpgradeRequest` / `isSupportedTierUpgradeRequest` — identify the two supported upgrade paths.
- `customerTierForRequest` — pending keeps the current tier; approval moves to the requested tier; decline keeps Tier 3 → Tier 4 applicants at Tier 3 and reverts Tier 4 → Tier 5 applicants to Tier 3.
- `approvalBlockers` / `directorApprovalBlockers` / `canApproveRequest` — every required document must have a current submission with status **Accepted**, and every submitted director identification document must be **Accepted**; missing directors do not block approval.
- `requestHistoryLabel` — request-level history labels.

## 3. Document review

Each document card shows:

- Required/Optional badge, document name, file name and review status badge.
- **View Full** illustrative preview with zoom controls.
- Pending guidance (`Awaiting Tier 4/5 administrative review.`), accepted reviewer/timestamp, or rejected reason/feedback/reviewer.
- **Review history** showing uploaded, historical auto-approval (Tier 4 → Tier 5 only), accepted and rejected events.

Administrative actions:

- **Accept Document** opens the **Approve Document?** confirmation. The checkbox *"I confirm that I have reviewed this document and verified that it is correct."* is required before **Confirm Approval** is enabled. Confirming records the reviewer and timestamp and marks the document **Accepted**.
- **Reject Document** opens the existing rejection dialog requiring one of ten predefined reasons (with `Other` requiring an explanation) and optional feedback. Submitting records the rejection and declines the overall request while preserving history.
- For Tier 3 → Tier 4, rejecting a required document keeps the customer at Tier 3 and records document-rejected and declined history events.
- For Tier 4 → Tier 5, rejecting a required document reverts the customer to Tier 3 and additionally appends the tier-reversion history event.

### Rejection reasons

1. Document is unclear or unreadable
2. Required information is missing
3. Name does not match customer records
4. Address does not match customer records
5. Address is not clearly visible
6. Document is expired
7. Document type is incorrect
8. Document appears incomplete
9. Document is invalid or unverifiable
10. Other (explanation required)

## 4. Company Directors (optional)

For Tier 3 → Tier 4 requests, the sidebar shows **Company Directors (n)** below the required documents with an **Optional** badge.

- Zero directors: shows `No company directors provided.` and does not block approval.
- One or more directors: compact rows labelled `Director 1 — Full Name | Email` with an independent status badge (**Pending Review**, **Accepted** or **Rejected**) and `View details` / `Hide details`.
- Clicking a row expands First Name, Last Name, Email, Phone Number, Date of Birth, Means of Identification and the uploaded identification document; clicking again collapses it. Only one director is expanded at a time to keep the section compact.
- The uploaded identification document shows file name, file type, upload date, review status, preview thumbnail with **View Full** preview dialog (zoom controls), **Accept Document** and **Reject Document** actions while the request is pending.
- Accept uses the existing **Approve Document?** confirmation. Reject uses the existing rejection dialog with mandatory reason selection, `Other` explanation requirement and optional feedback. For a director, rejection copy makes clear it applies to that director only.
- Each director has an independent submission history and review status. Accepting or rejecting one director does not change another director or the overall request status.
- A rejected director is clearly flagged with the rejection reason, feedback, reviewer and timestamp. The rejected document can be re-reviewed and accepted to resolve the discrepancy before overall approval; previous decisions remain in director and request history.
- Every director decision appends both a director review-history event and a request-history event (`Director document accepted` / `Director document rejected`) with administrator and timestamp.
- Missing directors or an empty section never blocks approval. Submitted directors whose documents are pending review or rejected block approval until resolved.

## 5. Overall request decisions

- **Approve Request** is enabled only while the request is pending and every required document has been accepted. While blocked, the sidebar lists each outstanding required document with its status. Approving moves the customer to the requested tier, sets the request to Approved, records reviewer/timestamp and appends an approval history event.
- **Decline Request** is a separate request-level action with an optional internal note. It declines the request and appends decline history; Tier 4 → Tier 5 requests also record tier reversion to Tier 3.
- The sidebar shows the resulting **Customer tier** badge and an append-only **Request history** section.

## 6. Listing

- The **Tier Upgrade** column renders the request's `Current tier → Requested tier` journey, supporting `Tier 3 → Tier 4` and `Tier 4 → Tier 5`.
- Retained columns: S/N, Customer Name, Mobile Number, Account Type, Channel, Tier Upgrade, Status, Date Requested, Actions.
- Retained filters: search (customer name / mobile number), request status and requested tier. There is no reset button.
- Retained summary cards, All / Customers / Partner Customers tabs and pagination.
- Channel and account type indicators are unchanged.

## 7. Prototype limitations and backend requirements

Decisions and tier changes reset on reload. Production integration requires:

1. **Request creation and documents**
   - Create Tier 3 → Tier 4 requests with the four required documents and optional company directors.
   - Preserve existing Tier 4 → Tier 5 request creation, copying historical auto-approved documents into the review set.
2. **Document review endpoints**
   - Accept and reject endpoints with reviewer, timestamp, reason code and feedback; `other` requires feedback.
   - On rejection of any required document, decline the request atomically and apply the path-specific tier rule (Tier 3 remains Tier 3 for Tier 3 → Tier 4; Tier 4 reverts to Tier 3 for Tier 4 → Tier 5).
3. **Request decisions**
   - `approve` re-validates that every required document is Accepted, then sets Approved and updates the customer to the requested tier in one transaction.
   - `decline` records the internal note and applies the path-specific tier rule.
4. **Customer tier state and audit**
   - Server-side tier state is authoritative.
   - Append-only audit for submissions, document reviews, approvals, declines and tier changes, with actor and timestamp.
   - Concurrency control so two reviewers cannot decide the same request/document simultaneously.
5. **Directors and notifications**
   - Store optional company director records with customer data and identification-document submissions; absence is valid.
   - Director document review endpoints enforce the same mandatory rejection reason rules and record independent reviewer, timestamp, status and append-only history without auto-declining other directors or the request.
   - Overall approval must re-validate every required document and every submitted director identification document before approving.
   - Customer-facing status and reporting must reconcile both upgrade paths.

## 8. Tests

`e2e/tier-upgrade-requests.spec.ts` covers:

- Both upgrade paths in the shared listing with summary counts, tabs, filters, search and no reset action.
- Tier 4 → Tier 5 auto-approved documents awaiting review, explicit document acceptance, blocked approval, approval to Tier 5, document rejection reversion to Tier 3, overall decline and read-only history.
- Tier 3 → Tier 4 four required documents, preview, accept/reject controls, mandatory rejection reason, approval blocked until all four are accepted, approval to Tier 4, rejection keeping Tier 3, overall decline note and preserved history.
- Optional Company Directors section with zero and multiple directors, compact collapsible rows and all director fields.
- Independent director identification document preview, acceptance, mandatory rejection reason, per-director status and review history, request-history audit entries, approval blocking while pending/rejected, and resolution by re-acceptance before final approval.
