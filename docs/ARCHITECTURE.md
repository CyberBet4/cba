# Architecture — PayRep CBA

## 1. Stack

| Layer | Choice | Version |
| --- | --- | --- |
| Framework | Next.js App Router | 16.4.6 |
| UI runtime | React | 19.3.0 |
| Language | TypeScript | 5.x (strict) |
| Styling | Tailwind CSS | 4.3.3 |
| Component pattern | shadcn/ui (vendored) | — |
| Primitives | Radix UI | current |
| Icons | Lucide React | 1.84 |
| Forms | React Hook Form | 7.92 |
| Validation | Zod | 4.6 |
| Theme | next-themes | 0.4 |
| E2E | Playwright | 1.65 |

No CSS-in-JS library, state container, data-fetching library, or component package is used. TanStack Query is intentionally deferred until a real async/service layer exists; adding it for a single mock call would add architecture without value.

## 2. Top-level structure

```text
src/
├── app/                    # Routing and route-level composition only
│   ├── (auth)/             # Auth shell applies to every auth screen
│   ├── (platform)/         # Authenticated application shell + module routes
│   ├── globals.css         # Design tokens + base/reset + utilities
│   ├── layout.tsx          # Fonts, metadata, theme provider
│   └── page.tsx            # Redirect
├── components/
│   ├── auth/               # AuthLayout, AuthCard, AuthScreenHeader
│   ├── brand/              # Official PayRep lockup and mark
│   ├── forms/              # FormField, PasswordInput, OtpInput
│   ├── shell/              # AppShell, Sidebar, TopNavigation, AccountMenu…
│   ├── theme/              # Provider + three-way selector
│   └── ui/                 # shadcn-style primitives
├── config/
│   └── navigation.ts       # Navigation, route metadata, breadcrumbs, module index
├── features/
│   ├── auth/               # Authentication domain module
│   ├── notifications/      # Bell, panel, mock notification adapter
│   ├── overview/           # Overview view + module card
│   ├── profile/            # Staff profile view, header, tabs, mock values
│   ├── reporting/          # Central reporting dashboard, channel/category reports
│   └── transaction-reports/ # Reports domain: types, adapters, analytics, UI
├── hooks/
│   └── use-hydrated.ts     # Shared hydration flag
└── lib/
    └── utils.ts            # cn()
```

### Rules

1. `app/` composes. It does not contain business rules, validation, or adapter calls.
2. `features/<domain>` owns its domain types, schemas, adapter contract, and feature components.
3. `components/ui`, `components/forms`, and `lib` are shared and must not import from `features/*` or `app/*`.
4. `components/auth` is shared authentication presentation (layout/card), still free of auth business logic.
5. `components/shell` owns authenticated chrome; it receives configuration and session-derived user data rather than owning navigation definitions.
6. `config/navigation.ts` is the single source of truth for sidebar sections, route metadata, breadcrumbs and overview module shortcuts.
7. No permission rules are encoded in navigation. Restricted-module copy is descriptive only; a future permission filter can consume the same configuration.
8. A new module gets its own `features/<module>` and route. It does not require restructuring the shell.
9. The authentication module must not import future banking modules.

## 3. Routing

