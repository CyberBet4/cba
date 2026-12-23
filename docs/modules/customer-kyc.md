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
- Total successful resets, resets within the last 24 hours, normal resets remaining, administrative lookup resets total / last 24 hours, additional verification lookup opportunities, next normal allowance, last reset date and last reset administrator.

### Lookup history drawer

Table columns: Administrator, Account ID, Verification Type, Lookup Date, Attempt Number, Outcome. Every lookup retains its initiating administrator and account reference (Demo Operator `ADM-1001`, Triumph Anazia `ADM-1002`, Amina Bello `SYS-0001`). New events never overwrite earlier entries.

### Reset history drawer

Shows total successful reset count and a table with Reset Reference, Verification Type, Previous Attempts, New Attempts, Reset Reason, Performed By, Reset Date and Reset Type (**Normal attempt reset** / **Administrative lookup reset**). Administrative lookup reset records show the System Administrator who performed the reset, preserve the attempt counter and do not include a beneficiary administrator field. Earlier lookup and reset records are never overwritten.

## 3. BVN/NIN reset policy

Documented in `src/features/customer-details/lib/kyc.ts`.

- Rolling window: **24 hours**.
- Maximum **2 successful normal resets** per underlying BVN/NIN identifier within the rolling window.
- Policy is applied to the **underlying identifier key**, not just the customer record. Shared reset history and counts are kept in a prototype registry (`src/features/customer-details/mock-customer-sections.ts`) persisted in `sessionStorage` so multiple customer records referencing the same BVN show consistent reset counts/history and attempt counters. (Fixture: `cus_1001` and `cus_1002` share BVN `222••••••901`.)
- When 2 normal resets have occurred in the last 24 hours:
  - The record shows **Reset limit reached** with *"This BVN/NIN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator."*
  - The most recent reset details and the time when normal allowance becomes available again (earliest in-window normal reset + 24h) are shown.
  - The normal **Reset Verification Limit** action is disabled.
  - A System Administrator can restore one additional BVN/NIN verification lookup opportunity directly from System → Verification Management (see section 10). This is an **administrative lookup reset**: it does **not** reset the verification attempt counter, is recorded separately as `resetType: "administrative"` with `lookupOpportunityGranted: 1`, and does **not** consume or extend the normal 2-per-rolling-24h allowance. The extra lookup opportunity is consumed by the next verification lookup without incrementing the normal attempt counter.
- Reset confirmation modal (normal reset):
  - Compact customer metadata line: customer name, verification type, masked identifier and verification status.
  - A prominent **Verification Attempts** section showing the large used-attempt count, `"X of Y attempts used"`, a horizontal progress bar (`attemptsUsed / maximumAttempts × 100`, neutral for normal usage, warning at high usage ≥ 2/3, destructive at limit), and left/right labels `"X used"` / `"Y remaining"`. Attempts used, maximum attempts and remaining attempts are not repeated as separate rows.
  - Two side-by-side compact reset statistics only: **Total successful resets** and **Normal resets within last 24 hours** (`X of 2`).
  - Short secondary explanation: *"After confirmation, the verification attempt counter will reset to 0. Previous lookup and reset records will be preserved."*
  - Last reset date and last reset administrator are not shown in the modal; they remain available in Verification Details and Reset History.
  - Mandatory **Reason for reset** textarea with placeholder *"Enter the reason for resetting this verification limit."*. **Confirm Reset** remains disabled until a reason is entered.
- Normal reset success: attempt counter resets to 0, previous/new attempts, administrator, reason, timestamp and reset type are recorded, successful reset count increments, reset history updates immediately, and prior lookup/reset records remain accessible.

### Add/update BVN/NIN and manual verification lookup

Each BVN/NIN card has a visible primary-secondary action outside the Actions dropdown: **Update BVN / Update NIN** when an identifier exists, or **Add BVN / Add NIN** when missing. The existing Actions dropdown items (Verification Details, Lookup History, Reset History, Reset Verification Limit) are unchanged.

Clicking the button opens one simplified `VerificationIdentifierDialog`:

