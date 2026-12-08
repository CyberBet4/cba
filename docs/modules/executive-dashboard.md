# Executive Dashboard — module notes

**Route:** `/overview`

**Status:** Frontend-only prototype using clearly labelled illustrative reporting data from the existing reporting and transaction-report adapters. No new backend contract, schema or operational workflow is introduced.

## 1. Purpose

The dashboard is a management cockpit, not a miniature Reports module. It answers:

- How much platform activity occurred in the selected period?
- Are transactions performing well?
- How large are the customer and account inventories?
- Are mobile app versions being adopted?
- Are there outstanding disputes?

Detailed breakdowns remain in the existing Reports tabs.

## 2. Header and period control

- Title: **Dashboard**
- Description: **Platform-wide performance overview**
- The reporting-period control is a compact button in the page-header actions.
- The button shows the selected start and end date and opens a two-month range calendar.
- Presets: Today, Last 7 days, Last 30 days and Last 90 days.
- The selected range updates period-based transactions, commissions, channel performance, customer registrations, account creation, disputes and mobile app activity.
- Customer and account totals remain current inventory snapshots; new/created counts are period activity.

## 3. Sections

1. **Platform KPIs** — six compact cards: total transactions, successful transactions, total transaction value, total customers, total accounts and total commissions.
2. **Transaction performance** — transaction activity vertical bar chart and transaction-status pie chart with matching card heights.
3. **Channel performance** — Mobile Banking, BAAS, POS and Physical Bank success rates, counts and processed values using the existing success-rate thresholds.
4. **Customer overview** — Registered vs onboarding pie chart.
5. **Account overview** — total, active and inactive account inventory.
6. **Dispute resolution** — total, open, resolved and resolution rate.

Financial Summary, Platform Alerts and Mobile App Adoption are not part of the current dashboard surface. Mobile App Versions remains available from the Reports tabs.

## 4. Data sources

- Transaction counts, successful transactions, transaction value, commissions, channel performance and dispute status use the existing transaction-report dataset.
- Customer, account and app-version inventory use the existing reporting snapshot.
- `computeOverview`, `computeSourceMetrics`, `aggregateFinancials`, `computeAccountSummary`, `computeCustomerSummary`, `computeDisputeSummary` and `computeMobileAppVersionSummary` remain the shared calculations.
- No duplicate business logic or new metrics are introduced.

## 5. Charts and responsive behaviour

- Transaction activity uses vertical bars with daily/weekly/monthly grouping based on range length.
- Transaction status and customer overview use the shared chart-left/legend-right pie layout.
- All cards use existing spacing, borders, typography, status colours and tooltip behaviour.
- The dashboard stacks cleanly at tablet and 320px widths.

## 6. Tests

`e2e/executive-dashboard.spec.ts` covers the six KPIs, transaction/status height alignment, channel performance, customer pie, account and dispute widgets, removed-widget absence, the header range button, two-month calendar, equal preset sizing, light-yellow range selection, date-driven KPI updates and 320px containment.
