# Customer Details — Savings & Unified Transactions (prototype)

**Status:** Frontend-only illustrative prototype. This repository is an independent CBA UI mockup. Nothing on this page connects to production CBA services, a real transaction ledger, customer accounts or a savings configuration engine. Every customer, product, balance, interest record and transaction is fictional mock data held in shared in-memory client state and reset on reload. Customer Details savings records and actions are shared with the Investments module (see [investments.md](./investments.md)).

## 1. What was implemented

### Routes & navigation

| Route | Purpose |
| --- | --- |
| `/customers` | Existing module placeholder retained, plus a **Customer directory prototype** table linking to customer details |
| `/customers/[customerId]` | Proposed **Customer Details** experience with eleven tabs: Overview, Accounts, Transactions, Savings, KYC, Documents, Security, Notifications, Bonus Structures, Activity Log, Address Updates |

> KYC and the additional management tabs are documented in [customer-kyc.md](./customer-kyc.md). Savings, transactions, Activity Log and customer overview behaviour below remain unchanged.

- Existing reporting deep links to `/customers/[customerId]` remain supported: the Overview tab preserves the `customer-profile` wrapper, the **Mobile App & Device Information** card (`customer-mobile-app-info`) and the *Back to Mobile App Versions* link, and unknown reporting customer IDs resolve from the reporting snapshot with empty savings/transaction data.
- `/customers/tier-upgrade-requests` and all unrelated prototype modules are unchanged.

### Components created (all under `src/features/customer-details/`)

- `types.ts` — product configuration, customer, savings subscription, banking/savings transaction, schedule, interest and activity types.
- `mock-data.ts` — isolated illustrative datasets and consistent relationship builders.
- `lib/format.ts` — currency, frequency and formatting helpers.
- `lib/savings.ts` — savings summary, balance, target progress, interest totals, Spend & Save ledger-derived totals, validation and suggested-contribution calculations.
- `lib/transactions.ts` — read-only projection of banking and savings records into a unified table (no second ledger, deduplicated by category + reference).
- `components/customer-details-view.tsx` — page header, tabs, in-memory state, subscription creation, account controls and toast.
- `components/overview-tab.tsx`, `accounts-tab.tsx`, `activity-log-tab.tsx`.
- `components/mobile-app-info.tsx` — preserved reporting mobile app card.
- `components/savings-tab.tsx` — summary metrics and product cards (Target, Safebox, Spend & Save).
- `components/subscribe-savings-dialog.tsx` — guided three-product subscription flow.
- `components/savings-account-drawer.tsx` — product-specific account detail drawer, interest/schedule/history sections and account controls.
- `components/transactions-tab.tsx` — unified transaction history table with filters, search, sorting and pagination.
- `components/transaction-detail-drawer.tsx` — transaction details, Spend & Save trace and interest context.
- `components/shared.tsx` — status badges, metric cards, section cards, empty states and side drawer.

### Routes modified

- `src/app/(platform)/customers/[customerId]/page.tsx` now renders `CustomerDetailsView`.
- `src/app/(platform)/customers/page.tsx` keeps `ModulePlaceholder` (existing tests preserved) and adds the prototype customer directory.

## 2. Savings tab

### Summary metrics (derived from mock data, never hard-coded in UI)

- **Total Savings** — sum of current savings balances grouped by currency: Target `amountSaved`, Safebox `currentBalance`, Spend & Save derived sum of successful `Savings Deduction` transactions. Failed contributions/deductions and unposted accrued interest are excluded. Currencies are never combined.
- **Active Savings Subscriptions** — Target `active`, Safebox `enabled`, Spend & Save `active`.
- **Total Interest Earned** — posted interest only, with a secondary line showing accrued-but-not-posted interest separately.
- **Failed Contributions** — count of failed savings transactions plus any failed schedule entries not linked to a failed transaction.

### Product cards