| Route | Group | Rendering | Notes |
| --- | --- | --- | --- |
| `/` | root | Server | `redirect("/sign-in")` |
| `/sign-in` | `(auth)` | Static shell + client form | First factor |
| `/two-factor` | `(auth)` | Static shell + client view | Requires a pending challenge in session storage |
| `/forgot-password` | `(auth)` | Static shell + client view | Request form, confirmation view after success |
| `/reset-password` | `(auth)` | Dynamic (token search param) + client form | Validates a recovery token before rendering the form |
| `/overview` | `(platform)` | Shell + client view | Default authenticated landing |
| `/customers` | `(platform)` | Shell + placeholder | Access requirements pending QA |
| `/devices` | `(platform)` | Shell + placeholder | Module foundation |
| `/devices/models` | `(platform)` | Shell + placeholder | Proposed route; not in the observed navigation |
| `/accounting/postings` | `(platform)` | Shell + placeholder | Module foundation |
| `/accounting/unaccounted-transactions` | `(platform)` | Shell + placeholder | Module foundation |
| `/reports` | `(platform)` | Shell + client view | Central reporting dashboard; illustrative data |
| `/reports/transactions/overview` | `(platform)` | Shell + client view | Five-channel transaction overview |
| `/reports/transactions/channels/[channel]` | `(platform)` | Shell + client view | Mobile, POS, API/BaaS, USSD and Teller channel reports |
| `/reports/[category]` | `(platform)` | Shell + client view | Disputes, customers, tier upgrades, accounts, products, teller operations |
| `/reports/transactions` | `(platform)` | Shell + client view | Consolidated transaction reports and four source widgets; illustrative data; real access pending QA |
| `/reports/transactions/[source]` | `(platform)` | Shell + client view | Shared source detail for `baas`, `mobile-banking`, `pos`, `physical-bank`; illustrative data |
| `/system/branding` | `(platform)` | Shell + placeholder | Module foundation |
| `/profile` | `(platform)` | Shell + client view | Staff profile, not a customer profile |
| `/profile/edit` | `(platform)` | Shell + placeholder | Editing fields pending QA |
| `/dashboard` | Next config | Redirect | Compatibility redirect to `/overview` |
| `/_not-found` | root | Static | Branded 404 |

The `(auth)` group layout wraps pages in `AuthLayout`. The `(platform)` layout wraps pages in `AppShell`. Route groups keep URL paths clean while sharing shells.

There is no `/verify-email` route. Email reset-code entry is not implemented; the recovery flow uses a reset link/token. Any code-based variant remains unconfirmed. Direct access to `/two-factor` without a pending first-factor challenge redirects to sign-in.

## 4. Authentication data flow

### Sign-in and two-factor

```text
SignInForm (client)
  │
  ├─ React Hook Form + zodResolver(signInSchema)
  │      ├─ validate on blur; revalidate on change after interaction
  │      └─ SafeParse the watched values to gate the submit button
  │
  ├─ Submit is disabled until email is valid and password is 8+ chars
  │      └─ loading spinner + disabled while the adapter resolves
  │
  ├─ authAdapter.signIn({ email, password, remember })
  │      │
  │      └─ adapters/index.ts  ──binding──▶  mockAuthAdapter
  │
  └─ result
       ├─ ok:false → setError(fieldErrors?) + AuthErrorAlert (focused)
       ├─ authenticated → savePrototypeSession() → success → /overview
       └─ two-factor-required
             ├─ savePendingTwoFactor(challenge, remember) in sessionStorage
             └─ router.push("/two-factor")

TwoFactorForm (client)
  ├─ usePendingTwoFactor() reads the challenge after hydration
  ├─ no/expired challenge → /sign-in
  ├─ six-digit OTP; completing the code auto-submits
  ├─ Verify button is disabled until complete and during verification
  ├─ a synchronous in-flight ref makes auto/manual submission mutually exclusive
  ├─ authAdapter.verifyTwoFactor({ challengeId, code, remember })
  │      ├─ invalid/expired → focused alert + field error, corrections allowed
  │      └─ ok → savePrototypeSession() → success → /overview
  └─ back → clear pending challenge → /sign-in
```

No session exists until the second factor succeeds. The pending challenge is not a session and is scoped to the browser tab.

### Password recovery and reset

```text
/forgot-password
  ├─ authAdapter.requestPasswordReset({ email })
  │      └─ neutral success for any well-formed address
  ├─ confirmation view (same route) with masked email + resend
  └─ development shortcut → /reset-password?token=…

/reset-password?token=…
  ├─ page passes the token to the client view (no useSearchParams suspense)
  ├─ authAdapter.validateRecoveryToken(token)
  │      ├─ invalid/expired → link-problem view
  │      └─ valid → form
  ├─ authAdapter.resetPassword({ token, password })
  │      └─ ok:true only after adapter confirmation → success view
  └─ success → /sign-in
```

