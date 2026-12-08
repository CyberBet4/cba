# Transaction Reports — module notes

**Status:** Prototype implemented with illustrative data. Not connected to CBA, BaaS, Mobile Banking, POS or branch systems. Access rules remain pending QA validation.

**Routes**

| Route | Purpose |
| --- | --- |
| `/reports/transactions` | Consolidated overview and four clickable source widgets |
| `/reports/transactions/baas` | BaaS source report |
| `/reports/transactions/mobile-banking` | Mobile Banking source report |
| `/reports/transactions/pos` | POS source report |
| `/reports/transactions/physical-bank` | Physical Bank source report |

The four source routes are frontend views, not backend endpoints.

## 1. Purpose and scope

The module provides a consolidated, filterable view of transactions across four independent sources, plus a consistent detail view per source with trends, status distribution, source-specific breakdowns, financial performance and transaction records.

In scope:

- Source-separated reporting for BaaS, Mobile Banking, POS and Physical Banking.
- A shared source-detail structure driven by configuration rather than four duplicated pages.
- Counts, values and status outcomes for every source.
- Confirmed service analytics for Mobile Banking.
- Illustrative source-specific activity types for BaaS, POS and Physical Banking, clearly labelled as non-production fixtures.
- Hourly activity across the 24-hour clock with a transaction-type drill-down for a selected hour.
- Transaction-type analysis for every source, using only the types present in the filtered data.
- Illustrative failure response codes and returned messages where the source fixtures provide them.
- Financial measures that remain distinct from transaction value.
- Date filtering, overview drill-down, table search/status/service filters and CSV export.

Out of scope (deliberately not invented):

- Refunds, reversals, retries, settlement, reconciliation or ledger postings.
- POS terminal identifiers/merchant data, branch identifiers or branch-level performance.
- Real API contracts, response schemas, sync rules or authentication.
- Revenue-recognition rules, provider contracts, fee schedules or margin policy.
- Currency conversion between currencies.

## 2. Sources

| Source | ID | Route | Service model |
| --- | --- | --- | --- |
| BaaS | `baas` | `/reports/transactions/baas` | Illustrative activity types; production categories pending |
| Mobile Banking | `mobile-banking` | `/reports/transactions/mobile-banking` | Confirmed service categories |
| POS | `pos` | `/reports/transactions/pos` | Illustrative activity types; production categories pending |
| Physical Banking | `physical-bank` | `/reports/transactions/physical-bank` | Illustrative activity types; production categories pending |

All four remain independently attributable in metrics, charts, tables, detail views and CSV export. Source identity is retained on every transaction.

`TRANSACTION_SOURCES` in `src/features/transaction-reports/config/sources.ts` is the extension point. Adding a source may require a `TransactionSourceId` union entry, a source config, an icon mapping, a detail config entry, a reference prefix and fixtures, but not a new page implementation.

## 3. Overview and channel sections

The overview now leads with four prominent KPIs:

1. Total Transactions.
2. Successful Transactions.
3. Total Transaction Value (original currency; not revenue or profit).
4. Disputed Transactions.

Failed and pending counts are intentionally not in the top KPI row. They live in the channel sections and supporting status analytics. Disputed amount remains a channel-level supporting measure, not a top KPI.

The four channels — BAAS, Mobile Banking, POS and Physical Bank — each have a distinct clickable section showing volume, value, successful/pending/failed counts, disputed transaction count and disputed amount. Clicking a channel preserves the active date range and opens its source detail view.

Below the channel sections, a full-width grouped bar chart shows daily transaction volume by channel, with side-by-side bars per source. Bars expose custom hover/focus tooltips with the date, channel and exact value. It replaces the previous line/stacked charts and responds to the page filters. Supporting analytics include a status pie chart, period comparison and a lower-priority failure summary. The source volume/value bars were also removed with the source comparison section. The separate source comparison table was removed from the overview. The status pie tooltip lists the count for each channel plus the overall status count and percentage; it follows the active source filter.

### Hourly activity

The overview includes an Hourly Transaction Activity section driven by the same date and source filters:

