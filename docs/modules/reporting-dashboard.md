# Central Reporting Dashboard — module notes

**Status:** Frontend-only prototype using clearly labelled illustrative data. No backend, database schema, API contract, permission rule or operational workflow is implemented.

**Dashboard route:** `/reports`

> Reports exposes five top-level tabs directly below the page heading: **Platform Overview** (`/reports`), **Transaction Reports** (`/reports/transactions`), **Commission Report** (`/reports/commissions`), **Mobile App Versions** (`/reports/mobile-app-versions`) and **Provider Performance** (`/reports/provider-performance`). The tab control is shared by all report pages and uses the existing underline-tab styling. Platform Overview is the default Reports landing view and is linked first under Reports in the sidebar.

## 1. Reporting categories

| Category | Detail route |
| --- | --- |
| Transactions | `/reports/transactions/overview` |
| Disputes | `/reports/disputes` |
| Customers | `/reports/customers` |
| Tier Upgrade Requests | `/reports/tier-upgrades` |
| Accounts | `/reports/accounts` |
| Products | `/reports/products` |
| Teller Operations | `/reports/teller-operations` |
| Commission Report | `/reports/commissions` |
| Mobile App Versions | `/reports/mobile-app-versions` |
| Provider Performance | `/reports/provider-performance` |

Account categories have detailed activity routes:

| Category | Detail route |
| --- | --- |
| Virtual Accounts | `/reports/accounts/virtual` |
| Savings Accounts | `/reports/accounts/savings` |
| Current Accounts | `/reports/accounts/current` |
| Corporate Current Accounts | `/reports/accounts/corporate-current` |
| POS Static Accounts | `/reports/accounts/pos-static` |
| Other Accounts | `/reports/accounts/other` |

Transaction channels have individual reports:

| Channel | Route |
| --- | --- |
| Mobile | `/reports/transactions/channels/mobile` |
| POS | `/reports/transactions/channels/pos` |
| API / BaaS | `/reports/transactions/channels/api` |
| USSD | `/reports/transactions/channels/ussd` |
| Teller | `/reports/transactions/channels/teller` |

The existing four-source Transaction Reports module remains at `/reports/transactions` with its source detail routes unchanged. Provider Performance is documented separately in `docs/modules/provider-performance.md`.

## 2. Dashboard

The dashboard includes:

- Shared **Platform Overview / Transaction Reports / Commission Report / Mobile App Versions** tabs immediately below the page heading.
- Global reporting-period filter with Today, Yesterday, Last 7 days, Last 30 days, This month and Custom range presets.
- Last-updated timestamp and a meaningful Refresh action.
- Four clickable platform cards: Total Transactions, Total Transaction Value, Registered Customers and Total Accounts.
- Five clickable transaction channel cards with count, value, success rate and volume change.
- Transaction trend chart with volume/value switching, rendered as vertical bars with hover/focus tooltips, plus a transaction-status pie chart with legend and exact count/percentage tooltips.
- Transaction value by channel, transaction status and channel-level failure summary.
- Dispute summary, trends, channel and status breakdowns.
- Customer snapshot, new registrations, registered-vs-onboarding pie chart, tier request status/channel.
- All pie/doughnut widgets use a shared chart-left, legend-right layout on desktop, stacking on narrow screens; this applies to transaction status, customer state, account status, dispute status and the transaction-report status cards.
- Account snapshot, period-scoped account counts, six-category distribution, active/inactive status visual and opening-channel breakdowns.
- Commission overview, category contribution, adaptive commission trend and commission-only top/lowest account rankings on the Accounts report.
- Mobile app version overview, platform distribution, adoption trend, release information and customer app/device list.
- Product snapshot and type breakdown.
- Teller operation summaries, distribution and trend.

Current inventory metrics are explicitly labelled as snapshots. They are not mixed with period activity.

## 3. Shared detail structure

Every detail page uses a consistent shell:

1. Back link to the dashboard.
2. Title, description and illustrative-data badge.
3. Reporting-period filter where relevant.
4. Summary metric cards.
5. Period-over-period comparison where meaningful.
6. Trends and breakdowns.
7. Searchable, sortable, paginated records table with read-only details.

Record filters are explicitly table-scoped; the reporting-period filter updates page metrics, charts and comparisons.

## 4. Transaction reporting