The confirmation and success views replace the card content on the same route; no modal is used. The client never claims a password changed until the adapter resolves successfully.

## 5. Adapter boundary

`src/features/auth/adapters/auth-adapter.ts`:

```ts
export interface AuthAdapter {
  signIn(credentials: SignInCredentials): Promise<SignInResult>;
  verifyTwoFactor(input: VerifyTwoFactorInput): Promise<VerifyTwoFactorResult>;
  requestPasswordReset(
    input: PasswordResetRequestInput,
  ): Promise<PasswordResetRequestResult>;
  validateRecoveryToken(token: string): Promise<RecoveryTokenValidation>;
  resetPassword(input: ResetPasswordInput): Promise<ResetPasswordResult>;
}
```

`src/features/auth/adapters/index.ts` binds the implementation:

```ts
export const authAdapter: AuthAdapter = mockAuthAdapter;
```

That single binding is the production integration point. A real adapter should:

- Perform the HTTP request (or call a server action/route handler).
- Map transport failures to `network_error`.
- Map authentication failures to stable domain codes without leaking account existence.
- Preserve a neutral recovery response regardless of registration status.
- Return a session shape the app can consume, or set an httpOnly cookie and return minimal user info.
- Never expose tokens to `localStorage` in production.
- Validate recovery tokens and TOTP codes server-side; the client validation is UX only.

The mock adapter is deliberately loud about being a mock: explicit filename, banner comment, `mock_` token prefix, and a development-only demo panel. Mock codes (`123456`, `000000`) and recovery tokens are fixtures, not secrets.

## 6. Validation

Schemas live beside the feature in `src/features/auth/schemas`.

Sign-in policy:

- Email: required, trimmed, ≤254 chars, valid format.
- Password: required, 8–128 chars.
- The submit action is disabled until both fields pass this client-side gate. Server-side validation remains authoritative.
- Remember: boolean.

Recovery policy:

- Request email: required, valid format, neutral server response.
- New password: prototype policy of 12+ characters with uppercase, lowercase, number, and symbol. Explicit and documented in `lib/password-policy.ts`; the official CBA policy must be confirmed before integration.
- Confirm password: required and must match.
- Recovery token: validated through the adapter before the form renders; expired/invalid states are explicit.
- TOTP: exactly six digits.

Client validation exists for UX. It is not a security control; the backend must revalidate every input and enforce the real password policy.

## 7. Session and guard (prototype only)

- Mock sessions are stored in `sessionStorage` by default and in `localStorage` when "Keep me signed in" is selected.
- Storage key: `cba.prototype.session.v1`.
- A session includes user, mock token, issue time, and a 12-hour expiry.
- A first-factor two-factor challenge is stored separately in `sessionStorage` (`cba.prototype.two-factor.v1`) and never creates a session.
- `usePrototypeSession` subscribes with `useSyncExternalStore`, providing a stable snapshot and immediate sign-out updates across components/tabs.
- `usePendingTwoFactor` provides a stable pending-challenge snapshot; the verification view redirects if it is missing or expired.
- `AppShell` redirects to `/sign-in` when there is no valid stored session; protected page content is not rendered while the session is unknown.

This is presentation state. It grants no permissions and can be edited by the user. The real CBA integration must use server-issued, httpOnly, Secure, SameSite cookies and server-side authorization. Do not port this storage pattern.

No Next.js middleware guard is used because there is no real session to verify. A middleware redirect against a client-side mock would create a false sense of protection.

## 8. Application shell architecture

```text
src/app/(platform)/layout.tsx
  └─ <AppShell> (client)
       ├─ useHydrated() + usePrototypeSession()
       │    ├─ unknown session → loading state
       │    └─ no session → /sign-in
       ├─ Sidebar (desktop, config-driven, collapsible)
       ├─ TopNavigation
       │    ├─ sidebar controls
       │    ├─ Breadcrumbs (route metadata)
       │    ├─ NotificationBell → mock notification panel
       │    └─ AccountMenu → My Profile / Theme / Sign Out
       ├─ MobileNavigation (Radix Dialog drawer, <768px)
       └─ <main> page content from the route
```

