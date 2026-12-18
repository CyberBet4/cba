# Customer Details — KYC & additional customer management sections (prototype)

**Status:** Frontend-only illustrative prototype. Extends the existing Customer Details page without replacing Savings, Accounts, Transactions, Overview or Activity Log. No backend, identity provider, notification service or real KYC verification is connected.

## 1. Navigation

Existing tabs are preserved and remain in the same order relative to each other. New tabs are inserted to match the required final order:

**Overview | Accounts | Transactions | Savings | KYC | Documents | Security | Notifications | Bonus Structures | Activity Log | Address Updates**

- Existing tab styling, test IDs and horizontal scroll behaviour are reused.
- **Activity Log is preserved** as a single tab (not renamed to Events & Logs and not duplicated).

## 2. KYC tab

Implemented in `src/features/customer-details/components/kyc-tab.tsx`.

### KYC Details panel

Two independent records per customer:

- **BVN Verification**
- **NIN Verification**

Each record displays masked identifier, verification status, attempts used / maximum attempts, remaining attempts, total successful resets, last reset date and an **Actions** dropdown:

- View Verification Details
- View Lookup History
- View Reset History
- Reset Verification Limit

Each open in a right-side drawer (details, lookup history, reset history) or confirmation modal (reset) consistent with the existing design.

### Verification details drawer

Separates **Lookup attempts** from **Reset counters**:

- Verification type, masked identifier, status, attempts used, maximum attempts, remaining attempts.
- Last lookup date, outcome and lookup administrator.
- Total successful resets, resets within the last 24 hours, normal resets remaining, next normal allowance, last reset date and last reset administrator.

### Lookup history drawer

Table columns: Administrator, Account ID, Verification Type, Lookup Date, Attempt Number, Outcome. Every lookup retains its initiating administrator and account reference (Demo Operator `ADM-1001`, Triumph Anazia `ADM-1002`, Amina Bello `SYS-0001`). New events never overwrite earlier entries.

### Reset history drawer

Shows Total successful reset count and a table with Reset Reference, Verification Type, Previous Attempts, New Attempts, Reset Reason, Reset By, Reset Date, Reset Type (Normal / Exception-authorised) and Exception Reference.

## 3. BVN/NIN reset policy

Documented in `src/features/customer-details/lib/kyc.ts`.

- Rolling window: **24 hours**.
- Maximum **2 successful normal resets** per underlying BVN/NIN identifier within the rolling window.
- Policy is applied to the **underlying identifier key**, not just the customer record. Shared reset history and counts are kept in a prototype registry (`src/features/customer-details/mock-customer-sections.ts`) persisted in `sessionStorage` so multiple customer records referencing the same BVN show consistent reset counts/history. (Fixture: `cus_1001` and `cus_1002` share BVN `222••••••901`.)
- When 2 normal resets have occurred in the last 24 hours:
  - The record shows **Reset limit reached** with: *"This BVN/NIN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator to request approval for an additional reset."*
  - The most recent reset details and the time when normal allowance becomes available again (earliest in-window normal reset + 24h) are shown.
  - The normal **Reset Verification Limit** action is disabled.
- **Exception approvals** are mock records representing a separate System Administration feature:
  - An approval grants exactly **one** additional reset and is linked to the underlying identifier.
  - Approval does **not** reset attempts automatically.
  - When a normal reset is no longer allowed and an approved exception exists, **Reset Verification Limit** opens the reset confirmation dialog in exception mode; confirming requires a separate reset reason, records `resetType: exception-authorised`, links the approval reference, and marks the approval **consumed** (single use).
  - Consumed approvals are no longer offered; further resets are blocked.
  - Seed approval: `EXC-BVN-2026-041` (approved by System Administrator Amina Bello) for the shared BVN. No exception exists for the seeded NIN, which starts at its limit.
