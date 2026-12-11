# Tier Upgrade Requests — module notes

**Status:** Frontend-only prototype with illustrative fixtures. Document-level review, rejection reasons, resubmission history and request decisions are held in React state only. No backend persistence, file storage, notification or mobile-app change is implemented.

**Routes**

| Route | Purpose |
| --- | --- |
| `/customers/tier-upgrade-requests` | Tier upgrade request listing, summary cards, audience tabs, filters, search, pagination and right-hand review sidebar |

## 1. Scope

The module extends Customer Management with an operational review queue. It is deliberately separate from the read-only `/reports/tier-upgrades` reporting view, which remains unchanged.

The prototype covers:

- Customer and Partner Customer audiences.
- Pending, approved and declined requests.
- Per-document preview, upload date, review status and independent accept/reject actions.
- Document rejection with a predefined reason plus optional feedback.
- Bulk rejection with a separate reason per selected document.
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
├── currentTier, requestedTier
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
- **Accept Document** records an accepted decision on the current submission and appends a history event.
- **Reject Document** opens a rejection dialog that requires one of ten predefined reasons; `Other` additionally requires an explanation.
- Rejecting one or more documents never declines the request. The request remains pending and approval stays blocked.
- Approved and declined requests are read-only: no accept, reject, bulk reject or re-approval actions are rendered.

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

## 4. Bulk rejection

The selection toolbar lists only documents that are currently reviewable (pending or resubmitted). **Reject Selected Documents** opens one dialog with an independent reason and optional feedback field per selected document, validated individually before submission.

## 5. Overall request decisions

- **Approve Request** is enabled only when the request is pending and every required document's current submission is accepted. While blocked, the sidebar lists each blocking document with its current status.
- **Decline Request** is a separate request-level action with an optional internal note. It is available for any pending request regardless of document state.
- Decided requests show the decision date, reviewer and, for declines, the internal note, and become read-only.

## 6. Accessibility and responsive behaviour

- The sidebar uses a dialog surface with a fixed header and footer and a scrollable content region.
- Selectable documents use labelled checkboxes; the request table rows are keyboard-activatable links.
- Statuses pair colour with text labels.
- Below `sm` the sidebar occupies the full viewport; the request table scrolls horizontally.

## 7. Backend integration requirements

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
   - A bulk variant accepting a list of per-document decisions, applied atomically or reported per item.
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

## 8. Prototype limitations

- All state resets on page reload; decisions are not shared between sessions or users.
- Previews are generated facsimiles, not the uploaded files.
- The reviewer name falls back to `Demo Operator` when no prototype session is present.
- No email, SMS, push notification or mobile-app resubmission flow exists.

## 9. Tests

`e2e/tier-upgrade-requests.spec.ts` covers:

- Summary counts, tabs and filters.
- Listing pagination and row actions.
- Independent document rejection leaving the request pending.
- Bulk rejection with a distinct reason per document.
- Required explanation for `Other`.
- Approval gating and successful approval.
- Read-only approved requests with preserved review history.
- Illustrative document preview.
- Request-level decline remaining separate from document review.