- `src/config/navigation.ts` owns sections, group children, route metadata, breadcrumb data and overview module shortcuts. Components do not hardcode navigation items.
- `Sidebar` is shared by desktop and mobile. It owns disclosure state and active-route matching; collapse state is owned by `AppShell`.
- On desktop the sidebar is expanded by default and collapsible. On mobile it is rendered inside a Radix Dialog with focus management and Escape/overlay close.
- The account menu is built on Radix DropdownMenu. It contains staff avatar/name, My Profile, a compact three-option theme radio group and Sign Out. It is the only place where the staff profile, theme and sign-out actions live in the shell, avoiding a permanent profile item in primary navigation and a standalone header theme switcher.
- The top header is a solid card surface in light mode and the corresponding dark surface in dark mode. It is sticky at the top of the content column, sits below the sidebar in z-order, aligns its inner container with the page content, and adapts to sidebar width changes.
- The shell root does not use `overflow-x-hidden`, because that would break sticky positioning for the header and sidebar; responsive layout and `min-w-0` containment prevent horizontal overflow instead.
- The notification bell is a lightweight feature composed by the shell. It uses a separate `NotificationAdapter` (`list`, `markRead`, `markAllRead`) and a mock adapter that persists read IDs in local storage. It is explicitly labelled as mock; no delivery channel, preference, full page or API is assumed. Chat is deliberately excluded.
- `PageHeader`, `ModulePlaceholder`, `Card`, `Badge` and the overview/profile components are presentation-only.

### Permission boundary

Every observed module remains in the sidebar. No permission filter is applied. `routeMeta.accessPending` only controls explanatory copy observed from the staging restriction; it is not an authorization rule. A future integration should filter the same `navigationSections` with a server-provided permission set after the roles and permissions are confirmed. No permission keys have been invented.

### Staff profile

The staff profile is a signed-in staff view, not a customer profile. It uses the authenticated user for name/email and a separately-labelled mock module for completion and ticket counts. Profile editing is a separate route with no form until QA confirms editable fields and permissions. Tabs are present but show honest empty states rather than fabricated records.

## 9. Transaction reports module

```text
src/app/(platform)/reports/transactions/page.tsx          Overview route
src/app/(platform)/reports/transactions/[source]/page.tsx Detail route (4 sources)
  └─ <TransactionReportsView> (overview) / <SourceDetailView> (detail)
       ├─ date-range filters (draft + active)
       ├─ transactionReportsAdapter.getReport(activeFilters)
       │    └─ adapters/index.ts → mockTransactionReportsAdapter
       └─ pure selectors over the same filtered array
            ├─ computeOverview
            ├─ computeSourceMetrics
            ├─ computeMobileServiceMetrics
            ├─ computeStatusDistribution
            ├─ computeDailyActivity
            ├─ aggregateFinancials
            └─ computeGrossMarginRates
```