- Reset confirmation modal layout:
  - Compact customer metadata line: customer name, verification type, masked identifier and verification status.
  - A prominent **Verification Attempts** section showing the large used-attempt count, `"X of Y attempts used"`, a horizontal progress bar (`attemptsUsed / maximumAttempts × 100`, neutral for normal usage, warning at high usage ≥ 2/3, destructive at limit), and left/right labels `"X used"` / `"Y remaining"`. Attempts used, maximum attempts and remaining attempts are not repeated as separate rows.
  - Two side-by-side compact reset statistics only: **Total successful resets** and **Resets within last 24 hours** (`X of 2`).
  - Short secondary explanation: *"After confirmation, the verification attempt counter will reset to 0. Previous lookup and reset records will be preserved."*
  - Last reset date and last reset administrator are not shown in the modal; they remain available in Verification Details and Reset History.
  - Mandatory **Reason for reset** textarea with placeholder *"Enter the reason for resetting this verification limit."*. **Confirm Reset** remains disabled until a reason is entered.
- On success: attempt counter resets to 0, previous/new attempts, administrator, reason, timestamp and reset type are recorded, successful reset count increments, reset history updates immediately, and prior lookup/reset records remain accessible.

### Add/update BVN/NIN and manual verification lookup

Each BVN/NIN card has a visible primary-secondary action outside the Actions dropdown: **Update BVN / Update NIN** when an identifier exists, or **Add BVN / Add NIN** when missing. The existing Actions dropdown items (Verification Details, Lookup History, Reset History, Reset Verification Limit) are unchanged.

Clicking the button opens one reusable `VerificationIdentifierDialog`:

- Title adapts: Add/Update BVN or Add/Update NIN.
- Customer information shows customer name, customer ID and verification type.
- Identifier input is prefilled with the existing mock identifier for updates and left empty for adds; input accepts digits only, 11-digit validation before lookup. Cards, lookup history and activity logs use masked identifiers/internal references — never full identifiers.
- Buttons are **Cancel** and **Verify**. Entering or changing the value does not trigger verification; only an explicit **Verify** click initiates the lookup.
- If the lookup attempt allowance is exhausted, a blocked message explains that an authorised Reset Verification Limit or approved exception is required and Verify is disabled.
- **Verify** shows a loading state while the simulated lookup runs, then either:
  - **Success:** `${type} verified successfully`, masked verified identifier, verification type, Verified status, lookup date/time and Done. This saves the identifier, sets status Verified, increments attemptsUsed and appends an attributed lookup history entry. When replacing an identifier, the old lightweight `identifierKey` and masked identifier move to `previousIdentifiers`; the old lookup history is preserved and previous reset history remains visible in Reset History for audit, while reset allowance/counters for the new identifier start independently (no transfer of old reset counts). Verifying the unchanged existing identifier keeps its original reset history attached.
  - **Failure:** `Verification unsuccessful`, guidance to check the identifier and try again, failure reason, attempts used/remaining, and Try Again (disabled when attempts exhausted) or Close. The failed attempt increments attemptsUsed and is recorded in lookup history and activity with masked identifier/failure reason. The existing valid identifier/status/reset records remain unchanged; no identifier is saved for a failed Add.
- Reset counts are never incremented by lookups. Editing/adding an identifier never resets the lookup attempt counter; only Verify attempts increment it, and resetting attempts requires the separate Reset Verification Limit action.
- A successful identifier update preserves the record's previous lookup history; previous reset records remain preserved/auditable against the old identifier and are not counted against the new identifier's rolling allowance.

### Mock verification service

`src/features/customer-details/lib/kyc-verification.ts` is a clearly labelled deterministic prototype simulation (650 ms delay). No real BVN/NIN provider or production API is contacted. Failure scenarios use the last three digits of a valid 11-digit identifier:

| Input suffix | Result |
| --- | --- |
| `999` | Failure — `Identifier not found.` |
| `888` | Failure — `Details do not match.` |
| `000` | Failure — `Verification provider unavailable.` |
| anything else | Success |

Invalid length/format is rejected client-side before any attempt is counted; exhausted allowance blocks Verify. The dialog clearly states results are simulated.

### Permission model

Prototype role → permission map (`MOCK_ROLE_PERMISSIONS`):

