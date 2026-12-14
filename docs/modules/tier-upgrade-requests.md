# Tier Upgrade Requests — module notes

**Status:** Frontend-only prototype with illustrative fixtures. Document review, request decisions and customer tier changes are held in React state only. No backend persistence, file storage, notification or mobile-app change is implemented.

**Route**

| Route | Purpose |
| --- | --- |
| `/customers/tier-upgrade-requests` | Tier 4 → Tier 5 request listing, summary cards, audience tabs, filters, search, pagination and right-hand verification sidebar |

## 1. Business rules

The platform supports five customer tiers, but only one transition is an administrative request:

- **Tier 3 → Tier 4 is automatic.** Customers upgrade directly through the mobile application. Documents submitted during that upgrade are automatically approved and no Tier Upgrade Request is created.
- **Tier 4 → Tier 5 is the only customer-submitted administrative request.** The request starts at `Tier 4 → Tier 5` with status **Pending Review**. All Tier 4 documents are retrieved with their original records and automatic approval history, and each is re-opened as **Pending Review** for mandatory Tier 5 verification.

| Event | Customer tier | Request status |
| --- | --- | --- |
| Tier 4 customer submits Tier 5 request | Tier 4 | Pending Review |
| Documents awaiting manual review | Tier 4 | Pending Review |
| All required documents accepted | Tier 4 | Pending Review |
| Tier 5 request approved | Tier 5 | Approved |
| Required document rejected | Tier 3 | Declined |
| Overall request declined | Tier 3 | Declined |

Key consequences:

- Manual acceptance of every required document does **not** upgrade the customer. Explicit overall approval is still required.
- Rejecting **any required document** individually declines the entire request, reverts the customer to Tier 3 and preserves the rejection reason, feedback and automatic approval history.
- Declining the request reverts the customer to Tier 3.
- The customer's tier reversion and previous Tier 4 upgrade are recorded as append-only history events; no history is overwritten.
- Bulk document rejection does not exist. Documents are accepted or rejected individually.

## 2. Data model

Illustrative fixtures live in
[`src/features/customer-management/mock-tier-upgrade-requests.ts`](../../src/features/customer-management/mock-tier-upgrade-requests.ts).

```
TierUpgradeRequest
├── currentTier: 4
├── requestedTier: 5
├── status: pending | approved | declined
├── channel: SubmissionChannelId
├── accountType?: personal | business
├── documents: TierRequestDocument[]
│   └── submissions: DocumentSubmission[]   // oldest first, last = current
│       ├── reviewStatus: pending | accepted | rejected | resubmitted
│       ├── autoApprovedDuringTier4, autoApprovedAt, autoApprovedBy
│       ├── rejectionReason, rejectionFeedback
│       ├── reviewedAt, reviewedBy
│       └── history: uploaded, auto-approved, accepted/rejected events
└── history: TierRequestHistoryEvent[]      // submitted, document-rejected,
                                            // declined, approved, tier-reverted
```

`autoApprovedDuringTier4` and the `auto-approved` history event preserve the original automatic approval from the Tier 4 upgrade. The Tier 5 `reviewStatus` is tracked separately so a previously auto-approved document can still be rejected during Tier 5 verification.

Helpers in [`src/features/customer-management/lib/tier-requests.ts`](../../src/features/customer-management/lib/tier-requests.ts):

- `isTier5UpgradeRequest` — only `Tier 4 → Tier 5` enters the queue.
- `customerTierForRequest` — Tier 4 while pending, Tier 5 when approved, Tier 3 when declined.
- `approvalBlockers` / `canApproveRequest` — only required documents block approval, and every required document must have a current submission with status **Accepted**.
- `requestHistoryLabel` — request-level history labels.

## 3. Document review

Each document card shows:

- **Auto-approved · Tier 4** badge plus "Automatically approved during the Tier 4 upgrade on … Not final for Tier 5." for every document sourced from the Tier 4 upgrade.
- Tier 5 status badge: **Pending Review**, **Accepted** or **Rejected**.
- "Awaiting Tier 5 administrative review." for documents still pending.
- **View Full** illustrative preview with zoom controls.
- **Review history** showing the original upload, automatic Tier 4 approval, and any manual Tier 5 acceptance/rejection.

Administrative actions:

- **Accept Document** opens the **Approve Document?** confirmation. The checkbox *"I confirm that I have reviewed this document and verified that it is correct."* is required before **Confirm Approval** is enabled. Confirming records the reviewer and timestamp and marks the document **Accepted** for Tier 5.
- **Reject Document** opens the rejection dialog requiring one of ten predefined reasons (with `Other` requiring an explanation) and optional feedback. The dialog state explicitly says the rejection declines the Tier 5 request and reverts the customer to Tier 3. Submitting records the rejection, declines the overall request, reverts the customer tier to Tier 3 and appends document, decline and tier-reversion history events.

Approved and declined requests are read-only: no accept, reject, approve or decline actions are rendered.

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

## 4. Overall request decisions

- **Approve Request** is enabled only while the request is pending and every required document has been manually accepted for Tier 5. While blocked, the sidebar lists each outstanding required document with its status. Approving updates the customer to Tier 5, sets the request to Approved, records reviewer/timestamp and appends an approval history event.
- **Decline Request** is a separate request-level action with an optional internal note. It declines the request, reverts the customer to Tier 3 and appends decline and tier-reversion history events.
- The sidebar shows the resulting **Customer tier** badge (Tier 4 pending, Tier 5 approved, Tier 3 declined) and an append-only **Request history** section.

## 5. Listing

- The **Tier Upgrade** column always renders `Tier 4 → Tier 5` with the established tier journey styling.
- Retained columns: S/N, Customer Name, Mobile Number, Account Type, Channel, Tier Upgrade, Status, Date Requested, Actions.
- Retained filters: search (customer name / mobile number), request status and requested tier. There is no reset button.
- Retained summary cards, All / Customers / Partner Customers tabs and pagination.
- Channel and account type indicators are unchanged: Mobile Banking, API / BAAS, Teller, USSD, POS, Physical Bank; Personal Account, Business Account or Not recorded.

## 6. Prototype limitations and backend requirements

The prototype clearly does not persist anything. Decisions and tier changes reset on reload. Production integration requires:

1. **Request creation from mobile app**
   - Only allow `Tier 4 → Tier 5`; reject Tier 1–3 upgrade submissions or other transitions.
   - Tier 3 → Tier 4 continues to complete automatically without creating a request.
   - Fetch the customer's Tier 4 documents and copy their original records and automatic approval history into the Tier 5 request as **Pending Review**.

2. **Document review endpoints**
   - `POST /tier-upgrade-requests/{id}/documents/{documentId}/accept` (reviewer, timestamp, only for pending/resubmitted submissions).
   - `POST /tier-upgrade-requests/{id}/documents/{documentId}/reject` with `reasonCode` and feedback; `other` requires feedback.
   - On rejection of any required document, a single transaction must set the document Rejected, decline the request, revert the customer's tier to Tier 3, and append document-rejection, decline and tier-reversion audit events. Rejected documents and prior automatic approvals are preserved.

3. **Request decisions**
   - `POST /tier-upgrade-requests/{id}/approve` must re-validate that every required document is Accepted and there are no pending/rejected required documents, then set request Approved and customer tier Tier 5 in one transaction.
   - `POST /tier-upgrade-requests/{id}/decline` sets request Declined and customer tier Tier 3, preserving the internal note in audit history.

4. **Customer tier state and audit**
   - Server-side tier state is authoritative; client tier displays derive from the request and customer records.
   - Append-only audit for submissions, automatic Tier 4 approvals, Tier 5 acceptances/rejections, approvals, declines and every tier reversion, with actor and timestamp.
   - Concurrency control so two reviewers cannot decide the same request/document simultaneously.

5. **Notifications and reporting**
   - Customer-facing status reflects the declined Tier 5 request and resulting Tier 3 tier.
   - Reconcile the read-only tier-upgrade reporting dataset with these request records.

## 7. Tests

`e2e/tier-upgrade-requests.spec.ts` covers:

- Only Tier 4 → Tier 5 requests in the queue, with summary counts, tabs, filters, search and no reset action.
- Auto-approved Tier 4 documents shown awaiting Tier 5 review, including preserved automatic approval history.
- Required confirmation checkbox for individual document acceptance; acceptance alone does not approve the request or change the tier.
- Overall approval gated on every required document being manually accepted, explicit approval updating the customer to Tier 5.
- Individual document rejection (including `Other` validation) declining the request, reverting the customer to Tier 3 and preserving reason, feedback and history.
- Overall request decline reverting the customer to Tier 3.
- Read-only approved/declined requests and illustrative document preview.
- Channel and account type display and absence of bulk review controls.
