# Product — PayRep CBA

## 1. What this is

**PayRep CBA** is PayRep's internal **Core Banking Application**: the working environment for authorized banking operations personnel.

This repository is an independent frontend development environment. It exists because the product team does not currently have access to the original CBA repository. Modules built here are handed to the existing CBA frontend developer for integration into the official codebase. The existing application and backend remain untouched.

The authentication module is complete for the frontend/mock scope. The current milestone is the **initial authenticated application foundation**: shell, navigation, overview and staff profile. Banking modules remain unverified and are represented as structural route foundations only.

## 2. Product identity

| Attribute | Value |
| --- | --- |
| Brand | PayRep |
| Application | CBA |
| Full name | Core Banking Application |
| Category | Internal core banking software |
| Audience | Authorized PayRep banking operations staff and administrators |
| Tone | Professional, precise, calm, operational |
| Theme | System default; Light and Dark manual options |
| Internal codename | Never shown in the UI |

The interface must always identify as PayRep CBA. The internal development codename is not user-facing content and must not appear in copy, metadata, screenshots, or test fixtures.

## 3. Problem and intent

Authentication is the entry point to high-trust operational work. The experience should do three things well:

1. Establish confidence immediately — this is a secure internal system, not a consumer app.
2. Let authorized staff get to work quickly with clear validation and feedback.
3. Provide a foundation that the CBA developer can integrate without re-architecting the UI.

The design is deliberately restrained. Banking operators need clarity and predictability more than personality.

## 4. Users

The primary user is an authorized internal banking operator signing in with staff credentials. Their context is a desktop-first work environment, often with a keyboard, password manager, and possibly multiple accounts or sessions.

Secondary users include administrators who manage access and support staff who help with account recovery. Administrator tooling is out of scope for this module.

The authentication UI must not assume consumer behaviours such as social login, personal email, or account self-registration. None of those are confirmed for CBA.

## 5. Scope

### In scope — current build

- Project and design foundation.
- Official PayRep logo and favicon integration.
- Light, dark, and system themes with a three-way preference control.
- Reusable authentication layout and form primitives.
- Sign-in screen with email, password, visibility toggle, validation, loading, error, and success states.
- Password recovery request and neutral confirmation.
- Token-gated password reset with an explicit, documented password policy.
- Google Authenticator two-factor verification with six-digit code entry.
- Mock authentication adapter with a clearly separated integration boundary.
- Authenticated application shell with sidebar, top navigation, breadcrumbs, account menu and responsive drawer.
- Notification centre in the top navigation with mock read/unread state, mark-all-as-read, keyboard/outside-click behavior and explicit prototype labelling.
- Overview landing page with navigation shortcuts and no fabricated operational metrics.
- Staff profile display with clearly labelled mock summary values and observed tabs.
- Transaction Reports prototype with source-separated analytics, four clickable source widgets, source detail views, filters, export and record inspection using clearly labelled illustrative data.
- Central reporting dashboard with six categories and drill-down pages for five transaction channels, disputes, customers, tier upgrades, accounts, products and teller operations using clearly labelled illustrative data.
- Route foundations for all observed modules, with honest pending-validation states.
- Playwright coverage for authentication, shell navigation, profile, themes, permissions placeholders, transaction reports and responsive layouts.

### Out of scope — current build

- Email reset-**code** verification (the current flow uses a recovery link).
- Real transaction-report data, provider integrations, revenue-recognition rules or currency conversion.
- Module data, tables, forms and workflows outside the illustrative Transaction Reports prototype.
- Verified role and permission rules.
- User administration, SSO, or account provisioning.
- Backup/alternative 2FA methods, trusted devices, or recovery codes.
- Real notification delivery, charts or banking metrics derived from real systems.
- Chat functionality, messaging workflows, notification delivery channels or notification preferences.
- A full notification management page or notification API integration.

## 6. Roadmap

| Phase | Theme | Status |
| --- | --- | --- |
| 1 | Authentication | Complete for frontend/mock scope |
| 2 | Application foundation (shell, sidebar, top navigation, breadcrumbs, page layouts, profile, notification panel) | In progress — initial shell and mock notification centre delivered; real notification API not verified |
| 3 | Banking modules prioritized after the CBA product audit | Not started |

Phase 3 modules must not be invented. They are defined by confirmed product requirements after the audit.

Within Phase 2:

- [x] Authenticated application shell
- [x] Sidebar information architecture and collapsible groups
- [x] Top navigation, breadcrumbs and account menu
- [x] Notification centre with mock data and read state
- [x] Overview landing page
- [x] Staff profile display and tabs
- [x] Transaction Reports analytics prototype (illustrative data)
- [x] Four source widgets and source detail views
- [x] Period-over-period comparison and failure analysis
- [x] Central reporting dashboard and category drill-downs
- [x] Module route foundations
- [x] Responsive sidebar/drawer behaviour
- [x] Light/dark/system theme verification
- [ ] Confirmed permissions and visible navigation for real roles
- [ ] Module data and workflows
- [ ] Real notification delivery/API and notification preferences
- [ ] Profile editing fields and permissions

## 7. Product requirements

### Authentication — functional

- Staff sign in with email and password.
- The Sign in action stays disabled until the email format is valid and the password has at least eight characters.
- Validation appears after interaction (blur), not as aggressive errors on untouched empty fields.
- Valid credentials that require a second factor transition to a dedicated verification view; no session is created before the TOTP code is verified.
- Six-digit authenticator codes support keyboard entry, paste/autofill, correction, and an explicit Verify fallback.
- Completing the sixth digit automatically verifies the code; the Verify button remains as a disabled-until-complete fallback and cannot double-submit.
- A small authenticator illustration sits above the verification heading without becoming a dominant graphic.
- Password visibility can be toggled without losing the value.
- Invalid submissions produce inline, specific feedback.
- Submission has an unmistakable loading state and prevents duplicates.
- A successful sign-in leads to the application workspace placeholder.
- Recovery requests always produce a neutral confirmation.
- Recovery links are validated before the reset form renders; expired and invalid states are explicit.
- Password updates are shown as successful only after the adapter confirms.
- Theme preference is Light, Dark, or System; it is available in the staff account menu, System follows the OS, and manual choices persist.
- Theme choice persists across navigation and reloads.

### Authentication — experience

- One primary action per screen.
- Disabled primary actions are visually unambiguous and never the only validation mechanism.
- The verification view follows the order: illustration, heading, instruction, code entry, Verify, back.
- No dead buttons or decorative controls.
- Clear distinction between client validation, authentication failure, network failure, and locked-account states.
- Fields retain values after a failed attempt (except the password, which is not logged anywhere).
- Errors do not disclose whether an account exists.
- Prototype surfaces are clearly marked as mock.

### Authentication — quality

- No TypeScript or lint errors.
- No inaccessible controls.
- No hardcoded real credentials.
- No implication that mock authentication is secure.
- Responsive from 320px.
- Primary sign-in flows covered by Playwright.

### Application shell

- The authenticated landing route is `/overview`.
- The shell provides a persistent desktop sidebar, a tablet-collapsible sidebar and a mobile navigation drawer.
- The sidebar preserves the observed modules: Customer Management, Reports, Device Management, Accounting and System.
- Section labels, nested disclosure, active parent/child states, a collapse control and keyboard-accessible navigation are present.
- The header is a solid white surface in light mode and a dark surface in dark mode, fixed to the top of the scrolling content area, aligned to the sidebar/content, and separated by a subtle border.
- The top bar provides page context (breadcrumbs or current title), a notification bell and the staff account menu. There is no standalone header theme switcher.
- Theme preference (Light / Dark / System) lives inside the staff account menu as a compact segmented selection.
- The notification bell shows an unread indicator and opens a compact panel with a heading, unread count, mark-all-as-read action, notification titles/descriptions/timestamps, individual read/unread state, an empty state and an explicit mock-data label.
- Opening and closing notifications supports Escape, outside click and keyboard focus. Read state updates immediately and persists during normal interaction.
- No notification delivery channel, preference, full notification page or API is invented.
- Chat is deliberately excluded from the shell because it has not been validated.
- The staff profile is accessed from the account menu, not as a primary sidebar item.
- Sign Out is available from the account menu.
- Overview contains a welcome area and module navigation shortcuts only. It contains no fabricated financial or operational metrics.
- Staff profile displays only the observed fields: name, email, completion, total tickets, today's tickets, and the Tickets/Activity Logs/Loans tabs, plus an edit action.
- Profile values are clearly labelled mock data; tab contents are honest empty states.
- Profile editing lives on a separate route and does not fabricate editable fields.
- Every proposed module route has a page shell with a title, breadcrumb and pending-validation state.
- Customer Management remains visible with an access-pending placeholder. Transaction Reports is implemented as a labelled illustrative prototype; real access remains pending QA.
- No role or permission rules are invented.
- The notification centre uses mock read/unread data only; no delivery mechanism or preferences are implied.

### Transaction Reports