- `Banking Operations` (Demo Operator) includes **View Reset Exceptions**, **Reset Verification Limit**, **Update Verification Information** and **Perform Verification Lookup**. It can submit additional reset requests but does not include **Approve Reset Exception**.
- `System Administrator` includes **View Reset Exceptions**, **Approve Reset Exception**, **Update Verification Information** and **Perform Verification Lookup**, but **not Reset Verification Limit** — approval permission is separate from executing a reset. A System Administrator must switch back to Demo Operator (or another role holding Reset Verification Limit) to execute an approved reset.
- `Compliance Officer` and `Support Officer` have view-only KYC access; reset/update/exception-management actions are disabled or restricted. Viewing details does not grant update, lookup, approval or reset permission.
- Prototype role switching is available from the account menu ("Prototype role": Demo Operator / System Administrator). It updates the presentation session fixture only, not a real authentication or authorization system.

No production authorization service exists; this is mock role gating only.

### Mock identities and seeded KYC data

- Shared BVN `222••••••901`: `cus_1001` (Adaeze Okafor) has 2/3 attempts, two lookup entries by two administrators; `cus_1002` has 1/3 attempts. Shared reset history includes one older normal reset outside the 24h window and one approved exception `EXC-BVN-2026-041`.
- `cus_1001` NIN `556••••••217`: 3/3 attempts, three lookups across administrators, two recent normal resets within the last few hours and no exception → starts in the blocked "Reset limit reached" state.
- Other customers receive deterministic BVN/NIN records with independent counters/histories; reset history defaults to none unless seeded.
- `cus_1004` (Tunde Ibrahim) has no BVN or NIN recorded (both cards show **Not provided** and **Add BVN / Add NIN** buttons) to demonstrate adding identifiers with manual verification lookups.
- Existing mock identifiers are stored only as mock values to prefill the edit modal; display/history/audit surfaces use masked forms (`222••••••901`, `556••••••217`, etc.).
- Reset registry is seeded relative to the current time so rolling 24-hour demonstrations remain valid; it is stored in `sessionStorage` under `cba.prototype.kyc.registry.v1` for prototype persistence across in-app navigation.

## 4. Activity Log extensions

Existing Activity Log component/behaviour is unchanged. `ActivityLogEntry` gains optional `verificationType` and `verificationReference` fields and the existing "Savings product" column now displays "Related record" (savings product/subscription or verification type + masked identifier).

Seeded KYC events and runtime actions include:

- Verification lookup performed
- Verification lookup failed
- Verification limit reset
- Reset limit reached
- Exception approval consumed

Each entry records administrator, timestamp, outcome, previous/new value, reason/note and the related verification/reset references. Existing savings activity entries continue to display exactly as before.

## 5. Additional tabs

All implemented in `src/features/customer-details/components/customer-management-tabs.tsx` using shared cards, tables, badges, drawers and the existing customer data.

- **Documents** — illustrative customer documents with name, type, reference, upload date, expiry date, verification status, filter by status and a details drawer. No file storage or downloads.
- **Security** — security status, 2FA, transaction PIN, biometric login, last password change, last login, failed attempts, active sessions, and security activity list. Read-only; no PINs/biometric credentials exposed; no authentication actions simulated.
- **Notifications** — interactive preference matrix (Email, SMS, Push, In-app) across Transaction, Savings, Security and Marketing categories, with state retained while navigating tabs, plus notification history with channel, destination, sent date and delivery status. Prototype-only preferences.
- **Bonus Structures** — illustrative bonus structures with name, type, status, applicable dates, value, qualification and summary.
- **Address Updates** — current address with verification status, previous addresses table, last updated/effective dates and address activity history.

## 6. Files

New:

- `src/features/customer-details/lib/kyc.ts`
- `src/features/customer-details/lib/kyc-verification.ts`
- `src/features/customer-details/mock-customer-sections.ts`
- `src/features/customer-details/components/kyc-tab.tsx`
- `src/features/customer-details/components/customer-management-tabs.tsx`
- `e2e/customer-kyc.spec.ts`
- `e2e/customer-kyc-verification.spec.ts`
- `docs/modules/customer-kyc.md`

Modified:

- `src/features/customer-details/types.ts`
- `src/features/customer-details/components/customer-details-view.tsx`
- `src/features/customer-details/components/activity-log-tab.tsx`