- Sources are independent (`baas`, `mobile-banking`, `pos`, `physical-bank`) and are never merged into generic service categories. Mobile Banking owns five confirmed services (`airtime`, `data`, `bill-payments`, `transfers`, `other-services`). BaaS, POS and Physical Banking use the neutral `unclassified` service until discovery confirms their categories.
- The overview exposes four clickable source widgets. Each links to the shared dynamic detail route and carries the active `from`/`to` dates as query parameters. Source detail configuration lives in `config/source-details.ts`; presentation components are shared.
- The overview hierarchy is four business KPIs (transactions, value, disputes, disputed amount), four channel sections with volume/value/status/dispute measures, a full-width grouped daily volume chart (four side-by-side channel bars per interval), then supporting analytics, comparison, source reconciliation, failure and financial sections. The overview no longer includes a transaction table, CSV export or Pending Discovery section. Status counts are channel-scoped rather than top-level KPIs.
- Illustrative dispute markers live on transaction records; disputed amount is the sum of marked transaction amounts. No dispute status, resolution or operational workflow is modelled.
- Detail structure: source header, reporting-period filter, summary metrics, period-over-period comparison, volume/value bar trends with daily/weekly/monthly grouping, pie-chart status breakdown, failure analysis, source-specific activity breakdown, financial performance and source-scoped transaction table.
- Period comparison fetches the equivalent immediately preceding range through the same adapter. Overview and detail use the same current/previous periods. Percentage change is suppressed when the previous value is zero or currencies are not comparable; success-rate movement is expressed in percentage points.
- Failure analysis uses failed ÷ finalised (successful + failed) for failure rate, so pending is excluded. It includes failed count/value, rate change, failure trend modes, failure-by-type for confirmed categories and a metadata-only reason breakdown. The fixtures have no failure reasons, so the reasons card renders an explicit unavailable state rather than sample data.
- The overview failure summary reconciles per-source failed counts and rates, identifies the highest-rate source and links to each detail failure section. All configured sources share one normalised status model; a future source-specific model must avoid combining incompatible rates.
- Mobile Banking uses confirmed service contribution and service-level financials. BaaS/POS/Physical render an explicit unclassified/pending-discovery breakdown. POS terminal and branch-level sections are omitted because the data model has no terminal, merchant or branch fields.
- Amounts are integer minor units. Currency totals are grouped by currency; no conversion is applied.
- Transaction value, revenue, commissions, fees, direct costs and gross profit are separate fields. `financials` is optional per field: absence means unavailable, not zero. Gross profit is derived per successful transaction only when provider cost and at least one income measure exist; fees are excluded from profit. Gross margin is gross profit ÷ total confirmed income (revenue + commissions) per currency.
- The overview has no transaction table, CSV export or source comparison; those are removed. Source detail tables retain filtered CSV export with a “Data classification” column.
- Type/path validation rejects unknown source segments. The page is labelled illustrative. The `ERR-REPORT` reference remains a deliberate overview error-state hook in the mock adapter.

Full module documentation: [modules/transaction-reports.md](modules/transaction-reports.md).

### Central reporting dashboard

```text
src/app/(platform)/reports/page.tsx                     Dashboard
src/app/(platform)/reports/transactions/overview/page.tsx
src/app/(platform)/reports/transactions/channels/[channel]/page.tsx
src/app/(platform)/reports/[category]/page.tsx
  └─ features/reporting/
       ├─ adapters/index.ts → mockReportingAdapter
       ├─ config/categories.ts (channels + category config)
       ├─ lib/analytics.ts (aggregation)
       ├─ lib/period.ts / comparison-metrics.ts
       └─ components/dashboard, detail, shared
```

- One local snapshot supplies transactions, disputes, customers, tier requests, accounts and products. The adapter boundary is the future backend integration point; no endpoint or schema is assumed.
- The dashboard keeps current inventory snapshots separate from period activity. Global date presets update activity metrics, trends and comparisons.
- Five transaction channels are modelled independently. Mobile and Teller have confirmed category breakdowns; POS, API/BaaS and USSD show category/failure-by-type as unavailable.
- Teller Operations is a breakdown of Teller Transactions, not a sixth channel.
- Detail pages share date filters, metric cards, comparison cards, trend/bar/status charts, failure analysis and a generic read-only records table.
- Failure reasons are absent from the prototype dataset and render as “Not captured”.
- The sidebar was intentionally not changed; `/reports` is linked from the existing Transaction Reports page and is directly addressable.

Full module documentation: [modules/reporting-dashboard.md](modules/reporting-dashboard.md).

## 10. Theming