- **Target Savings:** product, target name/category, target amount, amount saved, outstanding amount, progress (`amountSaved / targetAmount × 100`), accrued (unposted) and posted interest, frequency, suggested contribution, start/maturity dates, automatic contribution status, funding source, account status.
- **Safebox:** account ID, fixed amount, frequency, auto-deposit time, total deposits (principal), current balance, accrued/posted interest, next deposit date, funding source, enabled/paused/disabled status.
- **Spend & Save:** subscription ID, method (percentage/fixed), configured value, total saved, successful/failed deductions (both derived from the savings ledger), funding source, destination wallet, status, activation date.

## 3. Subscription workflow (prototype)

`Subscribe to Savings` opens a four-step dialog: **Product type → Configuration → Review → Done**.

- Type selection: Target Savings, Safebox Savings, Spend & Save.
- Only **active** mock products of the selected type are listed (`target-legacy` is inactive and excluded).
- Product settings (amount limits, permitted frequencies, duration limits, categories, interest rate, withdrawal terms, methods and limits) are read from `SAVINGS_PRODUCTS`; they are not duplicated as editable fields in the form.

### Target Savings

Fields: product, target name, category, target amount, savings frequency, start date, maturity date, automatic contribution. Validation: product limits, frequency enabled on the product, maturity later than start, duration between product min/max months. Suggested contribution = target amount ÷ scheduled contributions between start and maturity, rounded up to the nearest ₦100. Displays interest rate, withdrawal conditions and early-withdrawal fee from the product.

### Safebox

Fields: product, savings amount, frequency, auto-deposit time. Validation against product amount limits and supported frequencies. Displays interest, withdrawal terms, breaking fee, Main Balance funding source (`Main Balance · <account number>`) and an explicit recurring-deduction explanation.

### Spend & Save

Fields: product, method (percentage or fixed), percentage or fixed amount. Validation against product method-specific limits. Displays Main Balance as funding source, Spend & Save Wallet as destination and product withdrawal conditions.

### Confirmation and creation

- Review step shows customer details, selected product, configuration, funding source, withdrawal terms and an explicit **no initial debit** statement.
- Confirmation creates an in-memory subscription with a generated illustrative ID (`TSA-…`, `SBX-…`, `SSV-…`), appends it to the Savings tab, adds future schedule rows for Target (if automatic) / Safebox, records a `Subscription created` activity entry, shows a success state with the generated ID and a toast.
- No Main Balance debit and no savings transaction are created at subscription time. No backend record is written.

## 4. Individual savings account details

Each card opens a right-side drawer.

### Target Savings details

Account overview, savings progress with formula, contribution schedule (expected date/time, expected and actual amount, status, failure reason, reference), contribution history (with type/status/date-range filters), interest history (accrual period/date, accrued amount, posting date, posted amount, rate, adjustments/forfeitures), separate withdrawal history (withdrawals and penalties), account status/maturity/withdrawal terms. No pause/resume/disable controls are exposed for Target Savings.

### Safebox details

Account overview, deposit/withdrawal history (filterable, includes breaking fees), automatic deposit schedule, interest history, withdrawal history, and controls: **Pause**, **Resume**, **Disable** with confirmation dialogs (disabled state removes controls). Each action updates the in-memory status, next-deposit date handling, activity log and toast. The prototype does not simulate payouts or breaking fees when disabling.

### Spend & Save details

Subscription overview, savings rule, summary (total saved, successful/failed counts derived from ledger), successful deductions with original banking transaction trace, failed deductions with failure reason and original transaction status, filterable savings transaction history with original references, and controls: **Edit savings rule** (validated against product limits, confirmation via dialog, records previous/new values) and **Disable subscription** (confirmation dialog). Disabled subscriptions hide rule editing and disabling.

### Global account controls (Target Savings, Safebox and Spend & Save)

Every individual savings account detail view exposes **Pause** and **Disable**, with **Resume** for paused accounts.

