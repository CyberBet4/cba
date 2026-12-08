# Mobile App Versions — module notes

**Status:** Frontend-only prototype using clearly labelled illustrative mobile-app telemetry. No live release feed, device feed, backend endpoint or mobile-app change is implemented.

**Routes**

| Route | Purpose |
| --- | --- |
| `/reports/mobile-app-versions` | Mobile app version overview, platform distribution, adoption trend and customer list |
| `/customers/[customerId]` | Reporting-focused customer profile containing the **Mobile App & Device Information** section |

> The existing `/customers` route remains a customer-management placeholder. There was no pre-existing customer profile view in this frontend prototype, so `/customers/[customerId]` is the canonical reporting-focused profile route used by this feature. It reuses the existing reporting snapshot rather than creating a parallel customer store.

## 1. Navigation

- **Mobile App Versions** is a shared Reports tab alongside Platform Overview, Transaction Reports and Commission Report.
- The sidebar structure is unchanged.
- Customer rows in the version report open the customer profile route.

## 2. Overview

The report contains:

- **Total App Users:** customers with recorded app/device information and app activity inside the selected period.
- **Latest Version Users:** users on their platform's latest illustrative release.
- **Outdated Version Users:** users on an older recognised release.
- **Latest Version Adoption:** latest users ÷ total filtered app users, calculated from the dataset.
- **Version distribution:** vertical bars by platform and version; latest, outdated and unknown statuses use distinct colours; selecting a bar filters the customer list.
- **Platform distribution:** Android/iOS pie chart using the shared chart-left, legend-right layout.
- **Adoption trend:** cumulative latest-version users by last recorded version update, with adoption percentage in tooltips.
- **Release information:** latest Android and iOS releases are tracked independently.
- **Customer table:** app/device fields with search, sorting, pagination and profile navigation.

## 3. Filters

- Reporting date range.
- Platform.
- App version.
- Version status.
- Version-chart selection.
- Table search by customer name, customer ID or masked/full phone value.

Date, platform, version and status filters update the KPI cards, platform chart, adoption trend and customer table together. The version chart remains a comparison of available versions after platform/status filters, with the selected version highlighted.

## 4. Version status

- **Latest:** installed version equals the latest release for the customer's platform.
- **Outdated:** installed version is an older release in that platform's illustrative release list.
- **Unknown:** version is missing or not recognised.

Android and iOS releases are separate. A version that is latest on Android may be outdated on iOS.

## 5. Customer profile integration

`/customers/[customerId]` displays:

- Customer identity and masked phone number.
- App version.
- Build number.
- Platform.
- Device model.
- OS version.
- Last seen.
- Last version update.
- Latest/outdated/unknown status.

Missing version, build or update values display as **Unavailable**. No values are inferred. If no mobile app record exists, the card shows an explicit unavailable state.

## 6. Version troubleshooting

The selected-version panel shows users, latest/outdated/unknown counts and notes that transaction failure attribution by app version is unavailable in the current data model. No fake failure relationship is displayed.

## 7. Data model

The reporting snapshot customer record now includes optional:

```ts
phone?: string;
mobileApp?: {
  platform: "android" | "ios";
  version: string | null;
  buildNumber: string | null;
  deviceModel: string;
  osVersion: string;
  lastSeenAt: string;
  lastVersionUpdateAt: string | null;
};
```

The release feed is illustrative configuration in `src/features/reporting/config/mobile-app.ts`.

## 8. Mock data

- 144 existing illustrative customers.
- Android and iOS records are assigned deterministically.
- Customers rotate across four illustrative releases per platform.
- Some customers have app/device activity but no recorded version, producing unknown status.
- Release versions, build numbers and dates are illustrative fixtures.
- No new customer records are created.

## 9. Missing backend/mobile requirements

The CBA will need a confirmed mobile-to-backend telemetry contract before this can use production data:

1. Customer identifier.
2. App version.
3. Build number.
4. Platform.
5. Device model.
6. OS version.
7. Last-seen timestamp.
8. Last version-update timestamp.
9. Per-platform release feed with latest version/build/release date.
10. Privacy, retention and permission rules for device telemetry.

The current frontend does not assume any endpoint or payload shape.

## 10. Tests

Coverage includes the Reports tab, KPI reconciliation, version filtering, platform pie, adoption trend, customer search, unknown versions, customer profile navigation and 320px layout.