- Tokens are CSS custom properties in `globals.css`, mapped into Tailwind via `@theme inline`.
- Three preferences: **System** (default), Light, and Dark.
- `next-themes` injects the resolved class before paint, with `enableSystem` and `enableColorScheme`; `suppressHydrationWarning` is set on `<html>`.
- Manual preferences persist in `localStorage` under `cba-theme`; System responds to OS changes, manual choices do not.
- Authentication screens use `ThemeSelect` (three icon buttons with stable labels and `aria-pressed`). Its active state is applied only after hydration, so server and client markup agree while the theme class itself is handled pre-paint.
- The authenticated shell exposes the same three options inside the account menu as a Radix radio group; there is no standalone header theme control. Selecting an option applies immediately and persists.
- The auth brand panel and application sidebar remain fixed navy in both themes.

## 11. Styling conventions

- Use semantic utilities: `bg-card`, `text-muted-foreground`, `border-border`, `text-destructive`, `bg-primary`.
- No raw palette classes (`blue-500`, `zinc-100`) or hex values in components.
- Radius via `rounded-md` for controls and `rounded-xl` for cards.
- Spacing follows the 4px scale; form fields use `space-y-5`.
- Focus: `focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:border-ring`.
- Shadows: `shadow-xs` for controls, `shadow-sm` for cards; no decorative elevation.

Tailwind v4 is processed through Next/Turbopack's CSS loader configured in `next.config.ts`; there is no `tailwind.config.js` by design.

## 12. Accessibility decisions

- Visible labels, `htmlFor`, `aria-invalid`, `aria-describedby`.
- RHF validates on blur and revalidates on change after interaction; the submit gate is not a substitute for validation.
- RHF focuses the first invalid field; form-level errors focus the alert.
- Password toggle is a separate button with `aria-pressed` and `aria-controls`; reset fields use field-specific toggle labels.
- OTP is a labelled group with per-digit accessible names, paste/multi-character insertion, auto-advance, backspace correction, and arrow/Home/End navigation.
- Completing the OTP auto-submits through the same guarded path as the Verify button; an in-flight ref prevents duplicate requests.
- Loading state uses `aria-busy` and an `aria-live` status sentence.
- Success uses `role="status"`; failure uses `role="alert"`.
- Recovery confirmation and reset success headings receive focus when the view changes.
- Reduced-motion is honoured globally.
- Two-column brand panel is decorative; the single `h1` is the task heading.
- Auth theme control exposes three labelled options with `aria-pressed`; the shell account menu exposes three radio options with checked state.
- The solid header stays fixed above scrolling content, with no overlap at initial render and correct alignment after sidebar collapse.
- Sidebar uses a labelled primary navigation, `aria-current="page"`, and disclosure buttons with `aria-expanded`/`aria-controls`; collapsed labels remain accessible via visually hidden text and titles.
- The mobile navigation is a Radix Dialog with a title, focus management, Escape/overlay/close controls, and body scroll locking.
- Breadcrumbs use a labelled `nav` and `aria-current="page"` on the final item.
- Account actions use a Radix dropdown menu; profile completion uses a labelled progressbar.
- The notification trigger exposes the unread count in its accessible name and opens a labelled Radix Popover. Announcements use a polite live region; read state is reflected per item with a visually hidden status.
- Profile tabs implement `tablist`/`tab`/`tabpanel`, roving `tabIndex`, Arrow/Home/End navigation, and selected state.
- Desktop collapse/expand controls have distinct accessible names and announce the current state.

## 13. Decisions log

