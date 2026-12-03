# Developer Handoff — PayRep CBA

This guide is for the CBA frontend developer integrating the authentication module and initial application shell into the official codebase. It covers what exists, how it is organised, what is simulated, and what must be confirmed or replaced.

Read alongside:

- [ARCHITECTURE.md](ARCHITECTURE.md) — boundaries and decisions
- [navigation.md](navigation.md) — confirmed vs proposed IA and permission gaps
- [design-system.md](design-system.md) — component APIs
- [modules/authentication.md](modules/authentication.md) — module internals and mock fixtures
- [authentication-flows.md](authentication-flows.md) — flows and open questions

## 1. What is delivered

- Next.js App Router project with strict TypeScript.
- Official PayRep logo and favicon integration.
- PayRep light/dark design tokens with a System-default three-way theme preference.
- shadcn/ui-based primitives (button, input, label, checkbox, alert, spinner, card, badge, dropdown, table, select, dialog).
- Complete authentication: sign-in, recovery, reset, and Google Authenticator verification with auto-submit.
- Authenticated application shell with a grouped, collapsible sidebar, solid fixed-on-scroll header, top navigation, breadcrumbs, account menu and mobile drawer.
- Notification centre with unread indicator, mock list, individual/mark-all read behavior, keyboard/outside-click dismissal and explicit mock labelling.
- Overview landing page with observed-module shortcuts and no fabricated metrics.
- Staff profile with only the observed fields, explicit mock summary values, observed tabs and a separate edit placeholder.
- Transaction Reports prototype with four clickable source widgets and shared source detail routes, including trends, status, source-specific breakdowns, financial performance, filters, record inspection and CSV export, driven by illustrative mock data behind an adapter boundary.
- Central Reporting Dashboard with six categories, five channel reports, dispute/customer/tier/account/product/teller drill-downs, period comparisons, filters and read-only records.
- Structural route foundations for the remaining proposed modules; no fabricated tables, forms or workflows.
- Navigation configuration isolated in `src/config/navigation.ts`.
- Development-only demo credentials and recovery shortcuts.
- Playwright suite: **106 tests** across authentication, navigation, profile, themes, placeholders, transaction reports, source detail reports, comparisons, failure analysis, central reporting and responsive layouts.
- Documentation set.

**Not delivered:** real backend integration, real roles/permissions, module workflows outside the illustrative reports prototype, email reset-code entry, backup codes/alternate 2FA, SSO, real notification delivery/preferences, chat, profile editing fields, real transaction data or financial rules.

## 2. Run it

```bash
npm install
cp .env.example .env.local   # optional; defaults are safe for review
npm run dev                  # http://localhost:3000/sign-in
```

Checks:

```bash
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

Playwright uses installed Google Chrome. If unavailable, install Chromium and remove `channel` in `playwright.config.ts`.

Prototype account (development only):

```text
operations@payrep.ng / Cba-demo-2026 / TOTP 123456
```

Recovery development shortcuts are on the confirmation view. Fixture tokens: `demo-recovery-token` and `expired-recovery-token`.

## 3. Project map

```text
src/app/(auth)/sign-in/page.tsx              First factor
src/app/(auth)/two-factor/page.tsx           Second factor
src/app/(auth)/forgot-password/page.tsx      Request + confirmation
src/app/(auth)/reset-password/page.tsx       Token-gated reset + success
src/app/(platform)/layout.tsx                AppShell wrapper
src/app/(platform)/overview/page.tsx         Default workspace landing
src/app/(platform)/profile/page.tsx          Staff profile
src/app/(platform)/profile/edit/page.tsx     Profile-edit placeholder
src/app/(platform)/reports/page.tsx              Central reporting dashboard
src/app/(platform)/reports/[category]/page.tsx   Disputes/customers/tier/accounts/products/teller
src/app/(platform)/reports/transactions/overview/page.tsx  Five-channel transaction overview
src/app/(platform)/reports/transactions/channels/[channel]/page.tsx  Channel report
src/app/(platform)/reports/transactions/page.tsx  Transaction Reports overview
src/app/(platform)/reports/transactions/[source]/page.tsx  Shared source detail route
src/app/(platform)/<module>/…                Structural module routes
src/components/shell/                        Sidebar, TopNavigation, AccountMenu…
src/components/forms/                        FormField, PasswordInput, OtpInput
src/components/ui/                           Primitives
src/config/navigation.ts                     Sidebar + route metadata
src/features/auth/                           Authentication domain
src/features/notifications/                  Notification bell + mock adapter
src/features/overview/                       Overview UI
src/features/profile/                        Staff profile UI + mock values
src/features/transaction-reports/            Reports types, mock adapter, analytics, UI
src/features/reporting/                      Central dashboard, category/channel reports
```

Rules to preserve:

- `app/` composes only; no adapter calls or business rules.
- Navigation lives in `config/navigation.ts`; shell components render it rather than hardcoding items.
- `features/auth` may import shared components; shared components never import features.
- Shared primitives must not know about authentication or banking modules.
- Keep `AuthScreenHeader`/`AuthCard` for auth screens and `PageHeader`/`Card` for workspace screens.

## 4. Backend integration: replace the adapter

### 4.1 Implement all five operations

`AuthAdapter` (`src/features/auth/adapters/auth-adapter.ts`):

```ts
signIn(credentials): Promise<SignInResult>;
verifyTwoFactor(input): Promise<VerifyTwoFactorResult>;
requestPasswordReset(input): Promise<PasswordResetRequestResult>;
validateRecoveryToken(token): Promise<RecoveryTokenValidation>;
resetPassword(input): Promise<ResetPasswordResult>;
```

The UI depends only on these domain results. Transport errors, status codes, and vendor payloads stop at the adapter.

### 4.2 Bind it

In `src/features/auth/adapters/index.ts`:

```ts
export const authAdapter: AuthAdapter = mockAuthAdapter;
```

Replace the binding. No screen or schema should need to change.

### 4.3 Error mapping

| Situation | Code | Copy rule |
| --- | --- | --- |
| Wrong email/password | `invalid_credentials` | Generic; never reveal account existence |
| Account locked | `account_locked` | Only if product approves disclosure |
| Timeout/offline | `network_error` | Connectivity + retry |
| Invalid TOTP | `invalid_code` | Retry guidance; no secret material |
| Expired TOTP | `code_expired` | Ask for the current code |
| Invalid recovery token | `invalid_token` | Request a new email |
| Expired recovery token | `token_expired` | Request a new email |
| Weak password (server) | `weak_password` | Use approved policy copy |
| Unknown | `unexpected` | Generic retry |

Do not pass raw server errors through without review. Never log passwords, codes, tokens, or IP-sensitive data.

### 4.4 Session transport

The prototype stores a session in browser storage after 2FA. **Do not carry this into production.**

Recommended:

- Auth service issues an httpOnly, Secure, SameSite cookie.
- The adapter returns only the user profile needed by the UI.
- Protected routes are guarded server-side (middleware/layout/server checks).
- Sign-out calls a server endpoint that revokes the session.
- Remove `prototype-session.ts`, `pending-two-factor.ts`, and their hooks.

### 4.5 Recovery token handling

The current mock validates tokens in the client and puts the token in the URL query, because the reset page is opened from an email link. For production:

- Use short-lived, single-use tokens.
- Enforce token validation server-side before rendering the form.
- Ensure tokens do not leak through analytics or logs.
- Confirm whether the product additionally requires an emailed code step. The UI does not implement one.

## 5. Mocked versus real

| Operation | Mock | Production requirement |
| --- | --- | --- |
| First factor | Yes | Real credential verification, lockout, rate limits |
| TOTP verify | Yes (`123456` / `000000` fixtures) | Real TOTP validation, replay protection, retry limits |
| Recovery request | Yes, neutral | Real email dispatch, throttling, neutral response |
| Token validation | Yes | Server-side, expiry, single use |
| Reset password | Yes | Server-side policy, history, audit |
| Session | Browser storage | httpOnly cookie, server authorization |
| Theme | Real implementation | No backend required |

The mock adapter performs no security checks and must not be shipped as production authentication.

## 6. Theme integration

- Default is **System**; manual Light/Dark overrides persist under `cba-theme`.
- `next-themes` with `enableSystem` and `enableColorScheme`; class applied before paint.
- Auth screens use `ThemeSelect` (three `aria-pressed` icon buttons). The authenticated shell uses a compact three-option radio group inside the account menu; there is no standalone header theme switcher.
- If CBA already has a theme system, map the semantic tokens rather than shipping two systems; align the storage key to avoid an unexpected switch.
- Verify the solid header, navy sidebar and official white wordmark in all themes.
- The supplied logo is white; keep it on navy or inside the compact navy plaque. Do not recolour it.

## 7. Routes and shell

| Route | Owner |
| --- | --- |
| `/sign-in` | Authentication |
| `/two-factor` | Authentication; requires pending challenge |
| `/forgot-password` | Authentication; confirmation inline |
| `/reset-password` | Authentication; token in query |
| `/overview` | Application shell; default authenticated landing |
| `/profile` | Application shell; signed-in staff profile |
| `/profile/edit` | Profile-edit placeholder pending QA |
| `/customers` | Route foundation; access/functionality pending QA |
| `/devices` | Route foundation pending QA |
| `/devices/models` | Proposed route foundation; not in observed sidebar |
| `/accounting/postings` | Route foundation pending QA |
| `/accounting/unaccounted-transactions` | Route foundation pending QA |
| `/reports` | Central reporting dashboard; illustrative data; linked from Transaction Reports, not added to sidebar |
| `/reports/transactions/overview` | Five-channel transaction overview |
| `/reports/transactions/channels/[channel]` | Mobile/POS/API/USSD/Teller channel reports |
| `/reports/disputes` | Dispute reporting |
| `/reports/customers` | Customer reporting |
| `/reports/tier-upgrades` | Tier upgrade request reporting |
| `/reports/accounts` | Account reporting |
| `/reports/products` | Product reporting snapshot |
| `/reports/teller-operations` | Teller operation breakdown |
| `/reports/transactions` | Transaction Reports prototype; illustrative data, real access pending QA |
| `/reports/transactions/baas` | BaaS detail report; categories/financials pending discovery |
| `/reports/transactions/mobile-banking` | Mobile Banking detail report with confirmed services |
| `/reports/transactions/pos` | POS detail report; terminal reporting unavailable |
| `/reports/transactions/physical-bank` | Physical Bank detail report; branch reporting unavailable |
| `/system/branding` | Route foundation pending QA |
| `/dashboard` | Compatibility redirect to `/overview` |

Authentication screens must not depend on the application navigation. The recovery confirmation and reset success views reuse their route rather than creating URLs that can be bookmarked in a completed state.

The profile, theme preference and sign-out actions are in the account menu. The sidebar intentionally does not contain a permanent account item. The notification bell is the other top-right control; chat is intentionally absent.

## 8. Permissions and profiles

- All observed modules are visible in navigation; no permission rules are enforced.
- `routeMeta.accessPending` only controls explanatory copy for Customer Management. Transaction Reports now renders a labelled prototype; real access remains pending QA.
- Do not treat module placeholders as real authorization responses.
- Future integration should filter `navigationSections` with a server-provided permission set once roles are confirmed. Do not invent permission keys in the meantime.
- The staff profile uses the authenticated user for name/email. Completion and ticket counts come from `features/profile/mock-profile-data.ts` and are labelled prototype data.
- Profile editing is a separate route with no form because editable fields and permissions are unconfirmed.
- Notifications use `NotificationAdapter` (`list`, `markRead`, `markAllRead`) with a mock adapter that persists read IDs in local storage. No delivery channel, preferences, full page or API exists. Replace the adapter binding when the notification contract is confirmed.
- Transaction Reports uses `transactionReportsAdapter.getReport(filters)`, bound to `mockTransactionReportsAdapter` in `src/features/transaction-reports/adapters/index.ts`. The mock is clearly labelled and generates illustrative NGN records. Current and previous periods are fetched through the same adapter. Replace the binding and remove fixtures before production; do not reuse the mock financial rates or failure-reason absence as a business rule.
- Chat is intentionally absent and must not be added until QA confirms its purpose and permissions.

## 9. Remove prototype-only UI

Before production or a shared deployment:

1. Set `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false` (development only).
2. Delete `src/features/auth/components/demo-credentials.tsx` and its usage in the sign-in form.
3. Remove the 2FA prototype hint from `two-factor-form.tsx`.
4. Remove the recovery shortcut block and mock token imports from `forgot-password-form.tsx`.
5. Remove mock constants/exported fixtures from the adapter path.
6. Replace the mock notification adapter and remove notification fixtures/read-state persistence.
7. Replace `mockTransactionReportsAdapter` with the confirmed reporting contract; remove the illustrative dataset, fixture financial rates and the `ERR-REPORT` QA hook. Confirm whether source ids/new sources (including POS terminals) come from the backend.
8. Replace the “Prototype environment” badge in `AuthLayout` with the approved environment label or remove it.
9. Remove prototype labels from the shell/sidebar and replace the mock profile summary with confirmed data or an empty state.
10. Replace the mock authentication adapter binding.
11. Remove prototype session/challenge storage.

`showDemoCredentials` is gated by `NODE_ENV !== "production"`, so these panels already do not render in a production build. Deleting them is still the correct handoff hygiene.

## 10. Assumptions requiring confirmation

### Recovery

- Link vs code (this build uses a link/token).
- Code/link lifetime, resend cooldown, attempt limits.
- Official password policy and copy.
- Post-reset behaviour (sign-in vs auto-login vs forced 2FA).
- Neutral confirmation wording approved by compliance.

### Two-factor

- Mandatory vs opt-in or admin-enforced.
- Enrollment and authenticator reset process.
- Backup codes, trusted devices, alternate factors.
- TOTP window, retry/lockout, replay protection.

### Session and access

- Session duration, idle timeout, remember-me semantics.
- Cookie/CSRF strategy and cross-domain constraints.
- SSO/identity-provider requirements.
- Sign-in while already authenticated.
- Server-side route protection.

### Navigation and staff profile

- Confirm the proposed section grouping against the existing CBA information architecture.
- Confirm notification sources, unread/read behavior, mark-all persistence, delivery preferences and whether a full notifications page is needed.
- Confirm whether chat exists and should be added later; it is excluded now.
- Confirm the official child label (“Transaction Report” vs “Transaction Reports”).
- Confirm whether Device Models exists and should appear in navigation.
- Confirm permissions for Customer Management and Transaction Reports and whether restricted items should be hidden or explained.
- Confirm transaction-report source names, BaaS/POS/Physical activities, terminal/branch data, financial definitions, currency rules, export restrictions and API contracts. See [modules/transaction-reports.md](modules/transaction-reports.md).
- Confirm previous-period boundaries, the failure-rate denominator, failure-reason/error-code fields and whether reasons are part of the reporting contract.
- Confirm profile placement (account menu vs sidebar), the profile completion calculation, ticket definitions, editable fields, and tab data.
- Confirm whether notifications exist.
- Confirm whether sidebar collapse state should persist.

### Product and compliance

- Approved error and recovery copy.
- Environment/compliance labels.
- Official brand assets for any future surfaces.
- Audit/telemetry requirements.

### Technical

- Browser support matrix.
- Whether CBA uses Next 16/React 19/Tailwind v4. Tailwind here is wired through Turbopack (`@tailwindcss/turbopack`); a PostCSS/webpack setup needs the standard plugin.
- Whether CBA has an existing component library that should replace the vendored primitives.
- Deployment base path.

## 11. Quality gates

- `npm run lint` — clean.
- `npm run typecheck` — clean.
- `npm run build` — success.
- `npm run test:e2e` — 106 passing.
- Manual: light/dark/system, OS theme changes, 320px/mobile/desktop, keyboard-only, 200% zoom, reduced motion.
- Manual: sign-in button disabled with empty/invalid fields; enabled when valid; single loading state.
- Manual: OTP auto-verifies after typing/paste, rejects duplicates, and permits correction + manual retry.
- Manual: sidebar groups expand/collapse; active states; desktop rail; mobile drawer; account menu; header fixed on scroll; profile tabs; all routes.
- Manual: theme selection from the account menu changes immediately and persists in Light/Dark/System.
- Manual: notification unread indicator, individual read, mark-all, persistence, keyboard/outside-click dismissal, dark theme.
- Manual: transaction reports source filters, service filters, overview drill-down, all four source detail routes, period comparisons, zero-baseline states, failure analysis and failed-record filtering, financial unavailable states, CSV exports, sorting, pagination and details dialog.
- Production build: demo panel and recovery shortcuts absent.
- No dead links or cosmetic buttons.
- No raw colours outside tokens.
- No mock notices or credentials in a real production authentication screen.
- Docs updated for any flow/API change.

## 12. Testing notes

Specs:

- `e2e/auth-sign-in.spec.ts`
- `e2e/auth-two-factor.spec.ts`
- `e2e/auth-recovery.spec.ts`
- `e2e/theme.spec.ts`
- `e2e/app-shell.spec.ts` — navigation, profile, placeholders, permissions copy, responsive shell
- `e2e/notifications.spec.ts` — unread state, item/mark-all read, persistence, keyboard/outside-click close, dark theme
- `e2e/transaction-reports.spec.ts` — reconciled metrics, filters, financial availability and gross profit, source separation, drill-down, CSV export, validation, empty/error states, sorting, pagination, details, dark theme, 320px
- `e2e/source-detail-reports.spec.ts` — four source widgets, all source routes, date preservation, service/status table filters, trend mode, empty state, detail export, dark theme, 320px
- `e2e/report-comparisons-failures.spec.ts` — comparison formulas and date adaptation, zero baseline, failure rates, unavailable reasons, mobile failure drill-down, failure trends, overview failure summary
- `e2e/reporting-dashboard.spec.ts` — six-category dashboard, clickable metrics/channels, date filtering, channel failure analysis, category drill-downs, product snapshot, teller operations, dark theme, 320px
- Shared helpers in `e2e/helpers.ts` (including session seeding for shell tests; notification read state is isolated per test context).

When adding flows:

- Prefer role/label selectors over CSS.
- Scope `role="alert"` locators; Next injects a route announcer with the same role.
- Test OTP paste, arrow keys, backspace, auto-advance, auto-verification, duplicate guard, invalid/expired codes.
- The mock verification counter (`cba.prototype.mock.verify-attempts`) is test-only instrumentation; do not carry it into the real adapter.
- Add a real accessibility audit and CI when the repository location is known.

## 13. Definition of done for integration

- Real adapter bound; mock removed from the production path.
- Backend-confirmed recovery and 2FA policies implemented.
- Server-side session and route protection.
- Real roles/permissions wired into navigation and routes.
- Module placeholders replaced by confirmed workflows.
- Profile editing and tab data connected only after requirements are confirmed.
- Real notification adapter integrated or mock notification UI removed; chat only if confirmed.
- Prototype UI, fixtures, mock profile values and storage removed.
- Official copy and brand assets approved.
- Tests updated against the real service and permissions.
- Product and security sign-off recorded.
