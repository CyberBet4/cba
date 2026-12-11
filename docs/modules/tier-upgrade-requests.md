# Tier Upgrade Requests — module notes

**Status:** Frontend-only prototype with illustrative fixtures. Document-level review, rejection reasons, resubmission history and request decisions are held in React state only. No backend persistence, file storage, notification or mobile-app change is implemented.

**Routes**

| Route | Purpose |
| --- | --- |
| `/customers/tier-upgrade-requests` | Tier upgrade request listing, summary cards, audience tabs, filters, search, pagination and right-hand review sidebar |

## 1. Scope

The module extends Customer Management with an operational review queue. It is deliberately separate from the read-only `/reports/tier-upgrades` reporting view, which remains unchanged.

The prototype covers:

- Customer and Partner Customer audiences, kept separate from account type.
- Pending, approved and declined requests.
- Submission channel and account type shown in both the listing and the sidebar.
- Current tier → requested tier displayed as a single **Tier Upgrade** column and matching sidebar field.
- Per-document preview, upload date, review status and independent accept/reject actions.
- Document rejection with a predefined reason plus optional feedback.
- A gated overall approval that requires every required document to be accepted.
- A request-level decline workflow that is separate from document review.
- Read-only inspection of approved and declined requests.
- Resubmission lifecycle with preserved previous submissions and review history.

## 2. Data model

Illustrative fixtures live in
[`src/features/customer-management/mock-tier-upgrade-requests.ts`](../../src/features/customer-management/mock-tier-upgrade-requests.ts).

```
TierUpgradeRequest
├── status: pending | approved | declined
├── currentTier?: Tier 1–5 (optional)
├── requestedTier: Tier 1–5
├── channel: SubmissionChannelId
├── accountType?: personal | business
└── documents: TierRequestDocument[]
    ├── name, required
    └── submissions: DocumentSubmission[]   // oldest first, last = current
        ├── fileName, fileType, uploadedAt, uploadedBy
        ├── reviewStatus: pending | accepted | rejected | resubmitted
        ├── rejectionReason, rejectionFeedback
        ├── reviewedAt, reviewedBy
        └── history: DocumentReviewEvent[]  // upload / accept / reject events
```

Key rules:

- The last entry in `submissions` is the current document. Earlier entries are prior submissions and are never overwritten.
- A rejected document stays attached to the request and waits for a customer replacement (`resubmitted` status marks the replacement awaiting review).
- Document decisions never mutate `TierUpgradeRequest.status`.
- Only request-level actions change the overall request status.

## 3. Document review

Each document card shows the document name, required/optional marker, current file name, preview thumbnail, upload date, file type, current review status, and the reviewer/decision timestamp where applicable.

- **View Full** opens an illustrative document preview with zoom controls. The original file is not stored in the prototype.
- **Accept Document** opens an **Approve Document?** confirmation dialog. The administrator must tick *"I confirm that I have reviewed this document and verified that it is correct."* before **Confirm Approval** becomes enabled. Cancelling leaves the document unchanged; confirming marks the current submission accepted, records the reviewer and timestamp, and shows a success toast.
- **Reject Document** opens a rejection dialog that requires one of ten predefined reasons; `Other` additionally requires an explanation.
- Rejecting one or more documents never declines the request. The request remains pending and approval stays blocked.
- Approved and declined requests are read-only: no accept, reject or re-approval actions are rendered.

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

## 4. Tier range and upgrade display

The platform supports exactly five tiers: Tier 1, Tier 2, Tier 3, Tier 4 and
Tier 5. That range is defined once in
[`src/features/customer-management/lib/tier-requests.ts`](../../src/features/customer-management/lib/tier-requests.ts)
(`TIER_MIN`, `TIER_MAX`, `CUSTOMER_TIERS`, `isValidTier`).

- The request table column is labelled **Tier Upgrade** and renders the
  customer's actual current tier and requested tier as `Tier 2 → Tier 4`, with
  the requested tier emphasised in a compact badge.
- The sidebar shows the same display under **Tier upgrade**.
- Current and requested tiers are read independently. Multi-level upgrades are
  displayed exactly as recorded; the current tier is never inferred from the
  requested tier.
- Values outside Tier 1–Tier 5 are never rendered as a tier. A missing current
  tier displays **Unavailable**, as does an unsupported requested tier.