The five channel reports share one configurable implementation:

- Summary metrics: transactions, value, success rate and failed transactions.
- Period comparison: value, volume, success rate (percentage points) and failed count (higher is worse).
- Transaction trend with volume/value modes.
- Status breakdown as a pie chart using the prototype's normalised successful/pending/failed model, with segment tooltips and legend.
- Failure analysis: failed count, failure rate over finalised transactions, failed value, failure-rate change, failure trend modes and failure reasons.
- Records table with search, status/type filters, sorting, pagination and read-only detail dialog.

Channel categories:

- **Mobile:** Transfers, Airtime, Data, Bill Payments, Other Services.
- **Teller:** Deposits, Withdrawals, Transfers, Cheques.
- **POS, API/BaaS and USSD:** categories are not confirmed. Failure-by-type is unavailable and no categories are invented.

Failure reasons are not recorded in the prototype dataset, so the failure-reason panel is an explicit “Not captured” state. No error codes or sample reasons are generated.

Teller Operations is a breakdown of Teller Transactions and links back to the Teller Transactions channel. It is not counted as a sixth channel.

## 5. Disputes, customers, accounts and products

### Disputes

- Total, open, resolved and pending counts.
- Disputes over time, by channel and by status.
- Searchable table with dispute reference, transaction reference, channel, customer, date raised, status and resolution date.
- Status model (`open`, `resolved`, `pending`) is illustrative and pending QA confirmation.
- No resolution actions exist in reporting.

### Customers

- Registered customers and currently onboarding customers are distinct.
- New customers are period activity; registered/onboarding counts are current snapshots.
- Registration trend, registered vs onboarding breakdown, tier request status and channel.
- Customer table is limited to reporting fields and masked where appropriate.

### Tier upgrade requests

- Total, approved, declined and pending review.
- Requests over time, by status and originating channel.
- Read-only request table; no approval or decline actions.

### Accounts

- The dedicated `/reports/accounts` page uses exactly three top KPIs: Total Accounts, Active Accounts and Inactive Accounts.
- All account figures on that overview are scoped to accounts created in the selected reporting period, so the reporting-period filter updates the KPIs, chart, status visual and records together.
- Six reconciled categories: Virtual Accounts, Savings Accounts, Current Accounts, Corporate Current Accounts, POS Static Accounts and Other Accounts.
- Each category shows total, active, inactive and percentage of the period total.
- A responsive vertical bar chart renders one bar per category with hover/focus tooltips for count, status split and share.
- A compact active-vs-inactive donut and legend shows counts and percentages.
- Category cards open detailed activity routes such as `/reports/accounts/savings`.
- Account balances, total account value and account-management actions are deliberately excluded.

#### Account category activity detail

Each of the six category routes contains:

- **Account overview:** current total, active and inactive account counts for the category. These are a current inventory snapshot and are not filtered by the reporting period.
- **Transaction activity:** total transactions, processed transaction volume and distinct accounts with activity for transactions linked to category accounts inside the selected period.
- **Activity breakdown:** count and processed volume by the transaction types present in the data. No unsupported transaction types are invented.
- **Activity trends:** a vertical daily bar chart with exact count and value tooltips, an accessible chart label and a visually hidden daily table.
- **Account records:** the current category account records, status and opening-channel filters, masked account numbers and the existing read-only detail dialog.
- A clear back link returns to the main Platform Overview.

Transaction activity is linked through the account numbers already present in the illustrative reporting records. Inventory metrics and period activity are labelled separately so they are not conflated.

Account category routes preserve consistent page structure, date filtering and navigation across all six categories.

#### Commission performance

The Accounts report includes a commission section derived from the existing illustrative transaction commission field:

- **Commission overview:** total commission, accounts with recorded commission and commission-bearing transaction count for the selected period.
- **Commission by category:** a vertical bar chart with one bar per account category, exact currency tooltips and contribution percentages.
- **Contribution by category:** the share of recorded commission for all six categories.
- **Commission trend:** a vertical bar chart with daily, weekly or monthly grouping based on the selected period length, plus exact value tooltips.
- **Top-performing accounts:** the five accounts with the highest recorded commission, ranked highest first.
- **Lowest-performing accounts:** the five accounts with the lowest recorded commission, ranked lowest first.
- **Category filter:** narrows both account rankings to one of the six categories.