No existing savings, transactions, customer identity, tab test IDs or mock customer records were replaced.

## 7. Backend integrations required for production

- Customer KYC service: retrieve masked BVN/NIN verification records, status, attempt counters, lookup history with administrator identity and account ID, reset history.
- Server-authoritative reset policy: atomic rolling 24-hour count on hashed underlying identifier across all customer records, permission check, attempt counter reset, append-only reset record with previous/new attempts and reason, link to exception approval and single-use consumption inside one transaction.
- System Administration exception management: create/approve exception approvals (outside this prototype), one approval = one reset, immutable audit linkage.
- Real role-based permission enforcement for `Reset Verification Limit`, `Update Verification Information` and `Perform Verification Lookup`; audit logging middleware.
- Real identity verification provider lookup integration and identifier storage/encryption; not implemented here — the prototype uses deterministic frontend simulation only and no full identifier is persisted or logged beyond mock form state.
- Server-side lookup attempt tracking/attribution, identifier update history/previous-identifier reset audit, and atomic replacement rules preserving existing verified identifiers on failed lookup.
- Documents storage/viewer, customer authentication/security service (without exposing PIN/biometric secrets), notification preference/delivery service, bonus engine and address verification history service. All current tab data is illustrative.

## 8. Rules needing product/security confirmation

- Exact production permission roles allowed to reset limits and whether exception approvals require dual approval/expiry.
- Event retention for lookup/reset history and Activity Log.
- Whether resetting a shared BVN should affect attempt counters on other customer records or only the reset count (prototype shares reset count/history by identifier; attempt counters remain per customer record).
- Whether resets are allowed when attempts used is already 0 (prototype allows while policy allowance remains, recording 0 → 0).
- Documents classification/expiry rules, security data sources, notification default preferences, bonus qualification rules and address verification workflow.

## 9. Verification

`e2e/customer-kyc-verification.spec.ts` (10 tests) covers visible Update/Add buttons, preserved Actions menu, prefilled update/empty add modal, invalid format, loading state, successful BVN/NIN verification and card updates, failed BVN replacement preserving existing record, provider unavailable/details mismatch/retry, attempt exhaustion and pre-lookup block, added BVN/NIN, unchanged identifier reset-history attachment, prior identifier reset history preservation without count transfer, lookup attribution/masking, activity logging and permission gating. `e2e/customer-kyc.spec.ts` covers:

- Final 11-tab order and preservation of existing tabs.
- KYC BVN/NIN display, masking, attempts, details drawer, independent lookup histories with administrator attribution, independent reset histories.
- NIN blocked state text, most recent reset and next allowance.
- Permission-denied role gating.
- Mandatory reset reason and disabled confirm state.
- Two normal BVN resets in 24 hours → third normal reset blocked.
- Approved exception shown, separate reset action consuming exception exactly once, exception recorded in reset history, approval unavailable afterwards.
- Shared BVN reset count visible on another customer record.
- Activity Log KYC events including lookup performed/failed, limit reset, reset limit reached and exception approval consumed.
- Documents, Security, Notifications interactive preferences, Bonus Structures, Address Updates and responsive behaviour at 390px.


## 10. System → Verification Management — BVN reset exceptions

Implemented at `/system/verification-management` in `src/features/customer-details/components/verification-management-view.tsx`, with navigation under **System** alongside the existing Branding page.