- Twenty-four vertical bars show transaction counts by hour.
- Peak and lowest active hours are summarised above the chart.
- Hovering a bar shows the exact count plus the leading transaction types for that hour.
- Selecting a bar highlights it and opens a full type breakdown for that hour.
- Only transaction types present in the filtered data are shown. Source filters narrow the type list automatically.

Dispute counts and amounts are illustrative fixtures attached to filtered transactions. Disputes carry an illustrative open/resolved reporting status only; no resolution process or operational action is modelled.

The page includes a Dispute Resolution Analysis section: total/open/resolved disputes, resolution rate, open/resolved status pie, channel-level counts, and a grouped open/resolved trend bar chart. Trend tooltips break each status down by BAAS, Mobile Banking, POS and Physical Bank and reconcile to the bar total. Source/date filters apply throughout. The consolidated transaction table, CSV export and Pending Discovery section were removed from this overview; transaction records and export remain available on source detail pages.

## 4. Shared source detail view

All four routes use `SourceDetailView` with source-specific configuration from `config/source-details.ts`. The shared structure is:

1. Back link to the overview (carrying the active date range).
2. Page header with the selected source name, description, illustrative-data badge, pending-discovery badge where applicable and an **Export period** action.
3. Reporting-period filter (from/to dates, Apply, Reset).
4. Four summary metric cards.
5. Vertical-bar transaction trends with a Volume/Value switch and custom tooltips, plus a pie-chart status breakdown with tooltips and a clickable legend.
6. Transaction-type analysis with a vertical count chart and a compact count/value/success/failed table.
7. Source-specific Mobile Banking service contribution and service analysis where confirmed.
8. Financial performance only where confirmed financial data exists.
9. Failure analysis with summary metrics, vertical failure trends, response codes and failure-by-type breakdown.
10. Transaction records with table filters, sorting, pagination, details and filtered export.

Sections with no supporting data are omitted entirely rather than rendered as empty or unavailable cards. This is evaluated per source and per filtered period:

- Transaction Type Analysis appears only when the filtered source has supported activity types.
- Mobile Banking service contribution appears only for Mobile Banking.
- Financial Performance appears only when at least one confirmed financial measure exists in the filtered data.
- Failure Response Codes appear only when failed records carry an illustrative response code.
- Failure by Transaction Type appears only when the filtered source has supported types with failure records.
- Confirmed categories/values that are genuinely zero still render; only missing data models or unavailable values cause omission.

### Summary metrics

| Metric | Definition | Availability |
| --- | --- | --- |
| Total transaction value | Amount processed across all statuses | Always for the source/period |
| Total transaction volume | Number of transactions | Always for the source/period |
| Success rate | Successful ÷ filtered transactions | Always for the source/period; KPI card includes a red/yellow/green progress bar |
| Revenue | Confirmed service revenue | Only where financial data exists |

Revenue shows “Unavailable” in the summary for BaaS, POS and Physical Banking; the separate Financial Performance section is omitted for those sources. Period comparison uses the immediately preceding equivalent period.

### Trends and status

- Volume mode plots daily transaction counts.
- Value mode plots daily transaction value in a single currency; the switch is disabled if multiple currencies are present.
- Dates are grouped daily up to 45 days, weekly up to 120 days and monthly beyond that.
- Each point exposes date, count and value in its tooltip; the chart also includes an accessible summary and a visually hidden daily data table.
- Status breakdown uses a pie chart with only the modelled statuses (Successful, Pending, Failed). **Reversed is not modelled and is not shown.**
- Status and dispute pies use the shared chart-left, legend-right layout on desktop and stack on narrow screens; the same layout is used across reporting widgets.
- Selecting a status in the detail view filters the transaction table; selecting it again clears the filter.

### Source-specific breakdown

**Mobile Banking** uses confirmed services only:

- Airtime, Data, Bill Payments, Transfers and Other Services.
- Volume and value contribution bars.
- Service-level value, success/failure rate, revenue, commissions, fees, direct cost and gross profit where confirmed.
- Each success rate has a compact progress bar: red below 50%, yellow 50–69%, green 70% and above. No grey category is used.
- “View” on a service filters the transaction table to that service.

