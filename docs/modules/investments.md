# Investments — Savings Products & Savings Book (prototype)

**Status:** Frontend-only illustrative prototype. Nothing in this module connects to production CBA services, a product catalogue, customer accounts, a savings ledger or a payment switch. All records are deterministic in-memory mock data and reset on a full browser reload.

## 1. Navigation and routes

The main sidebar includes an **Investments** group under **Financial Operations** with:

| Item | Route | Implementation |
| --- | --- | --- |
| Fixed Deposit | `/investments/fixed-deposit` | Navigation entry and structural placeholder only; no fixed-deposit module is invented. |
| Savings Products | `/investments/savings-products` | Product catalogue management page. |
| Savings Book | `/investments/savings-book` | Institution-wide customer savings subscription register. |

`/investments` redirects to `/investments/savings-products`. Active sidebar state and breadcrumbs (`Financial Operations → Investments → …`) are driven by `src/config/navigation.ts`.

## 2. Shared prototype state

`src/features/customer-details/lib/savings-store.ts` is a client-side in-memory store seeded from the existing Customer Details mock world in `mock-data.ts`. Customer Details and Investments read and write the same store through `useSavingsStore()` and the shared action helpers in `lib/savings-actions.ts`.

- A subscription shown in a customer's Savings tab also appears in Savings Book.
- Subscriptions created in Customer Details appear in Savings Book immediately after client navigation.
- Pause, Resume, Disable, rule changes, returned balances, fees, interest forfeitures, schedules, transactions and Main Balance adjustments update once and appear consistently in both areas.
- Savings product creation/status changes update the same catalogue used by the Customer Details `Subscribe to Savings` flow. Only **Approved** products are available for new subscriptions.
- This is not persisted to `localStorage`/`sessionStorage` or a backend; navigation within the app preserves state, a hard reload reseeds the fixtures.

## 3. Savings Products

Implemented in `src/features/investments/components/savings-products-view.tsx` and `new-savings-product-drawer.tsx`.

- Page header: **Savings Products**, description *"Configure savings products, funding rules, interest and withdrawal policies."*, illustrative-data badge and **New product** action.
- Status tabs with live counts: All, Draft, Pending Review, Approved, Rejected.
- Compact table columns: Product (name + code), Type, Rate, Lock-in, Status, Updated (date/time + administrator), Actions.
- Search by product name or code, status filtering and pagination (8 per page).
- Row More Options menu: View details, plus status transitions appropriate to the current status:
  - Draft → Submit for review → Pending Review.
  - Pending Review → Approve product or Reject product.
  - Approved/Rejected → Return to draft.
- Product details dialog shows the configurable terms and last update attribution.

### New Product drawer

Animated right-side drawer (`SideDrawer`) with inline validation:

- Product name, unique product code (3–12 uppercase letters/numbers/hyphens), product type (Target Savings, Safebox, Spend & Save), description.
- Interest rate and interest payout configuration (At maturity / Monthly / Quarterly / None depending on type).
- Minimum and maximum contribution.
- Contribution frequency checkboxes (Target Savings and Safebox only).
- Minimum/maximum lock-in months (Target Savings only).
- Withdrawal policy and funding support (Automatic and/or Manual).
- Initial product status: Draft, Pending Review or Approved.
- Creating a product defaults illustrative fees/rules from the existing product concepts; no new production rule engine is implied.

## 4. Savings Book

Implemented in `src/features/investments/components/savings-book-view.tsx` and `savings-book-detail-drawer.tsx`.

### Summary metrics

Derived from the shared savings ledger and reconciled to all 17 seeded accounts:

| Metric | Derivation |
| --- | --- |
| Total savings balance | Sum of current live savings balances (Target `amountSaved`, Safebox `currentBalance`, Spend & Save successful deductions; disabled accounts = ₦0). |
| Total active savings accounts | Count with status Active (Target active, Safebox enabled, Spend & Save active). |
| Total contributions | Sum of successful contribution credits (Manual Funding, Automatic Contribution, Deposit, Savings Deduction); excludes interest credits. |
| Total withdrawals | Sum of successful `Withdrawal` transactions; fees/penalties remain separate records. |

### Filters and table