| Decision | Rationale |
| --- | --- |
| Next.js App Router + route groups | Server-first routing shell, clear separation of auth/platform layouts, easy module expansion. |
| Vendored shadcn/ui | No runtime component dependency; full control of tokens and accessibility; standard handoff path. |
| Tailwind v4 CSS tokens | Single source of truth; dark mode without duplicated class lists. |
| React Hook Form + Zod | Small, typed, accessible form state with schema-driven validation. |
| Adapter interface | Keeps mock auth out of UI and makes backend swap a one-line binding. |
| No TanStack Query yet | No server state exists; the mock is a local promise. Add it with the first real data module. |
| No state library | Form state is local; session/challenge are external-store subscriptions. |
| Dedicated `/two-factor` route | Keeps the auth shell, avoids a modal, survives refresh, and is directly testable. |
| Pending challenge in sessionStorage | No session exists before the second factor; scoped to the tab. |
| Shared OTP submission guard | Auto-verification and the fallback button must never double-fire; a synchronous ref is the single entry point. |
| Sign-in submit gating | Keeps the primary action honest while the form is incomplete; blur-based validation avoids aggressive pre-interaction errors. |
| Compact SVG authenticator illustration | Communicates phone + code + security without stock imagery, Google branding, or animation. |
| Server page supplies reset token | Avoids `useSearchParams` suspense and hydration complexity; token validation remains client-side against the adapter. |
| Recovery link + token (not code) | The requested reset screen is opened from a recovery link. Email code verification remains unconfirmed and is not invented. |
| Neutral recovery response | Prevents account enumeration at the UI contract level. |
| Prototype password policy | Explicit 12+ mixed-character rules for review; real policy requires backend confirmation. |
| System default theme | Follows OS preference on first visit; manual overrides persist. |
| Solid sticky header | Matches the requested white/dark top bar while keeping content spacing and alignment with the sidebar. |
| Theme inside account menu | Removes a standalone header control and keeps the top-right area to notifications + profile, per the refined navigation. |
| Config-driven navigation | Keeps observed modules, route metadata and breadcrumbs in one place; shell components stay presentation-only. |
| Fixed navy sidebar | Continues the approved PayRep identity while the main workspace follows light/dark tokens. |
| Top-right staff profile | Matches product preference; avoids a permanent account item in primary navigation. |
| No permission filtering yet | Roles and permissions are unconfirmed; all observed modules remain visible and restricted routes explain the pending validation. |
| Structural module placeholders | Avoids inventing tables, forms, workflows or access-denied behavior for uninspected modules. |
| Radix Dialog / DropdownMenu / Popover | Accessible focus, escape, outside-click and menu behaviour without hand-rolled interaction traps. |
| Mock notification adapter | Keeps read state and fixture data behind a replaceable boundary; no delivery mechanism is invented. |
| No chat control | Chat has not been inspected or confirmed; excluding it avoids inventing messaging capability. |
| Mock profile summary | Profile values are explicitly labelled; no calculation or ticket source is assumed. |
| Client-side AppShell guard | Honest for a mock; real guard must be server-side. |
| Playwright `channel: "chrome"` | Avoids a large browser download in this environment; documented alternative. |
| Source-keyed transaction model | Keeps BaaS, Mobile Banking and Physical Banking independently attributable instead of merging them into generic service buckets. |
| Confirmed services only | Only Mobile Banking service categories are modelled; BaaS, POS and Physical use `unclassified` and a pending-discovery structure. |
| Optional financial fields | Revenue, commission, fee and provider cost are independent; missing data is unavailable rather than zero. |
| Per-transaction gross profit | Gross profit requires income and provider cost on the same successful transaction; fees are excluded. Margin is a percentage of total confirmed income. |
| Shared source detail view | One configurable detail implementation avoids four duplicated pages while allowing source-specific breakdowns and unavailable states. |
| Previous-period re-fetch | Reuses the same adapter and filters with shifted dates, so comparisons and summaries derive from one calculation path. |
| Percentage-point rate change | Success/failure rate movement is not ordinary growth; it is shown as a point difference. |
| Finalised failure rate | Failed ÷ (successful + failed), excluding pending, avoids treating non-final outcomes as failures. |
| Metadata-only failure reasons | No schema field or sample reason is invented; reasons appear only when source metadata records one. |
| Central reporting snapshot adapter | One labelled snapshot powers all dashboard/category views; a real service can replace it without changing presentation components. |
| Sidebar untouched | The central dashboard is linked from Transaction Reports and directly addressable; no new sidebar structure was introduced. |
| Config-driven category detail | Shared shells and configurable sections avoid separate duplicated implementations for disputes, customers, accounts and products. |
| Same filtered array for all views | Guarantees overview, charts, service table, source totals and export reconcile. |
| Client-side CSV export | Demonstrates the export requirement without inventing a backend contract; the real implementation may move this server-side. |