- Title adapts: Add/Update BVN or Add/Update NIN.
- One short instruction only: `Enter the customer's identifier and verify.`
- Compact customer summary shows customer name and customer ID.
- Identifier input is prefilled with the existing mock identifier for updates and left empty for adds; input accepts digits only, 11-digit validation before lookup. Cards, lookup history and activity logs use masked identifiers/internal references — never full identifiers.
- Compact attempt indicator: `X of Y attempts used · Z remaining`.
- When an administrative lookup reset has granted additional access, a separate line shows `Additional verification lookup opportunities: N`. The next verification lookup consumes one such opportunity and leaves the attempt counter unchanged; when opportunities are exhausted and attempts are at the limit, Verify is disabled.
- Buttons are **Cancel** and **Verify**. Entering or changing the value does not trigger verification; only an explicit **Verify** click initiates the lookup.
- No masking mechanics, repeated counters or simulation/service paragraphs appear in the modal.
- If the lookup attempt allowance is exhausted, a concise blocked message shows `Verification limit reached. Contact a System Administrator.` and Verify is disabled.
- **Verify** shows a loading state (`Verifying BVN…` / `Verifying NIN…`) while the simulated lookup runs, then either:
  - **Success:** centred success state with a large success check icon in a light-green circle, heading `BVN verified successfully` / `NIN verified successfully`, supporting sentence `The customer's verification information has been confirmed.`, masked verified identifier in a subtle centred container and a full-width Done button. This saves the identifier, sets status Verified, increments attemptsUsed and appends an attributed lookup history entry. When replacing an identifier, the old lightweight `identifierKey` and masked identifier move to `previousIdentifiers`; the old lookup history is preserved and previous reset history remains visible in Reset History for audit, while reset allowance/counters for the new identifier start independently (no transfer of old reset counts). Verifying the unchanged existing identifier keeps its original reset history attached.
  - **Failure:** one concise message, `Verification failed. Check the details and try again.`, or `Verification limit reached. Contact a System Administrator.` when no attempts remain, with Close and (only while attempts remain) Try Again. The failed attempt increments attemptsUsed and is recorded in lookup history and activity with masked identifier/failure reason. The existing valid identifier/status/reset records remain unchanged; no identifier is saved for a failed Add.
- Validation error: `Enter a valid BVN.` / `Enter a valid NIN.`
- Reset counts are never incremented by lookups. Editing/adding an identifier never resets the lookup attempt counter; normal Verify lookups increment it, while a lookup using a granted administrative opportunity does not increment the attempt counter and is marked `Extra lookup` in lookup history. Normal resets reset the attempt counter; administrative lookup resets grant one additional lookup opportunity without touching the attempt counter or normal reset allowance.
- A successful identifier update preserves the record's previous lookup history; previous reset records remain preserved/auditable against the old identifier and are not counted against the new identifier's rolling allowance.

### Mock verification service

`src/features/customer-details/lib/kyc-verification.ts` is a deterministic prototype simulation (650 ms delay). No real BVN/NIN provider or production API is contacted. Failure scenarios use the last three digits of a valid 11-digit identifier:

| Input suffix | Result |
| --- | --- |
| `999` | Failure — `Identifier not found.` |
| `888` | Failure — `Details do not match.` |
| `000` | Failure — `Verification provider unavailable.` |
| anything else | Success |

Invalid length/format is rejected client-side before any attempt is counted; exhausted allowance blocks Verify. Specific mock failure reasons remain visible in lookup history and Activity Log; the modal itself shows only the concise failure message.

### Permission model

Prototype role → permission map (`MOCK_ROLE_PERMISSIONS`):

- `Banking Operations` (Demo Operator) includes **Reset Verification Limit**, **Update Verification Information** and **Perform Verification Lookup**. It performs normal resets in Customer Details but cannot access System → Verification Management administrative lookup resets.
- `System Administrator` includes **View Verification Management**, **Perform Administrative Reset**, **Update Verification Information** and **Perform Verification Lookup**, but **not Reset Verification Limit** — normal resets remain separated from direct administrative lookup resets. A System Administrator restores one lookup opportunity from System → Verification Management without changing attempts or the normal reset allowance.
- `Compliance Officer` and `Support Officer` have view-only KYC access; reset/update/management actions are disabled or restricted. Viewing details does not grant update, lookup or reset permission.
- Prototype role switching is available from the account menu ("Prototype role": Demo Operator / System Administrator). It updates the presentation session fixture only, not a real authentication or authorization system.

No production authorization service exists; this is mock role gating only.

### Mock identities and seeded KYC data

- Shared BVN `222••••••901`: `cus_1001` (Adaeze Okafor) has 2/3 attempts, two lookup entries by two administrators; `cus_1002` has 1/3 attempts. Shared reset history includes one older normal reset outside the 24h window.
- `cus_1001` NIN `556••••••217`: 3/3 attempts, three lookups across administrators, two recent normal resets within the last few hours → starts in the blocked "Reset limit reached" state.
- `cus_1011` (John Okonkwo) and `cus_1009` (Rita Nwosu) include seeded administrative lookup resets (`RST-BVN-2026-0089` performed 30h ago; `RST-BVN-2026-0106` performed 2h ago). Their attempt counters are preserved (John 3/3 attempts, Rita 1/3 attempts) and each has one seeded additional lookup opportunity.
- Other customers receive deterministic BVN/NIN records with independent counters/histories; reset history defaults to none unless seeded.
- `cus_1004` (Tunde Ibrahim) has no BVN or NIN recorded (both cards show **Not provided** and **Add BVN / Add NIN** buttons) to demonstrate adding identifiers with manual verification lookups.
- Existing mock identifiers are stored only as mock values to prefill the edit modal; display/history/audit surfaces use masked forms (`222••••••901`, `556••••••217`, etc.).
- Reset, attempt and additional lookup opportunity registry is seeded relative to the current time so rolling 24-hour demonstrations remain valid; it is stored in `sessionStorage` under `cba.prototype.kyc.registry.v4` for prototype persistence across in-app navigation.