- The page keeps Mobile Banking, BaaS, POS and Physical Banking independently attributable in every view, detail route and export.
- Four clickable source widgets open `/reports/transactions/baas`, `/mobile-banking`, `/pos` and `/physical-bank`, preserving the active date range.
- The overview compares each source against the immediately preceding equivalent period for value, volume, success rate and revenue, with safe handling of zero baselines.
- Every detail view has its own period-over-period section using the same current and previous periods as its summary metrics.
- Success-rate comparisons are shown in percentage points; value, volume and revenue use percentage change.
- Every detail view includes failure analysis: failed count, failure rate over finalised transactions, failed value, failure-rate change, failure trends, recorded failure reasons where available, and failure-by-type where categories are confirmed.
- The overview includes a compact source-level failure summary with total failed, overall rate, per-source rates and the highest-failure source, linked to each source’s failure section.
- Mobile Banking failures can be broken down across its five confirmed services and filtered into the transaction table.
- Failure reasons are shown as unavailable because the current data captures none; no reasons or error codes are invented.
- Every detail view shares one structure: source header, reporting period, four summary metrics, trends, status breakdown, source-specific breakdown, financial performance and source-scoped transactions.
- Mobile Banking analytics cover the confirmed services: Airtime, Data, Bill Payments, Transfers and Other Services; service selection filters the transaction table.
- BaaS, POS and Physical Banking expose only observed transaction counts/values and clearly marked provisional structures; no services, terminals, branches, fees or margins are invented.
- POS terminal performance and Physical Bank branch performance are explicitly unavailable because the data model does not contain those identifiers.
- Overview metrics include total transactions, successful transactions, transaction value and disputed transactions as primary KPIs. Channel sections carry volume, value, successful/pending/failed and dispute measures; failed/pending and disputed amount are not top-level KPIs.
- Transaction trends use a full-width grouped bar chart by channel with readable axes, legend and tooltips.
- Dispute resolution analysis shows total/open/resolved disputes, resolution rate, open/resolved status distribution, per-channel totals, and a grouped open/resolved trend with channel-level tooltips.
- Detail summary metrics distinguish total transaction value, volume, success rate and revenue. Revenue is unavailable where no confirmed data exists.
- Financial measures distinguish transaction value, revenue, commissions, fees, direct costs, gross profit and gross margin. Unavailable measures display “Unavailable”, never zero or a fabricated estimate.
- Gross profit is calculated only where income and provider cost exist for the same successful transaction; fees are excluded. Gross margin is shown only when confirmed income and profit exist.
- The high-level overview filters only by date range and source. Detail record tables retain relevant service/status/search filters.
- Source-level overview filtering remains available. The overview no longer contains a transaction-level table or CSV export; those remain on source detail pages.
- Transaction tables show reference, date/time, source, service/type, customer, amount, status and details inspection, with search, status/service filters, sorting and pagination.
- Period comparisons use the immediately preceding equivalent range; zero previous values show no baseline.
- The page is labelled illustrative throughout and preserves the existing shell, design tokens and responsive behaviour.

### Transaction Reports quality

- Overview, source totals, service totals and table reconcile for any filter.
- No currency is combined with another without an approved conversion rule; none is applied.
- Empty, loading, error and unavailable-data states are explicit.
- Comparison calculations are covered for value, volume, percentage-point success change and zero previous baselines.
- Failure rates, unavailable failure reasons, Mobile Banking failure-by-service and overview/source reconciliation are covered.
- Light/dark themes and 320px layout are covered by Playwright.

### Central Reporting Dashboard

- `/reports` provides a management overview of transactions, disputes, customers, accounts, products and teller operations.
- Four platform metric cards and five transaction channel widgets are clickable and preserve the reporting period.
- The dashboard includes transaction trends/value/status, dispute trends/breakdowns, customer registration and tier request summaries, account inventory/activity, product inventory and teller operations.
- Dedicated detail pages exist for all five transaction channels, disputes, customers, tier upgrades, accounts, products and teller operations.
- Mobile services are scoped to Mobile Transactions; Teller Operations is a breakdown of Teller Transactions, not a sixth channel.
- Current inventory metrics are labelled as snapshots and kept separate from period activity.
- Missing categories, terminal/branch identifiers, failure reasons and product schema details are shown as unavailable or explicitly illustrative.
- The sidebar remains unchanged; the dashboard is linked from Transaction Reports and directly addressable at `/reports`.

### Central Reporting Dashboard quality

- Activity filters update metrics, charts, comparisons and records on each page.
- Record filters are explicitly table-scoped.
- Period comparisons handle zero baselines and use percentage points for rates.
- Light/dark and 320px layouts are covered by Playwright.

### Application shell quality