- Shared session-scoped mock registry (`cba.prototype.kyc.registry.v2` in `mock-customer-sections.ts`) holds both reset records and exception requests/approvals. Customer Details KYC and Verification Management read/write the same record store, so approvals/rejections/consumption are reflected immediately across screens and persist across in-app navigation for the browser tab.
- Seeded exception requests cover all states: 3 Pending (`RXR-BVN-2026-0101` Ngozi Eze, `0102` Samuel Balogun, `0103` John Okonkwo — the last submitted by the System Administrator so self-decision is demonstrable), 1 Approved awaiting execution (`RXR-BVN-2026-0041` / `EXC-BVN-2026-041` shared BVN), 1 Rejected (`RXR-BVN-2026-0104` Olamide Adebayo), 1 Consumed (`RXR-BVN-2026-0105` / `EXC-BVN-2026-0105` with executed reset `RST-BVN-2026-0106`). Seed timestamps are relative to current time so rolling 24-hour reset counts remain meaningful.
- Overview metrics: Pending Requests, Approved Requests (awaiting separate execution), Rejected Requests, Additional Resets Executed (consumed). All derive dynamically from registry records.
- Requests table: Request Reference, Customer, Masked BVN, Reset Count (current rolling 24-hour successful resets), Requested By, Request Date, Reason (truncated with View more), Status badge (Pending/Approved/Rejected/Consumed) and View Details. Pending requests are sorted first by default. Filters: status, date range, requesting administrator, customer and search by customer name/request reference/masked BVN; Clear filters.
- Details drawer sections: Customer information (name/ID/account/BVN/current verification status), Reset information (max 2 normal resets per rolling 24h, current rolling successful resets, total successful resets, most recent reset date/admin, resets at request, previous reset reasons, toggle for complete reset history table), Request information (reference, requesting admin/account ID/date/full reason/status/approval ref), and an audit trail showing Request submitted, Exception approved, Exception rejected and Additional reset executed separately as distinct events (decision actor/reason/timestamp, approval reference, reset reference, consumed state).
- Approval (pending only): requires `Approve Reset Exception` permission, non-self requester, and mandatory **Approval reason** (`Enter the reason for approving this additional reset.`). Generates unique `EXC-BVN-YYYY-NNNN` reference, sets status Approved, records approver/reason/timestamp, and does **not** reset the BVN attempt counter. Approval grants exactly one additional reset for that BVN and is consumed only by the separate reset execution in Customer Details.
- Rejection (pending only): requires permission and mandatory rejection reason (`Explain why this exception request is being rejected.`), records rejector/reason/timestamp, status Rejected, preserves history and keeps the normal reset restriction.
- Customer Details integration: when two normal resets are used within the rolling 24h window the blocked KYC panel offers **Request Additional Reset** for permitted roles. The request modal shows customer/masked BVN/current reset count/most recent reset and requires a mandatory request reason; Submit Request creates a Pending request (`RXR-...`). Pending requests display reference/requester/date and prevent duplicates (button hidden and registry rejects duplicate pending per BVN). Rejected/consumed request states display in the blocked panel. Approved requests surface as the existing "Approved exception available" state; Reset Verification Limit then runs in exception mode requiring a separate reset reason and consumes the approval, recording the exception reference in reset history and Activity Log. Reuse is blocked once consumed.
- Activity Log seed reads exception request events from the shared registry on Customer Details load: Additional reset requested, Reset exception approved, Reset exception rejected, Reset exception consumed, plus runtime Verification limit reset / Exception approval consumed events. Full admins are attributed; no full BVN is logged.
- Backend dependencies: exception request queue, approval/rejection workflow with role-based authorization and self-approval prohibition, server-enforced single-use approval consumption inside atomic reset transaction, audit log, notifications. None of this is a production integration; all data is frontend mock state.

### Files added/modified (exception management)

- New: `src/features/customer-details/components/verification-management-view.tsx`, `src/app/(platform)/system/verification-management/page.tsx`, `e2e/verification-management.spec.ts`
- Modified: `src/config/navigation.ts`, `src/features/auth/lib/prototype-session.ts`, `src/components/shell/account-menu.tsx`, `src/features/customer-details/types.ts`, `lib/kyc.ts`, `mock-customer-sections.ts`, `components/customer-details-view.tsx`, `components/kyc-tab.tsx`, `docs/modules/customer-kyc.md`

### Tests (exception management)

`e2e/verification-management.spec.ts` (6 end-to-end tests) covers System nav/page/role switch, metrics, seeded statuses, filters/search/truncated reason, details & complete reset history & audit separation, approval reason validation and non-reset of attempt counter, rejection reason validation and preserved restriction, permission denial, self-approval block, duplicate pending prevention and the full request → approve → separate reset → consumed → reuse-blocked workflow with KYC and Activity Log verification.