**BaaS, POS and Physical Banking** use illustrative activity types:

- BaaS: Interbank Transfer and BaaS Collection.
- POS: POS Withdrawal and POS Purchase.
- Physical Bank: Cash Withdrawal, Cash Deposit and Interbank Transfer.
- These are clearly labelled fixtures, not confirmed production categories. Terminal, merchant and branch identifiers remain unavailable.
- Transaction-type analysis shows count, value, success rate and failed count only for types present in the filtered source and period.

No production BaaS, POS or Physical Banking service taxonomy, terminal, branch, fee, revenue or cost is invented.

### Financial performance

| Measure | Definition | Notes |
| --- | --- | --- |
| Revenue | Money received from transfers, loans and BAAS system activities | Transfer and BAAS fixtures; loans not present in mock data |
| Commissions | Income from airtime, data and bill payment services | Mobile Banking fixtures |
| Fees | Transaction fees on transfers | Reported separately; excluded from profit |
| Direct costs | Third-party provider costs for airtime, data and bill payments | Mobile Banking fixtures |
| Gross profit | Revenue + commissions − direct costs | Not net profit |
| Gross margin | Gross profit ÷ total income (revenue + commissions) × 100 | Per currency, only where income and profit exist |

The margin denominator is explicitly labelled “total income” because commissions are a separate income line. No arbitrary percentages or assumptions are used. Financial values only appear for successful transactions where the prototype models a confirmed figure. Revenue is present for transfers and BAAS; commissions for airtime, data and bill payments; fees for transfers; provider costs for airtime, data and bill payments. POS and Physical Banking financials remain unavailable.

### Transaction records

- Source-scoped, date-filtered records only.
- Search across source reference, internal ID, customer name/ID and account number.
- Status and service filters; Mobile Banking is the only source with confirmed service options.
- Sorting on reference, date, amount and status.
- Pagination (10 rows per page).
- Row action opens the existing read-only details dialog, including source reference, internal ID, source metadata and confirmed financial fields.
- CSV export includes the filtered table records.
- Source references are unique within a source only; the table states this explicitly.

## 5. Period-over-period comparison

The overview and every source detail compare the selected period with the equivalent immediately preceding period (for example, 1–30 November against 2–31 October).

- **Overview:** a comparison card per source shows current and previous value, volume, success rate and revenue, with a percentage or percentage-point change.
- **Source detail:** four comparison cards show current value, previous value, change and the previous-period label.
- **Success rate:** always displayed as a percentage-point difference (`+3.0 pp`), never as ordinary percentage growth.
- **Value/volume/revenue:** percentage change is `(current − previous) ÷ previous × 100`.
- **Zero previous values:** no percentage is shown; the UI displays “No baseline”.
- **Revenue:** comparison is shown only when both periods contain confirmed revenue in the same single currency. Unavailable revenue shows “Unavailable”; no conversion or assumption is applied.
- **Direction:** higher is better for value, volume, success rate and revenue. Failure-rate comparisons invert the sentiment so an increase is negative.
- **Date changes:** both overview and detail re-fetch current and previous periods and update all comparison values together.

## 6. Failure analysis

Each source detail includes a failure section after the status breakdown and before the transaction records.

### Failure summary

| Metric | Definition |
| --- | --- |
| Failed transactions | Transactions with status `failed` |
| Failure rate | Failed ÷ finalised transactions (successful + failed) × 100 |
| Failed transaction value | Sum of failed transaction amounts |
| Failure-rate change | Current failure rate − previous failure rate, in percentage points |

Pending transactions are excluded from the failure-rate denominator because they are not final outcomes. The UI states this explicitly. A higher failure rate is treated as negative.

### Failure response codes

The prototype now attaches clearly labelled illustrative response codes and messages to failed fixtures:

- Response code.
- Returned response message.
- Number of affected failed transactions.
- Percentage of total failed transactions.
- Contributing channel(s).

The section appears only when failed records carry a response code. Codes and messages are fixture values, not a confirmed production taxonomy, and no failure-resolution action is available.