## 4. Activity Log extensions

Existing Activity Log component/behaviour is unchanged. `ActivityLogEntry` gains optional `verificationType` and `verificationReference` fields and the existing "Savings product" column now displays "Related record" (savings product/subscription or verification type + masked identifier).

Seeded KYC events and runtime actions include:

- Verification lookup performed
- Verification lookup failed
- Verification limit reset (normal)
- Administrative lookup reset (System Administrator, reason, unchanged attempts, granted lookup opportunity, reference)
- Reset limit reached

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
- `src/features/customer-details/components/verification-management-view.tsx`
- `src/features/customer-details/components/customer-management-tabs.tsx`
- `src/app/(platform)/system/verification-management/page.tsx`
- `e2e/customer-kyc.spec.ts`
- `e2e/customer-kyc-verification.spec.ts`
- `e2e/verification-management.spec.ts`
- `docs/modules/customer-kyc.md`

Modified:

- `src/features/customer-details/types.ts`
- `src/features/customer-details/components/customer-details-view.tsx`
- `src/features/customer-details/components/activity-log-tab.tsx`
- `src/config/navigation.ts`
- `AGENTS.md` (permanent UX writing and interface simplicity rules)

No existing savings, transactions, customer identity, tab test IDs or mock customer records were replaced.

## 7. Backend integrations required for production

- Customer KYC service: retrieve masked BVN/NIN verification records, status, attempt counters, lookup history with administrator identity and account ID, reset history.
- Server-authoritative normal reset policy: atomic rolling 24-hour count on hashed underlying identifier across all customer records, permission check, attempt counter reset to 0, append-only reset record with previous/new attempts, reason, performing administrator and timestamp.
- Server-authoritative administrative lookup reset endpoint with System Administrator authorization: grant exactly one additional verification lookup opportunity for the underlying identifier, leave attempt counters and normal reset allowance untouched, consume the opportunity on the next lookup, preserve previous verification/lookup history, append immutable audit record, and keep the normal 2-per-rolling-24h policy independent.
- Real role-based permission enforcement for `Reset Verification Limit`, `View Verification Management`, `Perform Administrative Reset`, `Update Verification Information` and `Perform Verification Lookup`; audit logging middleware.
- Real identity verification provider lookup integration and identifier storage/encryption; not implemented here — the prototype uses deterministic frontend simulation only and no full identifier is persisted or logged beyond mock form state.
- Server-side lookup attempt tracking/attribution, identifier update history/previous-identifier reset audit, and atomic replacement rules preserving existing verified identifiers on failed lookup.
- Documents storage/viewer, customer authentication/security service (without exposing PIN/biometric secrets), notification preference/delivery service, bonus engine and address verification history service. All current tab data is illustrative.

## 8. Rules needing product/security confirmation

- Exact production administrator roles allowed to perform normal resets versus administrative lookup resets, and whether lookup reset grants require dual approval or expiry.
- Event retention for lookup/reset history and Activity Log.
- Whether resetting a shared BVN should affect attempt counters on other customer records or only the reset count (prototype shares the attempt counter/reset count/history by underlying identifier key).
- Whether administrative lookup reset grants are allowed when attempts remain or only when attempts are exhausted (prototype allows and records unchanged attempts); multiple grants stack one opportunity each and are consumed one per verification lookup.
- Documents classification/expiry rules, security data sources, notification default preferences, bonus qualification rules and address verification workflow.

## 9. Verification

`e2e/customer-kyc-verification.spec.ts` covers visible Update/Add buttons, preserved Actions menu, prefilled update/empty add modal, simplified instruction and attempt indicator, no masking/simulation paragraphs, invalid format (`Enter a valid BVN.`), loading state, successful BVN/NIN verification and card updates, concise failed BVN replacement preserving existing record, provider unavailable/details mismatch/retry, attempt exhaustion and pre-lookup block with `Verification limit reached. Contact a System Administrator.`, added BVN/NIN, unchanged identifier reset-history attachment, prior identifier reset history preservation without count transfer, lookup attribution/masking, activity logging and permission gating. `e2e/customer-kyc.spec.ts` covers:

- Final 11-tab order and preservation of existing tabs.
- KYC BVN/NIN display, masking, attempts, details drawer, administrative lookup reset and lookup opportunity display, independent lookup histories with administrator attribution, independent reset histories.
- NIN blocked state text, most recent reset and next allowance.
- Permission-denied role gating.
- Mandatory reset reason and disabled confirm state.
- Two normal BVN resets in 24 hours → third normal reset blocked and System Administrator administrative lookup reset grants one lookup opportunity without changing attempts or normal allowance.
- Administrative lookup reset distinguished in reset history and Activity Log, attempt counter preserved, lookup opportunity displayed and consumed on next lookup, previous lookup/reset history preserved.
- Documents, Security, Notifications interactive preferences, Bonus Structures, Address Updates and responsive behaviour at 390px.

## 10. System → Verification Management — direct administrative BVN reset

Implemented at `/system/verification-management` in `src/features/customer-details/components/verification-management-view.tsx`, with navigation under **System** alongside the existing Branding page. Replaces the previous request/approval exception workflow; no reset requests, pending queues or Approve/Reject actions exist.

- Shared session-scoped mock registry (`cba.prototype.kyc.registry.v4` in `mock-customer-sections.ts`) holds reset records, underlying BVN/NIN attempt counters and additional lookup opportunities. Customer Details KYC and Verification Management read/write the same store, so administrative lookup resets update opportunities, reset history and Activity Log across screens and persist across in-app navigation for the browser tab.
- Access requires the System Administrator role and **View Verification Management** permission; **Reset on Behalf** also requires **Perform Administrative Reset**. Demo Operator, Compliance Officer and Support Officer see a concise Permission required state.
- Summary KPI cards: **Administrative Lookup Resets** (total administrative lookup reset records) and **Lookup Resets Today** (administrative lookup resets within the last 24 hours). The standalone Recent Administrative Reset Activity card is removed.
- The **BVN Verification Records** card contains two accessible tabs:
  - **BVN Verification Records** (default): six columns — Customer, Customer ID, Masked BVN, Attempts Used, Last Reset and Action. The Customer cell shows a compact circular initials avatar beside the customer name plus a proper status badge (Verified green/success, Unverified neutral/muted, Pending warning, Failed destructive). The Normal Resets (Last 24h) column is removed and table width is rebalanced. Last Reset shows only the reset date/time, or `No resets recorded` when none exists; RST references and Normal/Administrative labels are not shown. The **Reset on Behalf** action and its modal behaviour are unchanged. Search by customer name, customer ID or masked BVN; empty state for no matches.
  - **Administrative Reset Activity**: full list of administrative lookup resets with a compact per-record layout: **Administrator** full name, masked **BVN/NIN** using the record's verification type, date/time, **Administrative lookup reset** badge, **Lookup opportunity restored** (`1`), **Attempts used** (`N (unchanged)`) and explicitly labelled **Reason**. Reset reference numbers, beneficiary fields and arrow notation are not shown in the activity list, and no full BVN/NIN values are exposed. Seeded records include `RST-BVN-2026-0106` (Rita Nwosu, attempts preserved at 1) and `RST-BVN-2026-0089` (John Okonkwo, attempts preserved at 3).
- **Reset on Behalf** modal: customer name, customer ID, masked BVN/NIN, current attempts, mandatory reason textarea (`Enter the reason for this reset.`) and **Restore Lookup** disabled until a reason is entered. It states `Restore one BVN/NIN verification lookup opportunity for this customer.` and has no beneficiary administrator field. Cancel closes without side effects.
- On confirmation: exactly one additional lookup opportunity is granted for the underlying identifier; the verification attempt counter is unchanged (previous/new attempts recorded equal), an `RST-BVN-YYYY-NNNN` record is created with `resetType: "administrative"` and `lookupOpportunityGranted: 1`, reason, timestamp, performing System Administrator and account ID, affected customer and masked BVN/NIN; administrative lookup reset count increments; normal 24-hour reset allowance is unchanged; previous lookup and reset history is preserved; Customer Details shows the additional lookup opportunity and current attempts, Reset History identifies an administrative lookup reset, and Activity Log records the action immediately; summary/reset activity tab/records table update immediately.
- Customer Details consumes one granted opportunity on the next BVN/NIN verification lookup. That lookup succeeds or fails normally but leaves attemptsUsed unchanged and is marked `Extra lookup` in lookup history; once the opportunity is consumed, further lookups are blocked if no normal attempts remain. No normal reset history or allowance is changed by the grant or consumption.
- Backend dependencies: server-authoritative administrative lookup reset endpoint with System Administrator authorization, atomic lookup-opportunity grant/consumption separate from attempt counters, idempotent audit insertion, immutable administrative lookup reset records, underlying identifier lookup/history service, and audit logging. None of this is a production integration; all data is frontend mock state.
