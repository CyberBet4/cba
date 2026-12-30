# Navigation and Application Shell

This document records the initial CBA navigation structure. It distinguishes what was observed in the existing staging application from the frontend information architecture proposed for this prototype.

## 1. Confirmed observations

The current CBA staging sidebar exposes:

| Observed category | Observed child |
| --- | --- |
| Customer Management | Customers |
| Reports | Transaction Report |
| Device Management | Devices |
| Accounting | Postings; Unaccounted Transactions |
| System | Branding |

The signed-in staff profile exposes:

- Staff name.
- Staff email address.
- Profile completion percentage.
- Total ticket count.
- Today's ticket count.
- Tabs: Tickets, Activity Logs, Loans.
- A profile editing action.

The staging account used for review **cannot access Customer Management or Transaction Reports** because of permission restrictions. This is treated as an observation, not a confirmed permission model. The Transaction Reports screen is implemented in this prototype with illustrative data; real route access remains pending QA.

## 2. Proposed frontend information architecture

The sidebar is grouped for this prototype without renaming or removing observed modules:

| Section | Entry | Route |
| --- | --- | --- |
| Workspace | Overview | `/overview` |
| Operations | Customer Management → Customers | `/customers` |
| Operations | Device Management → Devices | `/devices` |
| Financial Operations | Accounting → Postings | `/accounting/postings` |
| Financial Operations | Accounting → Unaccounted Transactions | `/accounting/unaccounted-transactions` |
| Insights | Reports → Platform Overview | `/reports` |
| Configuration | System → Branding | `/system/branding` |
| Account | Staff Profile | `/profile` (account menu) |
| Account | Edit Profile | `/profile/edit` (separate placeholder) |

### Proposed but unconfirmed routes

| Route | Status |
| --- | --- |
| `/reports` | Platform Overview reporting dashboard and default Reports landing view. Reachable from the shared **Platform Overview** tab on `/reports`, `/reports/transactions`, `/reports/commissions` and `/reports/mobile-app-versions`, and linked first under Reports in the sidebar. |
| `/reports/transactions` | Transaction Reports tab and secondary Reports sidebar link. |
| `/reports/transactions/overview` | Five-channel transaction overview. |
| `/reports/transactions/channels/[channel]` | Mobile, POS, API/BaaS, USSD and Teller channel reports. |
| `/reports/disputes` | Dispute reporting. |
| `/reports/customers` | Customer reporting. |
| `/reports/tier-upgrades` | Tier upgrade request reporting. |
| `/reports/accounts` | Account reporting. |
| `/reports/accounts/[category]` | Detailed account category activity reports for the six existing categories. |
| `/reports/commissions` | Dedicated commission reporting across categories, channels, trends and records. |
| `/reports/mobile-app-versions` | Mobile app version, platform adoption, release and customer-device reporting. |
| `/customers/[customerId]` | Reporting-focused customer profile containing mobile app/device information. |
| `/reports/products` | Product reporting snapshot. |
| `/reports/teller-operations` | Teller operation breakdown. |
| `/reports/transactions/baas` | Source detail route; opened from the BaaS overview widget, not a sidebar item. |
| `/reports/transactions/mobile-banking` | Source detail route; opened from the Mobile Banking overview widget, not a sidebar item. |
| `/reports/transactions/pos` | Source detail route; opened from the POS overview widget, not a sidebar item. |
| `/reports/transactions/physical-bank` | Source detail route; opened from the Physical Bank overview widget, not a sidebar item. |
| `/devices/models` | Route foundation created, but **not** placed in the sidebar because Device Models was not observed in the current navigation. |
| `/profile/edit` | Separate route created for the observed edit action; editing fields and permissions are unconfirmed. |
| `/dashboard` | Legacy prototype path, now redirects to `/overview`. |
| `/investments/fixed-deposit` | Investments navigation entry; structural placeholder only. |
| `/investments/savings-products` | Illustrative savings product catalogue management. |
| `/investments/savings-book` | Institution-wide customer savings subscription register. |

## 3. Staff profile placement

- The staff profile is accessed through the top-right account/avatar menu (`My Profile`).
- It is not placed as a permanent primary sidebar item, following the product preference to use the account menu.
- Sign Out is available in the same account menu.
- The sidebar describes only the module hierarchy; the staff account is not a customer and does not appear under Customer Management.

## 4. Sidebar behaviour

- Deep navy fixed surface with the official PayRep lockup and CBA identifier.
- Section labels distinguish grouping from items.
- Groups with children are disclosures (`aria-expanded`), with a chevron and an indented child list.
- Active routes receive a restrained light surface and a yellow accent; active parent groups remain open by default.
- Desktop: expanded by default and collapsible to an icon rail.
- Clicking a group while collapsed expands the sidebar and opens that group.
- Mobile (<768px): the sidebar becomes a left navigation drawer with focus management, Escape/overlay close and automatic close on navigation.
- Tablet: the persistent sidebar is available and collapsible.
- The collapsed state is local component state; it is not persisted across full reloads.