The older metadata-only failure-reason path remains available but is not populated by the current fixtures, so a separate reasons card is not shown alongside response codes.

### Failure trends and types

- Failure trends use vertical bars with failed volume, failure rate and failed value modes, custom hover/focus tooltips, accessible summary and hidden data table.
- Hover tooltips include the contributing channel counts for the selected period.
- Failure-by-type analysis uses only transaction types present in the filtered source and period, with failed count, failure rate and failed value.
- Mobile Banking failed-type actions still filter the transaction table to that service and status `failed`.
- BaaS, POS and Physical Banking failure-by-type rows are informational because their table service filters remain Mobile-only.
- “View failed transactions” filters the source table to failed records.
- Failure records retain source attribution and use the same read-only details dialog. No retry, reversal, refund or modification action exists.

## 7. Data model

`src/features/transaction-reports/types.ts`

```ts
interface TransactionRecord {
  id: string;                       // Internal CBA identifier
  sourceId: TransactionSourceId;    // baas | mobile-banking | pos | physical-bank
  serviceId: TransactionServiceId;  // confirmed service or "unclassified"
  sourceReference: string;          // Reference from the originating system
  timestamp: string;                // ISO 8601
  type: string;                     // Source activity type label
  accountNumber: string;
  customerId: string;
  customerName: string;
  description: string;
  amount: { minor: number; currency: string };
  status: "successful" | "pending" | "failed";
  financials?: {
    revenueMinor?: number;
    commissionMinor?: number;
    feeMinor?: number;
    providerCostMinor?: number;
  };
  failure?: {
    code: string;                   // Illustrative response code
    message: string;                // Illustrative returned message
  };
  metadata: Record<string, string>;
  dispute?: {
    disputed: boolean; // illustrative marker only
    status?: "open" | "resolved"; // illustrative reporting status only
  };
}
```

Amounts are integer minor units (kobo for NGN). `financials` is optional per field: absence means unavailable, not zero. `failure` is present only on failed fixture records and is not a production response-code contract. The older metadata-only failure-reason extraction remains in `lib/failure.ts` but is not populated by the current fixtures.

## 8. Filtering, state and export

- Detail date changes update the summary, financial performance, trends, hourly activity, status breakdown, type analysis, failure analysis and records together.
- Table filters apply to the transaction records and that table's export only; the summary remains scoped to the source and date range.
- Overview filters apply to every overview section, including hourly activity, and toggle the source scope without a full page reload.
- Date ranges are validated (start ≤ end, maximum 366 days). Invalid query-string ranges fall back to the default period.
- Back navigation and source-widget links carry `from`/`to`, so the date range is preserved where practical.
- Loading uses skeletons; empty periods and empty table filters have explicit states; adapter failures show a retryable alert.
- No retry/reverse/modify transaction actions exist. This is a reporting interface.

## 9. Adapter boundary

```text
Overview / SourceDetailView
  ├─ pure selectors (lib/analytics.ts)
  │    ├─ computeOverview
  │    ├─ computeSourceMetrics
  │    ├─ computeMobileServiceMetrics
  │    ├─ computeTransactionTypeMetrics
  │    ├─ computeHourlyActivity
  │    ├─ computeStatusDistribution
  │    ├─ computeDailyActivity
  │    ├─ computeDailyFailureActivity
  │    ├─ aggregateFailureCodes
  │    ├─ aggregateFinancials
  │    └─ computeGrossMarginRates
  └─ transactionReportsAdapter.getReport(filters)
       └─ adapters/index.ts → mockTransactionReportsAdapter
```

`src/features/transaction-reports/adapters/index.ts` is the single production binding. A real adapter must:

- Fetch records from a confirmed source contract.
- Map each source's payload into `TransactionRecord` without merging sources.
- Preserve source reference, internal ID, timestamp, amount and currency, status, account/customer identifiers and source metadata.
- Return only financial fields the business can confirm.
- Define whether sorting/pagination/export are server-side; the prototype performs them client-side.
- Map failures to an explicit error state; the UI does not invent fallback data.