- **Pause** requires a reason and uses a confirmation dialog. It sets the account status to `Paused`, stops future automatic contributions/deposits (future scheduled entries are removed until resume) or Spend & Save deductions, keeps the savings balance in the account and does not move funds to Main Balance. Previous transactions and interest records are retained. The activity log records administrator, date/time, previous/new status, reason and outcome. **Disable** remains available for paused accounts.
- **Resume** (available only while paused) restores the active/enabled status, reactivates the schedule (regenerating the next three scheduled entries for Target/Safebox from the current prototype date) or Spend & Save deduction rule, and records an optional reason in the activity log.
- **Disable** opens a confirmation modal showing customer name, savings product, account/subscription ID, current savings balance, applicable fee/penalty and rate, interest forfeiture where applicable, expected amount returned and destination (Customer's Main Balance). `Cancel` leaves the account unchanged; `Confirm Disable`:
  1. Sets the account status to `Disabled` and permanently removes future scheduled entries.
  2. Calculates the withdrawable balance from the mock product configuration (see below).
  3. Returns the net amount to the customer's Main Balance (the displayed Main Balance increases immediately).
  4. Creates a successful illustrative savings `Withdrawal` transaction (`SVR-…`) from the savings account/wallet to `Main Balance · <account number>`, with a separate fee transaction (`SVF-…`) of type `Penalty` (Target) or `Breaking Fee` (Safebox) where a fee applies. The return transaction stores the fee amount/note so its detail drawer shows the applied fee and net amount returned. No savings transactions, interest records or original banking transactions are deleted.
  5. For Target/Safebox, appends a new interest adjustment record (`Account disable`) for forfeited accrued-but-unposted interest rather than altering prior records.
  6. Appends an activity-log entry recording administrator, date/time, previous/new status, reason, amount returned, fee, outcome and the return transaction reference.
  7. Updates the Savings summary: disabled accounts contribute 0 to live Total Savings and no longer count as active, while all history remains inspectable.

**Prototype disable calculation (derived from mock product configuration, documented as an assumption):**

| Product | Withdrawable balance | Configured fee | Interest forfeiture | Returned to Main Balance |
| --- | --- | --- | --- | --- |
| Target Savings | Amount saved + posted interest | `earlyWithdrawalFeePct` (1% Target Plus / 0.5% Basic) of withdrawable balance | Accrued unposted interest when `forfeitsAccruedInterestOnEarlyWithdrawal` is true | Withdrawable − fee |
| Safebox | Current Safebox balance | `breakFeePct` (1%) of current balance | Accrued unposted interest when `forfeitsAccruedInterestOnBreak` is true | Withdrawable − fee |
| Spend & Save | Remaining wallet balance (successful deductions) | None configured | Not applicable | Full wallet balance |

Disabling Spend & Save only stops future deductions and returns the wallet balance; original customer transactions and prior deduction records are never reversed.

### Activity Log

Append-only in-memory records showing timestamp, administrator (`Demo Operator` or prototype session name), action, product/subscription, previous value, updated value, reason, amount returned / fee, outcome and note. Seeded from subscription creation and the illustrative Safebox early-break example; all prototype actions append entries.

## 5. Unified Transactions tab

- Consumes `bankingTransactions` and `savingsTransactions` from the same mock store and projects them through `buildUnifiedTransactions`; no duplicate records are created and no balances are recalculated.
- Categories: All Transactions, Banking Transactions, Savings Transactions with counts. Savings types mirror the mock data: Manual Funding, Automatic Contribution, Interest Credit, Withdrawal, Penalty, Deposit, Breaking Fee, Savings Deduction, Failed Savings Deduction.
- Table columns: Transaction Reference, Transaction Type (+ Banking/Savings badge), Description/Narration, Amount, Debit Account, Credit Account, Channel, Status, Transaction Date, Actions (View). The table scrolls horizontally on narrow screens.
- Working search by reference, category/type/status filters, from/to date filters, clear-filters button, sortable columns (reference, type, amount, status, date) and pagination (8 per page).
- Transaction detail drawer: common fields plus:
  - **Spend & Save trace:** original transaction reference, original amount, original status/type/narration/date/channel from the banking ledger, savings method, percentage or fixed amount, savings deduction amount, source Main Balance and destination savings wallet. Failed deduction attempts show an explicit notice that savings was not increased and the original banking transaction was not reversed.
  - **Interest details:** rate applied, calculation period and posting date for `Interest Credit` records.
  - **Separate-record notice** for penalties and breaking fees.
  - **Linked Spend & Save deductions** shown when opening the original banking transaction, including failed deductions without reversing the banking record.

### Mock records for verification

- `cus_1001` Adaeze Okafor: two Target Savings accounts, Safebox, Spend & Save with a failed deduction and original trace, 55 unified records (13 banking, 42 savings).
- `cus_1002` Musa Bello: Target Savings, paused Safebox, fixed-amount Spend & Save with failed deduction.
- `cus_1003` Chiamaka Adeyemi: Safebox only.
- `cus_1004` Tunde Ibrahim: no savings, banking transactions only.
- `cus_1005` Ngozi Eze: Target Savings with withdrawal + separate penalty, Spend & Save with failed deduction and successful deductions.
- `cus_1006` Samuel Balogun: disabled Safebox after early break with withdrawal + separate breaking fee and forfeited accrued interest.
- `cus_1007`: no savings.
- `cus_1013`: completed (matured) manual Target Savings account `TSA-1013-01` with ₦500,000 contributed.
- `cus_1008`, `cus_1012`: enabled Safebox only.
- `cus_1009`, `cus_1014`: Target Savings only; `cus_1014` has no banking transactions.
- `cus_1010`: dormant, no savings and no transactions.
- `cus_1011`: fixed Spend & Save only.

## 6. Financial integrity rules enforced

1. Failed deductions/contributions never add to savings totals (`spendSaveTotalsForSubscription` sums successful deductions only).
2. A failed Spend & Save deduction references its original successful banking transaction; the banking record stays successful in mock data and UI.
3. Interest records are either posted (with posting date/amount) or accrued/unposted; summaries show both separately plus forfeitures/adjustments.
4. Withdrawals, penalties and breaking fees are separate savings transaction records.
5. Product rules stay separate per product type.
6. Savings totals are grouped by currency and never aggregated across currencies.
7. No duplicate unified records: projection uses `category:reference` uniqueness and source records are never copied.
8. Transaction references are preserved verbatim.
9. Failed contribution schedules are counted separately and never counted as successful savings.

## 7. Mock data structures

All mock data lives in `src/features/customer-details/mock-data.ts`.

- `CUSTOMERS` — illustrative customer identity, account, contact, status, registration, type, tier, currency and Main Balance.
- `SAVINGS_PRODUCTS` — deterministic seed catalogue with codes, review status, funding modes and interest payout fields. The shared store adds interactive product review statuses; existing active products remain available to subscriptions.
- Customer Details reads and mutates savings data through `lib/savings-store.ts` and `lib/savings-actions.ts`, shared with `Investments → Savings Book` and `Investments → Savings Products`.
- `createCustomerDetailsData(customerId)` returns an isolated copy of:
  - `subscriptions` (discriminated union `target | safebox | spend-save`, each with `productId` → product, `customerId` → customer, account/subscription ID)
  - `bankingTransactions` (normal ledger records)
  - `savingsTransactions` (`subscriptionId` → subscription; Spend & Save records carry `originalTransactionRef` → banking transaction)
  - `schedules` (`subscriptionId` → subscription; paid entries reference savings transaction refs)
  - `interestRecords` (`subscriptionId` → Target/Safebox subscription)
  - `activityLog` (`customerId`, optional `subscriptionId`)

Derived helpers in `lib/savings.ts` compute balances, progress, summaries and Spend & Save totals from these records so cards, summaries and drawers stay consistent.

## 8. Assumptions where the PRD/attachments were silent

No PRD attachment or production Savings Management module exists in this repository, so the following illustrative choices were made and can be confirmed by the product team:

- Prototype product names, interest rates (12%/8%/10%/6% p.a.), amount limits, duration ranges (1–24 or 1–12 months), frequencies, early-withdrawal/breaking fees (1% / 0.5%) and category lists.
- Interest is credited via `Interest Credit` savings transactions for posted amounts; unposted accrual amounts are held in interest records only.
- Safebox "Disable" stops future deposits without simulating a payout or breaking fee; the illustrative disabled fixture (`cus_1006`) separately demonstrates withdrawal + breaking fee records.
- Spend & Save savings wallet has no separate withdrawal control in this prototype beyond disabling the subscription (which returns the full wallet balance); the product withdrawal condition is displayed as reference text.
- Disable fee and interest-forfeiture treatment is driven by explicit mock product flags/rates (`earlyWithdrawalFeePct`, `breakFeePct`, `forfeitsAccruedInterestOnEarlyWithdrawal`, `forfeitsAccruedInterestOnBreak`) derived from the withdrawal conditions text. These calculations are illustrative prototype assumptions, not approved production fee rules.
- Paused/disabled accounts do not accrue new mock interest or process new deductions in this frontend prototype; no scheduler runs.
- Savings Book adds an institution-wide view, product catalogue status workflow and shared mock state under [investments.md](./investments.md); future backend requirements for those workflows are documented there.
- Suggested contribution formula (rounded up to nearest ₦100) is a prototype calculation and the review shows it explicitly.
- Target maturity reaching maturity does not automatically move funds in the prototype; statuses are illustrative data.
- Administrator identity uses the prototype session display name with a `Demo Operator` fallback; no real permission system exists in the prototype. Controls are exposed only where supported by the mock product requirements.

## 9. Future backend requirements (not implemented, not invented as existing APIs)

The development team will need:

1. Customer details service with identity, account, status and registration data; tab data endpoints or aggregate endpoint.
2. Savings product configuration service (read-only for subscription forms) and subscription creation endpoint accepting validated configuration; server must re-validate limits, frequencies, durations, percentages/fixed amounts and product status, generate account/subscription IDs and avoid any initial debit unless an authorised initial contribution is configured.
3. Savings accounts read APIs for subscriptions, schedules, deposit/contribution history, interest ledger (accrued vs posted, adjustments/forfeitures), withdrawals/penalties and balances by currency.
4. Account control endpoints with server-side business rules, permission checks, idempotency and audit: Safebox pause/resume/disable, Spend & Save rule update and disable.
5. Unified transaction read model/API combining banking ledger and savings ledger without duplicating records, preserving references and supporting server-side pagination/filtering or a documented client projection.
6. Append-only savings audit log service with administrator, customer, product, action, previous/new values, timestamp and outcome.
7. Role-based permission enforcement for subscribe, edit rule, pause/resume, disable and any future withdrawal actions.
8. Notifications to the customer where product rules require them (subscription created, rule changed, Safebox paused/resumed/disabled, deduction failures).

## 10. Rules requiring product confirmation before production

- Exact product names, rates, limits, supported frequencies, duration bounds and category lists.
- Early-withdrawal, breaking-fee and penalty calculation/collection rules; whether waived interest is forfeited or retained.
- Whether Safebox disable triggers an automatic payout or requires a separate break/withdrawal flow.
- Spend & Save deduction failure handling/retry policy and whether failed deductions are retried.
- Target maturity behaviour (auto-credit, rollover, closure) and withdrawal eligibility before maturity.
- Interest accrual frequency, day-count convention, rounding and posting schedule.
- Whether an initial contribution can be debited at subscription time and how it is authorised.
- Permission matrix for administrators and audit retention requirements.

## 11. Tests performed

`e2e/customer-details.spec.ts` (14 tests) covers tabs/mobile app reporting deep link, savings metrics and all three product types, multiple Target accounts, failed deduction integrity, empty states, all three subscription flows with validation/review/creation and no Main Balance debit, Safebox/Target/Spend & Save pause-requires-reason + resume + disable modals with fee/forfeiture/return calculations, Main Balance credit, return and fee transactions in unified history, preserved historical records and activity log, Spend & Save rule edit, Target detail sections/filters/interest, unified transaction categories/search/filters/sorting/pagination, Spend & Save trace, failed deduction original-transaction preservation, interest detail context and 390px responsive overflow. Existing `app-shell` placeholder checks, 320px shell checks and Mobile App Versions reporting profile tests were re-run unchanged.