Ranking is based on commission only. Balances, transaction volume and transaction value are never used as ranking substitutes. Accounts without recorded commission in the selected period are excluded from rankings, and the rankings are replaced by an explicit unavailable state when no account-level commission exists.

The illustrative commission field reuses the same commission treatment already present in the Transaction Reports prototype: commission-bearing successful mobile airtime, data and bill-payment transactions. No new commission rate, calculation rule or account attribution model is introduced.

### Dedicated Commission Report

The `/reports/commissions` route is a consolidated commission reporting experience, separate from the Phase 3 account performance rankings.

- **Overview metrics:** all-time illustrative commission, commission in the selected period, highest-contributing account category, and period-over-period commission change where comparable data exists.
- **Commission by account category:** all six existing categories with amounts, contribution percentages, a vertical bar chart and exact-value tooltips.
- **Commission by channel:** only channels with recorded commission are listed. Channels without commission attribution are omitted rather than shown as zero.
- **Commission trend:** vertical bar chart with daily, weekly or monthly grouping based on range length, exact-value tooltips and a previous-period comparison indicator.
- **Commission records:** transaction reference, masked account reference, account category, channel, transaction type, transaction date and commission amount. Transaction value, revenue, fees and profit are not displayed.
- The report is reachable from the shared **Commission Report** tab and returns to Platform Overview through the shared tabs.

Commission remains a distinct measure. The report does not repeat the Phase 3 top/lowest account ranking interface.

### Mobile App Versions

The `/reports/mobile-app-versions` page is a dedicated mobile telemetry report:

- Total app users, latest-version users, outdated users and calculated latest-version adoption.
- Version distribution by platform and version with latest/outdated/unknown colours and click-to-filter.
- Android/iOS platform pie chart using the shared chart-left, legend-right layout.
- Cumulative latest-version adoption trend with exact counts and percentages.
- Platform-independent Android and iOS release information.
- Searchable, sortable, paginated customer table linked to `/customers/[customerId]`.
- Date, platform, version and status filters apply across the overview and table.

The customer profile route displays the **Mobile App & Device Information** section with version, build, platform, device, OS, last seen, last version update and version status. Missing version fields show **Unavailable**; no values are inferred. Transaction failure attribution by app version is not available in the current data model.

### Products

- Current snapshot only; the global date filter does not apply to product totals.
- Total, active, inactive and default product counts.
- Product type breakdown and configuration table using the labels in the brief: accounting code, stamp duty, CAMF, interest, default, custom name, negative balance, extra documents and legacy status.
- Product configuration is illustrative; the real CBA schema and labels remain unconfirmed.

## 6. Data and calculation integrity

- All data is local, deterministic and clearly labelled illustrative.
- Transaction value is not revenue.
- Customer counts and account counts are separate.
- Account reporting reconciles in both directions: active plus inactive equals total accounts, and the six category totals equal the same total.
- Account category activity uses transactions already linked to category account numbers; no account activity is fabricated.
- Commission rankings use commission only and never balances, transaction volume or transaction value.
- The dedicated Commission Report keeps commission distinct from transaction value, revenue, fees and profit.
- Commission channel attribution is shown only for channels with recorded commission; unsupported channels are omitted.
- Mobile app version adoption is calculated from the illustrative customer/app snapshot; Android and iOS releases are classified independently.
- App-version failure attribution is not modelled or displayed because the data does not support it.
- Accounts without recorded commission are excluded from rankings; unsupported rankings are hidden.
- Category inventory metrics are current snapshots, while transaction activity and commission respect the selected reporting period.
- Account balances and total account value are not modelled or displayed.
- Current inventory and period-created counts are separate.
- Registered and onboarding customers are separate.
- Teller Operations is not a sixth transaction channel.
- No currency conversion is applied; value totals are grouped by currency and comparisons require the same single currency.
- Success-rate and failure-rate changes use percentage points; failure-rate increases are styled as negative.
- Zero previous values show “No baseline” rather than a percentage.
- No failure reasons, status mappings beyond the illustrative model, financial models or operational actions are invented.

## 7. Architecture