- Filters: search (customer name, customer ID or account reference), savings product, account status (Active/Paused/Disabled/Completed), subscribed from/to date range, and contribution type (Automatic/Manual). Clear filters resets all controls.
- Table columns: Customer (initials avatar, name, customer ID), Savings Account, Product (type + product name), Target Amount (Target Savings only, em dash otherwise), Total Saved, Contributions, Withdrawals, Funding Method, Status, Actions.
- Sortable columns: Customer, Savings Account, Product, Target Amount, Total Saved, Contributions, Withdrawals, Funding Method, Status.
- Pagination: 20 accounts per page by default, with an **Items per page** selector (10, 20, 50 or 100) in the pagination footer.
- Row click or keyboard Enter/Space opens the detail drawer. The More Options dropdown offers View details plus applicable Pause, Resume and Disable actions.
- Status mapping: active/enabled → **Active**, paused → **Paused**, disabled → **Disabled**, matured/withdrawn → **Completed**.

### Account detail drawer

Animated right-side `SideDrawer` containing:

- **Overview:** customer name/ID, savings account reference, product, status, current savings balance, target amount and progress (Target Savings only), date subscribed, funding method, contribution frequency/rule, contributions and withdrawals.
- **Contributions and deductions:** transaction history columns Date and time, Transaction type, Description, Amount, Resulting balance, Status and Reference. Successful credits use positive green treatment and debits use negative destructive treatment. Failed/pending records do not change balances. Balance calculation follows the existing product ledger rules: Target principal excludes posted interest; Safebox includes posted interest; fees are separate records.
- **Product rules:** interest rate, payout basis, funding source and withdrawal policy.
- **Account actions:** Pause (confirmation requires a reason), Resume (optional reason), Disable (confirmation shows current balance, fee, interest forfeiture, expected amount returned and Main Balance destination). Disabled/completed accounts show no Pause/Resume/Disable controls. No direct withdrawal action is added for Target Savings.

### Action rules

- **Pause:** sets status to Paused, stops future scheduled contributions/deposits and Spend & Save deductions, keeps balance in the savings account, updates schedules/activity log.
- **Resume:** returns to Active/Enabled, restores eligible automatic schedules (not manual Target plans) or deduction rules, updates activity log.
- **Disable:** terminates the subscription, calculates the return using the existing `calculateDisableOutcome` rules, credits the customer's Main Balance in the shared store, appends a `Withdrawal` return transaction and separate fee record where applicable, appends forfeiture interest record, removes scheduled entries, records the administrative activity entry and updates status in Savings Book and Customer Details.

## 5. Illustrative data

`mock-data.ts` now contains 10 deterministic products covering all statuses and product types (4 Approved, 2 Pending Review, 2 Draft, 2 Rejected), and 17 savings subscriptions across existing customers. Added fixtures include:

- Completed manual Target Savings account for `cus_1013` (David Umeh), account `TSA-1013-01`, ₦500,000 target/contributions.
- Paused Safebox for `cus_1002`, disabled Safebox for `cus_1006`, multiple subscriptions for `cus_1001`, `cus_1002`, `cus_1005`, automatic and manual funding, and failed/successful deductions.

The existing Customer Details fixtures and seeded values for previously tested customers are preserved.

## 6. Interactions covered by tests

`e2e/investments.spec.ts` covers:

1. Investments navigation hierarchy, routes, active states, breadcrumbs and Fixed Deposit placeholder.
2. Savings Products status counts, search, filters, pagination, New Product validation/relevant fields, creation, Draft → Pending Review → Approved transitions, and availability in Customer Details subscription flow.
3. Savings Book summary reconciliation, search/status/product/contribution/date filters, clear filters, sorting, default 20-item pagination with item-count selector, detail drawer overview and transaction running balances.
4. Customer Details → Savings Book consistency for pause, row-menu resume, drawer disable, Main Balance update and returned transaction/status display in Customer Details.
5. Customer Details subscription creation appearing in Savings Book with matching amounts and status.
6. Narrow 390px viewport overflow checks for Savings Products, New Product drawer and Savings Book.

## 7. Limitations and future backend dependencies (not implemented)

- Real savings product catalogue service with validation, versioning, maker-checker approval workflow, effective dates and permission checks.
- Server-side product status transitions and audit records (actor, timestamp, previous/new status, reason).
- Customer savings subscription read model and server-authoritative balances derived from an immutable savings ledger.
- Server-side idempotent account control endpoints for pause, resume and disable with permission checks, concurrency control and audit logging.
- Server-side contribution schedules, automatic deduction processing, interest accrual/posting and fee/forfeiture calculation engines.
- Main Balance posting service and transaction ledger integration for disable returns and fees.
- Role-based access controls for product configuration and savings account administration.
- Reporting/export and reconciliations against the general ledger; no production APIs are claimed by this prototype.