No API endpoint or schema is assumed.

## 10. Mock data

`src/features/transaction-reports/adapters/mock-transaction-reports-adapter.ts`

- 540 deterministic records across 90 days: 135 per source.
- Variable daily volume, including a lower-volume older period, so previous-period comparisons have real movement.
- Source-specific illustrative activity types: Mobile Banking uses its five services; BaaS uses Interbank Transfer and BaaS Collection; POS uses POS Withdrawal and POS Purchase; Physical Bank uses Cash Withdrawal, Cash Deposit and Interbank Transfer.
- Failed transactions carry a deterministic illustrative response code and returned message from a small fixture catalogue. These are not production codes or provider mappings.
- A small illustrative subset of transactions carries a dispute marker and an illustrative open/resolved reporting status. Disputed amount is the sum of those transaction amounts. No operational resolution model is implied.
- NGN only.
- Deterministic status mix (~70% successful, 20% pending, 10% failed) that is not correlated with service assignment, so service success/failure rates vary.
- Mobile Banking services rotate across the five confirmed services.
- Successful transfers and BAAS transactions receive illustrative revenue; Mobile Banking airtime/data/bill payments receive illustrative commissions and provider costs; transfers receive a fee. Loans are not present in the mock data.
- Every surface labels the data as illustrative.
- `ERR-REPORT` remains a deliberate adapter failure hook for the overview error state. It is a prototype QA hook, not business logic.

## 11. UI composition

```text
src/app/(platform)/reports/transactions/page.tsx              Overview route
src/app/(platform)/reports/transactions/[source]/page.tsx     Shared source detail route
src/features/transaction-reports/
├── adapters/                  Mock adapter + public binding
├── components/
│   ├── transaction-reports-view.tsx     Overview orchestration
│   ├── source-report-widgets.tsx        Four clickable source cards
│   ├── source-comparison-table.tsx      Source totals + overview drill-down
│   ├── mobile-banking-services.tsx      Service table (shared)
│   ├── pending-source-panels.tsx        Overview pending-discovery cards
│   ├── source-detail/
│   │   ├── source-detail-view.tsx
│   │   ├── source-detail-filters.tsx
│   │   ├── source-summary-metrics.tsx
│   │   ├── source-trend-chart.tsx
│   │   ├── mobile-service-contribution.tsx
│   │   ├── pending-source-breakdown.tsx
│   │   ├── source-financial-performance.tsx
│   │   ├── source-transactions-table.tsx
│   │   └── source-detail-skeleton.tsx
│   ├── analytics/                       Overview charts
│   ├── report-comparison/
│   │   ├── change-indicator.tsx
│   │   ├── comparison-metric-card.tsx
│   │   ├── source-period-comparison.tsx       Overview comparison
│   │   ├── source-detail-period-comparison.tsx Detail comparison
│   │   └── failure-summary.tsx                Overview failure summary
│   ├── failure/
│   │   ├── failure-analysis.tsx
│   │   ├── failure-summary-metrics.tsx
│   │   ├── failure-reasons.tsx
│   │   ├── failure-trend-chart.tsx
│   │   └── failure-by-type.tsx
│   ├── report-filters.tsx               Overview filters
│   ├── transactions-table.tsx           Consolidated table
│   ├── sortable-table-head.tsx          Shared sortable header
│   ├── table-pagination.tsx             Shared pagination
│   └── transaction-details-dialog.tsx   Read-only inspector
├── config/sources.ts          Sources, services, statuses
├── config/source-details.ts   Per-source detail copy/capabilities
├── lib/analytics.ts           Pure selectors including failure summaries
├── lib/comparison.ts          Period maths, % and pp changes, currency guards
├── lib/failure.ts             Metadata-only failure-reason extraction
├── lib/export.ts              CSV generation/download
├── lib/filters.ts             Date validation/query sanitising
├── lib/format.ts              Currency, dates, masking, defaults
└── types.ts                   Domain contracts
```

## 12. Accessibility and responsive behaviour