```text
src/features/reporting/
├── adapters/
│   ├── mock-reporting-adapter.ts   Illustrative snapshot
│   └── index.ts                    Integration binding
├── components/
│   ├── dashboard/                  Dashboard view
│   ├── detail/                     Transaction overview, channel and category detail
│   └── shared/                     Filters, metrics, charts, comparison, tables
├── config/categories.ts            Channels, categories, confirmed categories
├── lib/analytics.ts                Aggregation and failure selectors
├── lib/comparison-metrics.ts       Shared comparison metric builders
├── lib/format.ts                   Currency/date formatting
├── lib/period.ts                   Previous-period maths and validation
└── types.ts                        Reporting domain contracts
```

The adapter is the replacement point for a confirmed reporting service. The UI consumes one snapshot shape; no endpoint or schema is assumed.

## 8. Mock data

- 90 days of activity, so the previous 30-day period has a real baseline.
- Approximately 1,170 transactions across five channels.
- 144 customers, 264 accounts, 12 products, 84 disputes and 58 tier upgrade requests.
- The 264 accounts split into 48 Virtual, 64 Savings, 56 Current, 36 Corporate Current, 32 POS Static and 28 Other accounts. Active/inactive totals are derived from the same records.
- Commission is recorded only on successful mobile airtime, data and bill-payment transactions using the illustrative commission treatment already present in the Transaction Reports prototype. Other transaction types have no commission field.
- Commission is attributed to accounts through the existing account number on each reporting transaction. No balance-based or volume-based commission attribution is used.
- NGN only.
- Transaction failure reasons are not present.
- Dispute and tier-request statuses are illustrative.
- No terminal, merchant, teller or branch identifiers are present, so those breakdowns are unavailable.

## 9. Tests

`e2e/reporting-dashboard.spec.ts` covers the shared Reports tabs, dashboard sections, clickable metrics/channels, global date filtering, channel detail and failure analysis, mobile category scoping, non-mobile category unavailability, dispute filter preservation, customer/account/tier pages, the six-category Accounts report and reconciliation, account category drill-downs, category inventory versus period activity, activity trends and type breakdowns, commission overview, commission category and trend charts, commission-only account rankings, ranking category filters, the unsupported-ranking state, the dedicated Commission Report, all-time versus period commission, channel attribution, commission records and empty-period handling, mobile app version KPIs, version and platform charts, adoption trend, version filtering, unknown versions, customer profile navigation and customer app/device fields, product snapshot, teller operations, dark theme and 320px containment.

**128 tests total** across the application.

## 10. QA and business definitions needed

1. Confirm whether the central dashboard should become a dedicated sidebar group child in addition to the existing Reports links; Platform Overview is currently the default landing view and first child under Reports.
2. Confirm the official dispute status model and whether “pending” is distinct from “open”.
3. Confirm tier request statuses, approval rules and originating-channel values.
4. Confirm customer registration/onboarding definitions and which fields may be exposed.
5. Confirm the six account categories, active/inactive status definitions, product relationship and which account fields may be reported.
6. Confirm the real product configuration schema and labels.
7. Confirm whether POS, API/BaaS and USSD have confirmed transaction categories.
8. Confirm failure-reason and error-code fields.
9. Confirm teller/branch identifiers and whether they may be reported.
10. Confirm whether transaction value, success rate and failure rate definitions differ by channel.
11. Confirm historical retention for period comparisons.
12. Confirm permissions for customer, account, product and dispute reporting.
13. Confirm the production commission rate, calculation basis, settlement rule and account-level attribution before replacing the illustrative commission fixtures.
14. Confirm the mobile-to-backend app/device telemetry contract, per-platform release feed, retention and permission rules before using production app-version data.

## 11. Known limitations

- No operational detail pages exist for disputes, accounts, products, customers or tier requests in the current frontend; record dialogs are reporting-only. Account category activity reports are reporting views, not account-management pages.
- Commission figures are illustrative fixtures. No confirmed production commission rate, settlement rule or account-level attribution model exists in the prototype.
- Commission channel attribution currently exists only for the mobile commission-bearing transaction types.
- Mobile app version/device telemetry and release information are illustrative fixtures; no mobile-to-backend contract exists yet.
- App-version transaction failure attribution is not modelled and is not displayed.
- No teller/branch/terminal identifiers exist in the data model.
- Failure reasons are unavailable.
- Product configuration is illustrative and not sourced from an existing CBA product screen.
- Platform Overview is the first Reports sidebar entry; the sidebar hierarchy was otherwise preserved.
- All data is client-side and illustrative.
