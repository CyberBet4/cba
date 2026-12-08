# PayRep CBA — Application Frontend

An independent frontend prototype for **PayRep CBA** (Core Banking Application), an internal banking operations product. This repository is the parallel development environment for progressively rebuilding the CBA frontend; it is not connected to the production CBA repository or backend.

The project now covers the complete authentication experience and the initial authenticated application shell: sign in, recovery, reset, 2FA, sidebar navigation, top navigation, overview and staff profile. The Transaction Reports module is implemented as an interactive prototype with clearly labelled illustrative data, four source reports, period-over-period comparison and failure analysis. A central Reporting Dashboard adds six management reporting categories and drill-down pages. Other banking modules are represented as structural route foundations only. No module workflows or real financial data have been invented.

> **Prototype only.** Authentication, recovery, and TOTP verification are simulated by a local mock adapter. No real credentials are verified, no token is secure, and nothing in this repository provides production authentication or authorization. The staff profile summary and all transaction-report data are explicitly labelled mock data.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, TypeScript 5 |
| Styling | Tailwind CSS v4 with semantic CSS variables |
| Components | shadcn/ui pattern, vendored in `src/components/ui` (Radix primitives + CVA) |
| Icons | Lucide |
| Forms | React Hook Form + Zod |
| Theme | `next-themes` — Light, Dark, System (System is the default) |
| Tests | Playwright |
| Queries | TanStack Query deliberately deferred until a real async data layer exists |

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:3000/sign-in>. The root route redirects to `/sign-in`.

### Prototype access (development only)

The development-only panel on the sign-in screen fills:

```text
Email:     operations@payrep.ng
Password:  Cba-demo-2026
2FA code:  123456
```