- The requested-tier filter lists all five tiers regardless of which tiers
  appear in the current data.
- Filtering, sorting, statuses and approval rules are unchanged.

## 5. Channel and account type

Every request records the single channel it was submitted through. The
canonical labels are defined once in
[`src/features/customer-management/config/request-classification.ts`](../../src/features/customer-management/config/request-classification.ts)
and reused by the table and the sidebar:

- Mobile Banking
- API / BAAS
- Teller
- USSD
- POS
- Physical Bank

The request table includes **Account type** and **Channel** columns, and the
sidebar shows the same labels with the same badge treatment in the customer and
request information section.

Account type is an explicit field on the request (`personal` or `business`) and
is never inferred from the customer name, mobile number or partner status.
Partner Customer remains a separate classification. Requests without a recorded
account type display a **Not recorded** badge instead of a guess.

## 6. Overall request decisions

- **Approve Request** is enabled only when the request is pending and every required document's current submission is accepted. While blocked, the sidebar lists each blocking document with its current status.
- **Decline Request** is a separate request-level action with an optional internal note. It is available for any pending request regardless of document state.
- Decided requests show the decision date, reviewer and, for declines, the internal note, and become read-only.

## 7. Accessibility and responsive behaviour

- The sidebar uses a dialog surface with a fixed header and footer and a scrollable content region.
- Document accept/reject actions are rendered per document with descriptive labels; the request table rows are keyboard-activatable links.
- Statuses pair colour with text labels.
- Below `sm` the sidebar occupies the full viewport; the request table scrolls horizontally.

## 8. Backend integration requirements

The prototype intentionally does not pretend to persist anything. To make this operational, the following are required:

1. **Document storage and upload**
   - Object storage for uploaded files with virus scanning, content-type validation and size limits.
   - Signed, time-limited URLs for preview and download; a real viewer for PDF and image types.
   - An upload endpoint used by the mobile app to replace rejected documents against a specific request and document slot.

2. **Review API**
   - `GET /tier-upgrade-requests` with audience, status, requested-tier, search and pagination.
   - `GET /tier-upgrade-requests/{id}` returning the request, current documents and full submission history.
   - `POST /tier-upgrade-requests/{id}/documents/{documentId}/accept`
   - `POST /tier-upgrade-requests/{id}/documents/{documentId}/reject` with `reasonCode`, `feedback` and validation that `other` includes feedback.
   - `POST /tier-upgrade-requests/{id}/approve`, rejected by the server unless every required document is accepted.
   - `POST /tier-upgrade-requests/{id}/decline` with an optional internal note.

3. **Rules enforced server-side**
   - Document decisions cannot change request status.
   - Approval cannot succeed while any required document is pending, rejected or awaiting replacement.
   - Decisions are append-only; approvals are final and cannot be reversed from the review screen.
   - Concurrency control so two reviewers cannot decide the same document silently.

4. **Audit and notifications**
   - Immutable audit entries for every upload, acceptance, rejection, replacement, approval and decline, with actor and timestamp.
   - Customer notification on document rejection including reason and feedback, prompting replacement upload.
   - Reviewer identity from the authenticated session rather than a display fallback.

5. **Reporting alignment**
   - The existing reporting tier-upgrade dataset must be reconciled with operational request records so counts and statuses agree.

## 9. Prototype limitations

- All state resets on page reload; decisions are not shared between sessions or users.
- Previews are generated facsimiles, not the uploaded files.
- The reviewer name falls back to `Demo Operator` when no prototype session is present.
- No email, SMS, push notification or mobile-app resubmission flow exists.

## 10. Tests

`e2e/tier-upgrade-requests.spec.ts` covers:

- Summary counts, tabs, filters and the removed reset action.
- Current → requested tier display, including multi-level upgrades and the full Tier 1–Tier 5 filter range.
- Channel and account type in the table and sidebar.
- Absence of bulk selection and bulk rejection controls.
- Listing pagination and row actions.
- Independent document rejection leaving the request pending.
- Document approval confirmation: disabled confirm until checked, cancel preserves status, confirm records the decision.
- Required explanation for `Other`.
- Approval gating and successful approval.
- Read-only approved requests with preserved review history.
- Illustrative document preview.
- Request-level decline remaining separate from document review.