- All routes render with the shell and a single `h1`.
- Active navigation states work for direct links and nested routes.
- Sidebar groups expand and collapse; the desktop rail collapses and expands.
- The mobile drawer traps focus, closes on Escape/overlay/close/navigation, and does not overflow.
- The shell is usable at 320px, 768px, 1024px and desktop widths.
- Theme controls work inside the shell in all three preferences.
- Notification read/unread state, mark-one, mark-all, keyboard/outside-click dismissal and mock labelling work.
- The header stays above scrolling content without overlapping it and aligns with expanded/collapsed sidebar states.
- The user can reach the staff profile, theme preference and sign out through the account menu.
- No dead navigation items or fabricated page content.

## 8. Success criteria

The authentication and initial application shell are ready for handoff when:

1. Sign-in has been visually approved. — **Met**
2. Recovery and 2FA flows are implemented against the current frontend brief. — **Met with mock services**
3. Every auth state is covered by a test. — **Met**
4. The mock adapter can be replaced by a real adapter without touching screen code. — **Met**
5. The handoff documentation lists every assumption and integration point. — **Met**
6. Design tokens and components are used consistently across auth and shell screens. — **Met**
7. Prototype-only credentials and shortcuts are absent from production builds. — **Met via development-only gating**
8. All observed modules are represented in navigation without invented permission rules. — **Met**
9. Every proposed route renders a shell and an honest placeholder rather than fabricated workflows. — **Met**
10. The overview contains no fabricated financial or operational metrics. — **Met**
11. The staff profile shows only observed fields and labels mock values. — **Met**
12. Shell navigation, active states, collapse behaviour, header behavior, account-menu themes, profile route, notification panel, transaction reports, source detail routes and responsive layouts are tested. — **Met; 106 Playwright tests total**

Remaining before production: backend contract confirmation, real permissions/roles, module workflows, profile-edit requirements, server-side session handling, and removal of mock wiring.

## 9. Assumptions and confirmations needed

### Authentication

These remain unresolved product/backend questions:

- Recovery is implemented as an emailed **link/token** flow because the reset screen is opened from a recovery link. The brief also mentions reset-code verification; code entry is **not** implemented. Confirm whether a code step is required.
- The password policy is a prototype policy: 12+ characters with uppercase, lowercase, number, and symbol. Confirm the official CBA policy, reuse rules, and expiry.
- Recovery token lifetime, one-time use, invalidation, resend throttling, and attempt limits.
- Is Google Authenticator TOTP mandatory for all staff, opt-in, or admin-enforced?
- Are backup codes or trusted devices part of the flow? (Not implemented.)
- TOTP validity window, retry/lockout behaviour, and replay protection.
- Account lockout and rate-limiting behaviour, and the exact message users see.
- Session duration and the semantics of "keep me signed in".
- Whether SSO exists for any user group.
- Whether sign-in should show a generic failure for all account states (recommended) or distinct messages.
- Approved recovery and 2FA copy, including the neutral confirmation wording.
- Environment labelling required in production (for example UAT/PROD badges).

### Navigation and staff profile

Full detail is in [navigation.md](navigation.md).

- Confirm the proposed section grouping against the real CBA information architecture.
- Confirm whether the child label is “Transaction Report” or “Transaction Reports”.
- Confirm whether Device Models exists and where it belongs; the route is scaffolded but not linked in the sidebar.
- Confirm the actual roles/permissions for Customer Management and Transaction Reports.
- Confirm BaaS, POS and Physical Banking activities, financial models, terminal/branch data, reference formats and data owners.
- Confirm financial definitions and status eligibility before any figures are treated as operational.
- See [modules/transaction-reports.md](modules/transaction-reports.md) for the full reports QA list.
- Decide whether restricted modules should be hidden, disabled, or explained for real users.
- Confirm staff profile placement (account menu versus sidebar) and whether both are needed.
- Confirm the profile completion calculation and the ticket count/date definitions.
- Confirm which profile fields staff can edit and under what permissions.
- Confirm what data the Tickets, Activity Logs and Loans tabs should display.
- Confirm notification sources, unread semantics, read persistence, mark-all behavior and whether a full notification page is required.
- Confirm whether chat exists; it is intentionally excluded from this shell pending QA.
- Confirm whether the sidebar collapse state should persist.

See [navigation.md](navigation.md) for the detailed navigation/profile questions and [authentication-flows.md](authentication-flows.md) for authentication questions.

## 10. Non-goals

- Making the prototype look like a consumer fintech app.
- Recreating backend behaviour or inventing API contracts.
- Replacing the official CBA repository or backend.
- Building modules before their requirements are confirmed.
- Claiming production readiness from a mock adapter.

## 11. Terminology

- **CBA** — Core Banking Application.
- **Staff / operator** — an authorized internal PayRep user.
- **Mock adapter** — local, in-browser authentication simulation used for interface development only.
- **Prototype session** — browser-stored demo state, not a security boundary.
- **Handoff** — transfer of reviewed modules to the CBA frontend developer for integration.