- Source widgets are real links with explicit accessible names.
- Detail back navigation is a labelled link; breadcrumbs include Transaction Reports.
- Tables use header cells, captions and `aria-sort`; wide tables scroll inside their cards.
- Status breakdown filters are buttons with `aria-pressed`.
- Trend mode switch is a labelled button group with `aria-pressed`.
- The details dialog is a labelled Radix Dialog with focus management and Escape close.
- Charts expose accessible names and hidden data tables.
- Loading uses `aria-busy` and a live status; errors use `role="alert"`.
- All colours use theme tokens; light/dark and 320px layouts are tested.

## 13. Tests

- `e2e/transaction-reports.spec.ts` — overview reconciliation, hourly activity and selected-hour type drill-down, filters, service separation, financial availability/profit, drill-down, export, validation, sorting, pagination, details, dark theme, 320px.
- `e2e/source-detail-reports.spec.ts` — four clickable widgets, all source routes, source-scoped supported transaction types, date preservation, service/status filtering, date validation, trend switch, empty state, detail export, dark theme, 320px.
- `e2e/report-comparisons-failures.spec.ts` — overview/detail comparison formulas, date adaptation, zero baseline, failure metrics/rates, response codes, failure-by-type availability, failure trend channel tooltips and modes, overview failure summary.
- **128 tests total** across the application.

## 14. QA questions and assumptions

### Sources and categories

1. Confirm official source names/codes: BaaS/BAAS, Mobile Banking, POS, Physical Banking.
2. Confirm BaaS activities, reference formats, fee/revenue model and operational metrics.
3. Confirm POS activity categories, terminal identifiers, merchant/location data and terminal-level reporting.
4. Confirm Physical Banking branch identifiers and branch-level performance.
5. Confirm whether “Other Services” is a real Mobile Banking category and what it contains.
6. Confirm that Mobile Banking services cannot occur under other sources.

### Financials

7. Confirm definitions of revenue, commission, fee, direct cost, gross profit and gross margin.
8. Confirm whether commissions count as revenue for margin denominators.
9. Confirm status eligibility for each financial measure.
10. Confirm whether fees are revenue, pass-through or separate.
11. Confirm currency handling and whether any approved conversion rule exists.
12. Confirm whether transaction value should include pending/failed transactions (currently yes).

### Comparisons and failures

13. Confirm the previous-period definition, especially around month ends and partial days.
14. Confirm whether failure rate should use all transactions or finalised transactions only. The prototype uses finalised (successful + failed).
15. Confirm the production response-code taxonomy, returned messages, provider mapping and which codes may be exposed.
16. Confirm whether failure reasons should be exposed to all reporting roles.
17. Confirm whether prior-period comparisons require a minimum transaction threshold before display.
18. Confirm whether a source-specific status model exists; the prototype normalises all four sources to successful/pending/failed.
19. Confirm whether failed transaction value should be labelled as affected value or potential loss.

### Data and access

20. Confirm API contracts, identifiers, timestamp semantics and source metadata.
21. Confirm server-side pagination, sorting and export requirements.
22. Confirm record-level permissions and `/reports/transactions` access by role.
23. Confirm data-retention, masking and export restrictions.
24. Confirm whether exports require audit logging.
25. Confirm whether historical periods are retained long enough for comparisons.

### Product

26. Confirm the default reporting period (currently last 30 days).
27. Confirm expected trend grouping thresholds.
28. Confirm whether table filters should ever affect summary metrics (currently they do not).

## 15. Known limitations

- POS terminals/merchants and Physical Bank branches are not modelled; those sections are intentionally absent with unavailable-state copy.
- BaaS, POS and Physical Bank activity types are illustrative fixtures pending product discovery.
- Failure response codes and messages are illustrative fixtures, not a confirmed production taxonomy.
- The legacy metadata-only failure-reason path is not populated by the current fixtures.
- BaaS, POS and Physical Banking activity categories remain unconfirmed.
- Client-side filtering, sorting, pagination and export over the mock dataset.
- A single NGN currency; no FX conversion.
- No real permission enforcement.
- Filter state is preserved through navigation links but not local storage.
- Charts are dependency-free CSS/SVG.