After the first factor, the UI moves to the two-factor verification view. The playbook for error and recovery scenarios is documented in [docs/modules/authentication.md](docs/modules/authentication.md#7-mock-behaviour).

After requesting password recovery, the confirmation view includes development-only shortcuts that simulate opening a valid or expired recovery email link:

```text
Valid token:    demo-recovery-token
Expired token:  expired-recovery-token
```

The demo panel, recovery shortcuts, and simulated auth codes are **never rendered in a production build**. `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false` hides them during development as well. See [.env.example](.env.example).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm run test:e2e` | Full application Playwright suite |
| `npm run test:e2e:ui` | Playwright interactive mode |

Playwright uses the locally installed Google Chrome (`channel: "chrome"`). It starts a dev server on port 3000, or reuses one already running. If Chrome is unavailable, run `npx playwright install chromium` and remove `channel` from `playwright.config.ts`.

## Routes

| Route | Status | Purpose |
| --- | --- | --- |
| `/` | Ready | Redirects to `/sign-in` |
| `/sign-in` | Ready | Email/password sign-in; approved design baseline |
| `/two-factor` | Ready | Google Authenticator verification; requires a pending challenge |
| `/forgot-password` | Ready | Recovery request, then an inline confirmation view |
| `/reset-password?token=…` | Ready | Token-gated new password, then an inline success view |
| `/overview` | Ready | Executive platform dashboard with KPIs, transaction performance and operational overview |
| `/profile` | Ready | Signed-in staff profile with mock summary and observed tabs |
| `/profile/edit` | Placeholder | Separate profile-edit route pending QA |
| `/customers` | Placeholder | Access requirements and functionality pending QA |
| `/customers/[customerId]` | Ready (illustrative) | Reporting-focused customer profile and mobile app/device information |
| `/devices` | Placeholder | Module foundation pending QA |
| `/devices/models` | Placeholder | Proposed route, not linked in the observed sidebar |
| `/accounting/postings` | Placeholder | Module foundation pending QA |
| `/accounting/unaccounted-transactions` | Placeholder | Module foundation pending QA |
| `/reports` | Ready (illustrative) | Central reporting dashboard across six categories; mock data |
| `/reports/transactions/overview` | Ready (illustrative) | Five-channel transaction overview |
| `/reports/transactions/channels/[channel]` | Ready (illustrative) | Mobile, POS, API/BaaS, USSD and Teller channel reports |
| `/reports/disputes` | Ready (illustrative) | Dispute reporting |
| `/reports/customers` | Ready (illustrative) | Customer reporting |
| `/reports/tier-upgrades` | Ready (illustrative) | Tier upgrade request reporting |
| `/reports/accounts` | Ready (illustrative) | Account reporting |
| `/reports/mobile-app-versions` | Ready (illustrative) | Mobile app version, platform and device monitoring |
| `/reports/products` | Ready (illustrative) | Product configuration reporting |
| `/reports/teller-operations` | Ready (illustrative) | Teller operation breakdown |
| `/reports/transactions` | Ready (illustrative) | Consolidated analytics and four clickable source widgets; mock data, access rules pending QA |
| `/reports/transactions/baas` | Ready (illustrative) | BaaS source report; categories pending discovery |
| `/reports/transactions/mobile-banking` | Ready (illustrative) | Mobile Banking source report with confirmed services |
| `/reports/transactions/pos` | Ready (illustrative) | POS source report; terminal reporting unavailable |
| `/reports/transactions/physical-bank` | Ready (illustrative) | Physical Bank source report; branch reporting unavailable |
| `/system/branding` | Placeholder | Module foundation pending QA |
| `/dashboard` | Compatibility | Redirects to `/overview` |
| any other path | Ready | Branded 404 |

The recovery confirmation and reset success views replace the card content on their existing routes; no modal is used. Email reset-**code** verification is not implemented — the current flow uses a recovery **link/token**, and the code alternative still requires product confirmation.

Module placeholders contain titles, breadcrumbs and pending-QA explanations only. They intentionally do not contain tables, forms, workflows or fabricated data. Transaction Reports and the central Reporting Dashboard are the exceptions: they are explicitly labelled prototypes using illustrative records behind adapter boundaries. See [docs/navigation.md](docs/navigation.md) for confirmed observations versus proposed IA and the permission assumptions, and [docs/modules/reporting-dashboard.md](docs/modules/reporting-dashboard.md) for the reporting model.

## Project structure

```text
src/
├── app/
│   ├── (auth)/                 # Auth route group + shared auth layout
│   │   ├── sign-in/
│   │   ├── two-factor/
│   │   ├── forgot-password/
│   │   └── reset-password/
│   ├── (platform)/             # Authenticated application shell routes
│   │   ├── overview/
│   │   ├── profile/
│   │   ├── customers/
│   │   ├── devices/
│   │   ├── accounting/
│   │   ├── reports/
│   │   └── system/
│   ├── globals.css             # Design tokens + base layer
│   ├── icon.png                # Supplied PayRep favicon
│   ├── layout.tsx              # Fonts, metadata, theme provider
│   └── page.tsx                # Redirect to /sign-in
├── components/
│   ├── auth/                   # AuthLayout, AuthCard, AuthScreenHeader
│   ├── brand/                  # Official PayRep lockup and mark
│   ├── forms/                  # FormField, PasswordInput, OtpInput
│   ├── shell/                  # AppShell, Sidebar, TopNavigation, AccountMenu…
│   ├── theme/                  # Provider + three-way selector
│   └── ui/                     # shadcn-style primitives
├── config/
│   └── navigation.ts           # Sidebar, routes, breadcrumbs, module index
├── features/
│   ├── auth/                   # Auth adapter, forms, session, schemas
│   ├── notifications/          # Bell, panel, mock notification adapter
│   ├── overview/               # Welcome and module cards
│   ├── profile/                # Staff profile, tabs, mock summary
│   ├── reporting/              # Central dashboard, channel/category reports
│   └── transaction-reports/    # Reports types, adapter, analytics, charts, table
├── hooks/
│   └── use-hydrated.ts
├── lib/
│   └── utils.ts
└── public/
    └── payrep-logo-auth.png    # Supplied official logo
```

`features/auth` and `components/shell` depend on shared UI; shared UI and `lib` never depend on auth or module features. Navigation definitions live in `config/navigation.ts` so the shell components remain presentation-only.

## Theme behaviour

- Default preference: **System**.
- Explicit preferences: **Light**, **Dark**, **System**, exposed by a compact three-option control in every app header.
- Manual choices persist in local storage (`cba-theme`) across reloads and navigation.
- System mode responds to operating-system theme changes.
- `next-themes` applies the theme before paint; theme-dependent controls avoid hydration mismatches.

## Branding

The supplied official assets are used directly:

- `public/payrep-logo-auth.png` — 226×46 wordmark used on the navy panel and in a compact navy lockup on light mobile headers.
- `src/app/icon.png` — 46×46 supplied favicon, served by the Next.js app icon convention.

The internal development codename never appears in the interface.

## Documentation

- [docs/PRODUCT.md](docs/PRODUCT.md) — product context, audience, scope, roadmap
- [docs/DESIGN.md](docs/DESIGN.md) — visual language, tokens, typography, accessibility
- [docs/design-system.md](docs/design-system.md) — component inventory and usage contract
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — boundaries, data flow, decisions
- [docs/navigation.md](docs/navigation.md) — confirmed vs proposed navigation, permissions, QA questions
- [docs/authentication-flows.md](docs/authentication-flows.md) — implemented and unconfirmed flows
- [docs/modules/authentication.md](docs/modules/authentication.md) — auth module implementation detail
- [docs/modules/transaction-reports.md](docs/modules/transaction-reports.md) — transaction reports model, financial semantics and QA questions
- [docs/modules/reporting-dashboard.md](docs/modules/reporting-dashboard.md) — central dashboard, category drill-downs and data dependencies
- [docs/developer-handoff.md](docs/developer-handoff.md) — integration guide for the CBA frontend developer

## Review status

| Phase | Scope | Status |
| --- | --- | --- |
| A | Project setup and configuration | Complete |
| B | Design tokens and reusable components | Complete |
| C | Authentication layout | Complete |
| D | Sign-in screen | Approved |
| E | Forgot password and recovery screens | Complete (mock) |
| F | Two-factor verification | Complete (mock) |
| G | Responsive refinement + Playwright suite | Complete for implemented screens (106 tests) |
| H | Initial application shell, navigation, staff profile and notification panel | Complete for frontend foundation |
| I | Transaction Reports analytics, source reports, comparisons and failure analysis | Implemented with illustrative data; QA walkthrough pending |
| J | Central reporting dashboard and category drill-downs | Implemented with illustrative data; QA walkthrough pending |
| J | Module workflows, confirmed permissions and real notifications/chat | Pending QA walkthrough |

The remaining work before any real use is backend integration, confirmation of the official recovery/2FA policies, module workflows, real roles/permissions, profile-edit requirements, and removal of prototype-only UI.

## Shell behaviour

- Desktop/tablet: persistent navy sidebar with grouped disclosures and an expand/collapse control.
- Mobile: the sidebar becomes an accessible navigation drawer.
- Active parent groups and child routes are highlighted; direct URLs open the owning group.
- Top bar: a solid header fixed above scrolling content, with breadcrumbs, notification bell and account menu.
- Staff profile, theme preference (Light / Dark / System) and Sign Out live in the account menu; there is no standalone theme switcher in the shell header.
- Notification bell opens a compact panel with unread indicator, read/unread items, mark-all-as-read, empty state and an explicit mock-data label. State persists across normal interaction and reloads in the prototype.
- There is no chat control or notification management page; chat and full notification requirements await QA clarification.
- All observed modules remain visible. Customer Management shows an access-pending placeholder rather than a fake denial state. Transaction Reports is an implemented illustrative prototype; real access and data rules remain pending QA.
- Transaction Reports keeps Mobile Banking, BaaS, POS and Physical Banking independently attributable, distinguishes transaction value from revenue/fees/costs, and marks unconfirmed source financials as unavailable rather than estimating them.
- The Transaction Reports overview leads with total, successful, value and disputed-transaction KPIs, four channel sections with channel-scoped statuses/disputes, a full-width grouped volume chart, and illustrative dispute resolution analysis.
- Each source widget opens a detail view with summary metrics, period comparison, trends, status breakdown, failure analysis, source-specific activity, financial performance and a source-scoped transaction table. Mobile Banking services are never shown under BaaS, POS or Physical Banking.
- Comparisons use the immediately preceding equivalent date range; success-rate movement is shown in percentage points and zero previous values show “No baseline” instead of a misleading percentage.
- Failure analysis shows failed counts/rates, failed value, trends and Mobile Banking failure-by-service. Failure reasons are shown as unavailable because the current data does not record them.
- Overview and staff profile contain no fabricated financial data; profile summary values and report records are labelled mock data.

## Security note

- No real banking systems are contacted.
- The mock adapter, demo credentials, recovery shortcut, notification fixtures, and browser-stored session are **not security controls**.
- The application shell guard is presentation logic only and must be replaced by server-verified sessions.
- Do not deploy this prototype as a production authentication or banking interface.