## 14. Testing

- `e2e/auth-sign-in.spec.ts` — gated submit button, blur validation, visibility toggle, loading, invalid credentials, locked account, full sign-in → auto-2FA → workspace, sign-out, remember-me persistence, 320px layout.
- `e2e/auth-two-factor.spec.ts` — challenge gating, direct-access redirect, illustration, auto-advance, auto-submit on typing and full-code insertion, button gating, correction, manual retry, duplicate-request guard, invalid/expired codes, back navigation, 320px.
- `e2e/auth-recovery.spec.ts` — request validation, neutral confirmation for unknown addresses, resend, network error, valid/expired/invalid tokens, password policy, mismatch, success, toggle labels, 320px.
- `e2e/theme.spec.ts` — System default, OS changes, manual Light/Dark overrides, persistence, return to System.
- `e2e/app-shell.spec.ts` — sidebar hierarchy, active parent/child states, group disclosure, desktop collapse/expand, account menu/profile/theme/sign-out, solid header behavior and alignment, legacy redirect, shell theme persistence, mobile drawer and mobile theme selection, staff profile and tabs, module route placeholders, breadcrumbs, unauthenticated redirect, responsive widths.
- `e2e/notifications.spec.ts` — unread indicator, mock content, individual read, mark all, persistence, keyboard/outside-click dismissal, dark theme.
- `e2e/transaction-reports.spec.ts` — reconciled metrics, source/status/service/reference filters, unavailable financial measures, gross profit arithmetic, Mobile Banking vs pending sources, drill-down, CSV export, validation, empty/error states, sorting, pagination, details dialog, dark theme, 320px containment.
- `e2e/source-detail-reports.spec.ts` — four source widgets, all detail routes, source scoping, date preservation, service/status table filters, date validation, trend mode, empty state, detail export, dark theme, 320px containment.
- `e2e/report-comparisons-failures.spec.ts` — overview/detail comparison formulas, date adaptation, zero baseline, failure metrics/rates, unavailable failure reasons, mobile failure-type drill-down, failure trend modes, overview failure summary and links.
- `e2e/reporting-dashboard.spec.ts` — dashboard categories, clickable metrics/channels, global date filtering, channel failure analysis, category drill-downs, product snapshot, teller operations, dark theme and 320px.
- **106 tests total.** Run with `npm run test:e2e` (starts or reuses the dev server on port 3000).
- Future: accessibility audit tooling and CI configuration.

## 15. Adding a module later

1. Create `src/features/<module>` with `types`, `schemas`, `adapters`, `components`, `hooks`.
2. Add a route group (for example `(platform)/(modules)/accounts`) inside the app shell.
3. Reuse primitives; extend the shared layer only when a pattern is genuinely cross-module.
4. Keep API access behind the module adapter/service.
5. Update `docs/modules/<module>.md` and the handoff notes.

No module should require changes to the authentication module, and authentication must not depend on any banking module.

## 16. Security boundaries

- Mock adapter: no server, no verification, no secret. All five operations are simulated.
- Prototype session and pending challenge: client-editable, not authorization.
- Mock TOTP codes and recovery tokens: fixtures, deliberately labelled and development-only in the UI.
- No logging of passwords, codes, or tokens.
- Real integration must add: HTTPS, httpOnly session cookies, CSRF protection, rate limiting/lockout, server-side validation, one-time recovery tokens, TOTP replay protection, token rotation, audit logging, and server-side route protection.
- The demo panel and recovery shortcuts are gated by `NODE_ENV !== "production"` and are not rendered in production builds.
- Notification fixtures are mock meta data, labelled in the panel, and persisted read state is prototype-only. No real delivery, preference or API exists.
- Chat is not implemented.