## 5. Top navigation

- Solid header: white in light mode and the corresponding dark surface in dark mode; fixed to the top of the content column while the page scrolls.
- Full width of the content area beside the sidebar, with content alignment and a 1px bottom border; the header adjusts when the sidebar collapses or expands and never overlaps it.
- Sidebar collapse/expand button on desktop.
- Navigation drawer button on mobile.
- Breadcrumbs derived from the navigation configuration on desktop; current page title on small screens.
- Notification bell with an unread indicator and compact dropdown panel.
- Account menu with staff avatar/name, My Profile, compact theme selection (Light / Dark / System) and Sign Out. There is no standalone theme switcher in the header.
- Chat is deliberately absent. It was observed in the existing application but has not been validated, so no chat interface or control is implemented.

### Notification centre

- Bell position: top-right, immediately before the account menu.
- The panel contains a heading, unread count, mark-all-as-read action, notification list and mock-data footer.
- Each mock item has a title, description, relative timestamp, category icon and read/unread state. Clicking an item marks it read; mark-all marks every item.
- Unread count and the bell indicator update immediately.
- Read state is held behind `NotificationAdapter` (list/markRead/markAllRead) and the mock adapter persists read IDs in local storage.
- No delivery channel, notification preference, full notification page or backend endpoint is assumed. There is no “View all” link.
- The mock fixtures are meta/prototype messages, not fabricated banking events, and are labelled as mock in the panel.

## 6. Permission behavior in this prototype

- All observed modules remain visible in navigation.
- No roles, permission keys, or route guards are invented.
- Customer Management shows a neutral placeholder explaining that access requirements and functionality are awaiting QA validation.
- Transaction Reports is implemented as an explicitly labelled illustrative prototype; real access and data contracts are still pending QA.
- The overview labels both modules “Access pending QA”. This is an observation of the staging account, not an authorization decision.
- No fake access-denied screen is shown.
- The navigation configuration is ready for a future permission-aware filter, but no filter is applied yet.

## 7. Placement of module content

All other module pages are structural foundations:

- Page title and description.
- Breadcrumb.
- Navigation active state.
- A clear “Module foundation only” state.
- No fabricated tables, forms, metrics, or workflows.

Transaction Reports is the exception: it is a functional, labelled prototype with illustrative transactions, analytics, filters, four source widgets and source detail routes. It does not connect to CBA systems, and its access rules remain unconfirmed. See [modules/transaction-reports.md](modules/transaction-reports.md).

The dashboard is the executive management cockpit. It summarises platform KPIs, transaction performance, channel performance, customer/account inventory, dispute resolution and mobile app adoption. Detailed analytics remain in the dedicated Reports tabs.

## 8. Mock profile data

The staff profile uses clearly labelled prototype values:

- Profile completion: 72%.
- Total tickets: 24.
- Today’s tickets: 3.

These are placeholders. Their calculation, date boundaries and data source are not known. Ticket, Activity Log and Loan tabs show empty states instead of fabricated records.

## 9. Assumptions requiring QA confirmation

1. Are the proposed section groupings acceptable, or must the sidebar mirror the existing ungrouped hierarchy?
2. Is “Transaction Report” singular in the official navigation, or “Transaction Reports”?
3. Does Device Models exist as a module and where does it live in navigation?
4. What roles/permissions govern Customer Management and Transaction Reports?
5. Should inaccessible modules be hidden, disabled, or shown with explanatory placeholders for real users?
6. What is the official profile completion calculation?
7. What is the definition and date boundary of “today’s tickets”?
8. Which profile fields are editable, by whom, and through what workflow?
9. What data should appear in the Tickets, Activity Logs and Loans tabs?
10. Is there any real notification feature to add to the top navigation?
11. What notification sources, unread semantics, read persistence, mark-all behavior and delivery preferences are expected?
12. Is a full notifications page required?
13. Does chat exist in the real application, and should it be added later? It is excluded for now.
14. Should Staff Profile appear in the sidebar as well as the account menu?
15. Should the sidebar collapse state persist across sessions?
16. Are the current route names a good fit for CBA, or should they align to existing staging URLs?
17. Does the existing staging application use the same sidebar grouping or a different information architecture?
18. Are there additional observed modules outside this account’s permissions?

## 10. Items intentionally not implemented

- Role or permission rules.
- Module tables, forms, workflows or API integration.
- Notification delivery, preferences, full notification page or API integration.
- Chat functionality.
- Profile editing fields.
- Ticket, activity or loan records.
- Additional speculative modules.
- A fake access-denied experience.
