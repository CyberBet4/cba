# Component System — PayRep CBA

The component layer is a vendored shadcn/ui setup: Radix primitives, `class-variance-authority`, `tailwind-merge`, and Tailwind tokens. Components are copied into `src/components/ui` (not consumed from a package), which is the intended shadcn workflow. `components.json` is configured so additional components can be added with the CLI.

Visual rules (colour, type, spacing, elevation) live in [DESIGN.md](DESIGN.md).

## 1. Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Primitives | `src/components/ui` | Unopinionated, reusable controls with token styling |
| Form composites | `src/components/forms` | Field scaffolding, password control, OTP input |
| Auth shell | `src/components/auth` | Shared auth layout, card, screen header |
| Application shell | `src/components/shell` | Authenticated chrome, navigation, headers and account menu |
| Brand | `src/components/brand` | Official PayRep lockup and mark |
| Configuration | `src/config` | Navigation hierarchy, route metadata and breadcrumbs |
| Feature UI | `src/features/*` | Auth, notifications, overview and staff-profile composition |

Dependency direction: `features/* → components/* → lib/*`. Shared components must not import feature code.

## 2. Primitive inventory

### Button

`src/components/ui/button.tsx`

```tsx
<Button variant="default" size="lg">Sign in</Button>
<Button variant="secondary">Use demo credentials</Button>
<Button variant="ghost" size="icon" aria-label="Dismiss">…</Button>
<Button asChild><Link href="/sign-in">Back</Link></Button>
```

| Variant | Appearance | Use |
| --- | --- | --- |
| `default` | Yellow, navy text, thin darker border | One primary action per view |
| `secondary` | White/card surface, strong border | Supporting actions (sign out, back, fill demo) |
| `outline` | Transparent, strong border | Low-emphasis actions on muted surfaces |
| `ghost` | No surface | Icon utilities, dismiss controls |
| `destructive` | Red surface | Destructive confirmation actions |
| `link` | Text-only | Inline navigation, use sparingly |

Sizes: `sm` (32px), `default` (40px), `lg` (44px), `icon` (36px square), `icon-sm` (32px square).

All variants share: 8px radius, visible `focus-visible` ring, 150ms colour transition, disabled opacity and pointer blocking, Lucide icon sizing. Form actions that gate submission may override the disabled opacity and use the muted surface for a clearer disabled state; loading buttons retain brand emphasis.

### Input

`src/components/ui/input.tsx` — 40px high, 8px radius, card surface, token border, focus ring, `aria-invalid` styling, disabled treatment. Use with a `FormField` label and error.

### Label

`src/components/ui/label.tsx` — Radix label, 13px medium, supports `htmlFor`, peer-disabled state.

### Checkbox

`src/components/ui/checkbox.tsx` — Radix checkbox, 16px, 4px radius, checked state uses the yellow accent with navy check. Keyboard operable; must always have a label.

Controlled usage with React Hook Form is required because Radix does not emit native checkbox events:

```tsx
<Controller
  control={control}
  name="remember"
  render={({ field }) => (
    <Checkbox
      id="remember"
      checked={field.value}
      onCheckedChange={(checked) => field.onChange(checked === true)}
      onBlur={field.onBlur}
    />
  )}
/>
```

### Alert

`src/components/ui/alert.tsx` — `error`, `success`, `warning`, `info` variants. Renders `role="alert"` by default; pass `role="status"` for non-urgent success. Always pair with a title and description. Do not use colour alone.

### Badge

`src/components/ui/badge.tsx` — 10px pill with `default`, `secondary`, `outline`, `muted`, `warning`, `success` and `destructive` variants. Used for pending-QA status, prototype labels and transaction outcomes. Never the only carrier of meaning.

### Card

`src/components/ui/card.tsx` — 12px radius, 1px border, card surface and `shadow-xs`. Header/content/footer composition for shell pages, profile summary and placeholders.

### DropdownMenu

`src/components/ui/dropdown-menu.tsx` — Radix DropdownMenu wrappers with token surfaces and highlighted states. Used by the account menu; preserves keyboard navigation and focus return.

### Popover

`src/components/ui/popover.tsx` — portal, collision-aware Radix Popover used by the notification panel. Supports outside-click close, Escape and focus return.

### Select

`src/components/ui/select.tsx` — native `<select>` with the shared 40px control surface, chevron and focus ring. Native semantics preserve keyboard and mobile OS pickers; use `optgroup` for source-scoped service lists. It is intentionally not a Radix listbox.

### Table

`src/components/ui/table.tsx` — composition primitives (`Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`) with a horizontal scroll container, 12px cells, 10px uppercase headers and token borders. Tables own their own overflow so pages do not scroll sideways.

### Dialog

`src/components/ui/dialog.tsx` — Radix Dialog wrappers used by the transaction details inspector. Provides a labelled title/description, focus management, Escape/overlay close and a close control.

### Spinner

`src/components/ui/spinner.tsx` — `Loader2` with reduced-motion support; `aria-hidden` by default, optional visually hidden label.

## 3. Form composites

### FormField

`src/components/forms/form-field.tsx`

```tsx
<FormField
  id="email"
  label="Work email"
  error={errors.email?.message}
  hint="Use your PayRep staff email."
>
  <Input id="email" aria-invalid={…} aria-describedby={…} />
</FormField>
```

Props: `id` (must match the control), `label`, optional `action` (e.g. Forgot password link), `error`, `hint`, `className`, `children`.

The control owns `aria-invalid` and `aria-describedby`; `fieldDescribedBy(id, { error, hint })` generates the matching id. Messages render at 12px with 20px line height; error text is always adjacent to the field.

### PasswordInput

`src/components/forms/password-input.tsx` — wraps `Input` and adds a 40px toggle button. The toggle is `type="button"`, exposes `aria-pressed`, `aria-controls`, and a field-specific `Show/Hide <toggleLabel>` name, and never submits the form. Use `toggleLabel="new password"` or `"password confirmation"` where more than one password field is present.

### OtpInput

`src/components/forms/otp-input.tsx` — controlled six-digit code entry with a group label and per-digit accessible names (`Digit 1 of 6`). Supports auto-advance, backspace correction, arrow keys, Home/End, full-code paste, and autofill/multi-character input. Missing positions are held internally as spaces so editing one box does not shift later digits.

`onComplete(value)` fires when the code first becomes complete or when a full code is pasted/inserted. Editing a digit of an already-complete code does not re-fire it. The parent owns verification; the fallback button remains explicit and disabled until complete.

```tsx
<OtpInput
  id="code"
  label="Verification code"
  value={field.value}
  onChange={field.onChange}
  onComplete={handleAutoComplete}
  error={errors.code?.message}
  invalid={Boolean(errors.code)}
  autoFocus
/>
```

## 4. Auth shell

### AuthLayout

`src/components/auth/auth-layout.tsx`

Provides the complete two-column structure: skip link, navy brand panel (≥1024px), mobile official lockup, three-way theme selector, centered content column, and the operational footer. New auth screens should render inside the `(auth)` route group, which already applies this layout.

### AuthCard

`src/components/auth/auth-card.tsx` — bordered white/near-black card with 12px radius and `shadow-sm`; 24px mobile / 32px desktop padding. Use once per screen for the primary task.

### AuthScreenHeader

`src/components/auth/auth-screen-header.tsx` — shared badge + `h1` + supporting copy block. Every auth screen uses it so heading rhythm and sizes stay identical across sign-in, 2FA, recovery, and reset.

### AuthenticatorIllustration

`src/features/auth/components/authenticator-illustration.tsx` — compact 64px phone + six-code + shield-check composition using semantic tokens. Decorative (`aria-hidden`), no animation, no official Google artwork. Used above the two-factor heading.

### PayrepLogo / PayrepBrand

`src/components/brand/payrep-brand.tsx`

- `PayrepLogo` — the supplied official PNG at 226×46, rendered with `next/image`.
- `PayrepBrand` — official lockup + "CBA" product tag. `inverted` renders the wordmark directly on the navy panel; the default presentation places it inside a compact navy plaque for light or theme-dependent surfaces. Do not recolour the asset.
- `showProduct` hides the CBA tag in dense contexts.

## 5. Application shell

### AppShell

`src/components/shell/app-shell.tsx` — client shell with the prototype session guard, desktop sidebar rail, top navigation, mobile drawer and content container. It renders a loading state until hydration/session resolution and redirects unauthenticated users to `/sign-in`.

### Sidebar / SidebarSection / SidebarItem

`src/components/shell/sidebar.tsx` — config-driven primary navigation. Sections are labelled, groups are disclosures, children are indented links, active items use `aria-current`, and the collapsed rail retains accessible names. The same component renders the mobile drawer.

### TopNavigation

`src/components/shell/top-navigation.tsx` — solid sticky header in the content column; mobile drawer trigger, desktop collapse control, breadcrumbs/current context, notification bell and account menu. There is no standalone theme switcher; no chat control is included.

### Breadcrumbs

`src/components/shell/breadcrumbs.tsx` — labelled navigation derived from `src/config/navigation.ts`; final item uses `aria-current="page"`.

### AccountMenu

`src/components/shell/account-menu.tsx` — staff avatar/name trigger and dropdown containing the staff identity, My Profile, a compact three-option theme radio group (Light/Dark/System) and Sign Out. Sign out clears the prototype session and returns to `/sign-in`.

### MobileNavigation

`src/components/shell/mobile-navigation.tsx` — Radix Dialog drawer (<768px) with overlay, title/description, focus management, Escape/close support and automatic close on navigation.

### PageHeader

`src/components/shell/page-header.tsx` — consistent page `h1`, description, optional badge/action and bottom border.

### ModulePlaceholder

`src/components/shell/module-placeholder.tsx` — honest structural module page with a pending-QA badge, no fabricated tables/forms, an access-pending note for observed restricted modules, and a back-to-overview action. Transaction Reports no longer uses this placeholder; it renders its own illustrative analytics page.

### Navigation configuration

`src/config/navigation.ts` — sidebar sections, route metadata, breadcrumbs, icons and observed-module summaries. It contains no permission rules; restricted status is descriptive only.

## 6. Feature components

### OverviewModuleCard / OverviewView

`src/features/overview/components/` — welcome area and module shortcut cards for observed modules only. No metrics, charts or fabricated records.

### ProfileHeader / ProfileTabs / ProfileView

`src/features/profile/components/` — staff identity, clearly labelled mock completion/ticket values, accessible tabs, and honest empty states. Profile editing is a separate route.

### NotificationBell / notification adapter

`src/features/notifications/` — notification bell and panel, `useNotifications` state hook, `formatNotificationTime`, and a `NotificationAdapter` with `list`, `markRead` and `markAllRead`. The mock adapter persists read IDs in local storage and uses explicit meta/prototype events only. No delivery channel, preferences, view-all page or API is implemented. Chat is excluded.

### Reporting chart primitives

`src/components/charts/` — shared `InteractiveBarChart` (grouped or single-series vertical bars with custom hover/focus tooltips) and `InteractivePieChart` (segmented status chart with tooltips). These are reused by Transaction Reports and the central reporting views.

### Transaction Reports

`src/features/transaction-reports/` — source-separated reporting prototype. Composition:

- `TransactionReportsView` — overview orchestration: draft/active filters, current + previous period fetch, loading/error states, source scope and section order.
- `SourceReportWidgets` — four detailed channel sections with volume, value, status counts, disputed count/amount and detail links.
- `TransactionTrendsBarChart` — full-width stacked daily volume chart by channel.
- `ReportFilters` — date, source, service, status, reference and account/customer fields with a native select.
- `TransactionOverview` / `FinancialSummaryCard` — prominent total transactions/value/disputes/disputed amount KPIs plus revenue, commissions, fees, direct costs and gross profit. Unavailable measures are explicit.
- `SourceBreakdown` / `StatusDistributionCard` — restrained count/value bars and a pie-chart status breakdown. Status rows become filter buttons when handlers are supplied.
- `SourceComparisonTable` — legacy reconciled source table; no longer rendered on the overview.
- `MobileBankingServicesCard` — five confirmed services with success-rate progress bars, rates and confirmed financial columns; rendered only on the Mobile Banking detail page.
- `SuccessRateBar` — shared compact bar with red (<50%), yellow (50–69%) and green (70%+) thresholds, used by Mobile Services and source Success Rate KPIs.
- `PendingSourcePanels` — legacy provisional source cards; no longer rendered on the overview.
- `SourcePeriodComparison` — four source cards comparing current and previous value, volume, success rate and revenue.
- `ComparisonMetricCard` / `ChangeIndicator` — shared current/previous metric presentation with percentage or percentage-point change and direction-aware sentiment.
- `FailureAnalysis` — detail failure section.
- `FailureSummaryMetrics` — failed count, finalised failure rate, failed value and rate change.
- `FailureTrendChart` — failed volume/rate/value chart with grouping and accessible data table.
- `FailureReasonsCard` — metadata-only reason ranking with an explicit not-captured state.
- `FailureByType` — confirmed-category failure table for Mobile Banking; unavailable state for other sources.
- `FailureSummary` — overview source-level failure summary and investigation links.
- `TransactionsTable` — sorting, 10-row pagination, details dialog, empty state and CSV export of the full filtered set.
- `TransactionDetailsDialog` — read-only source/internal identifiers, amount, service, financials and metadata.
- `SortableTableHead` / `TablePagination` — shared sorting and pagination controls for both transaction tables.

Source detail (`components/source-detail/`):

- `SourceDetailView` — shared orchestrator for the four source routes.
- `SourceDetailFilters` — reporting-period filter with validation copy.
- `SourceSummaryMetrics` — four consistent summary cards.
- `SourceTrendChart` — volume/value switch, daily/weekly/monthly grouping, accessible table.
- `MobileServiceContribution` — volume and value contribution bars.
- `PendingSourceBreakdown` — legacy unavailable/pending breakdown component, no longer rendered on source detail pages.
- `SourceFinancialPerformance` — revenue, commissions, fees, direct costs, gross profit and gross margin; rendered only when confirmed financial data exists.
- `SourceTransactionsTable` — search, status/service filters, sorting, pagination, details and filtered export.
- `SourceDetailSkeleton` — loading state.
- `lib/comparison.ts` — previous-period maths, percentage and percentage-point changes, currency comparability.
- `lib/failure.ts` — metadata-only failure-reason extraction.

Configuration lives in `config/sources.ts` (sources/services/statuses) and `config/source-details.ts` (source copy and capabilities). All financial and source rules live in `lib/analytics.ts`; components do not calculate business rules. See [modules/transaction-reports.md](modules/transaction-reports.md).

### Central Reporting Dashboard

`src/features/reporting/` — six-category reporting prototype.

Shared:

- `ReportingMetricCard` — clickable/unclickable metric card with optional comparison badge.
- `ReportingDateFilter` — preset + custom period filter with validation.
- `ReportingComparisonSection` / `ComparisonIndicator` — current, previous, absolute difference and percentage/pp change.
- `ReportingTrendChart` — dependency-free SVG trend with volume/value modes and accessible table.
- `ReportingBarBreakdown` / `ReportingStatusBreakdown` — ranked bars and status distribution.
- `ReportingRecordsTable` — generic searchable, sortable, paginated table with read-only details dialog and table-scoped filters.
- `ChannelLabel`, `ReportingStatusBadge`, `ReportingDetailSkeleton`.

Dashboard/detail:

- `ReportingDashboardView` — platform cards, five channel widgets, transaction performance, disputes, customers, accounts, products and teller operations.
- `TransactionReportingOverviewView` — cross-channel transaction report.
- `TransactionChannelView` — shared five-channel detail view with comparison and failure analysis.
- `ReportingCategoryDetailView` — configurable disputes/customers/tier/accounts/products/teller page.
- `ReportingFailureAnalysis` / `ReportingFailureTrend` — failure summary, trends, unavailable reasons and confirmed-category breakdowns.

Configuration lives in `config/categories.ts`; mock data is isolated in `adapters/mock-reporting-adapter.ts`. See [modules/reporting-dashboard.md](modules/reporting-dashboard.md).

## 7. Auth feedback

### AuthErrorAlert

`src/features/auth/components/auth-alerts.tsx`

Maps `AuthErrorCode` to a title and icon, focuses itself when a new error arrives, renders the adapter-provided message, and offers an optional dismiss action. Dismiss must return focus to a sensible control (the sign-in form returns focus to submit).

### AuthSuccessAlert

Green `role="status"` alert used after successful sign-in or verification while redirecting. Accepts a custom title (for example “Identity verified”).

### PasswordRequirements

`src/features/auth/components/password-requirements.tsx` — live checklist for the documented prototype policy. Each item uses icon shape plus text, with a visually hidden met/not-met state and a polite summary announcement.

### DemoCredentials

`src/features/auth/components/demo-credentials.tsx`

Development-only review aid. Shows the mock account, the simulated 2FA code, a "Mock" badge, a one-click fill action, and an explicit disclaimer. It is never rendered in a production build and can be hidden in development with `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false`. The recovery confirmation has a matching development-only shortcut; both use the same gate.

## 8. Theme

### AppThemeProvider

`src/components/theme/theme-provider.tsx` — client provider, `class` attribute, **System default**, system detection enabled, colour-scheme integration, storage key `cba-theme`, transitions disabled during the switch.

### ThemeSelect

`src/components/theme/theme-select.tsx` — compact three-button group for Light, Dark, and System, used on authentication screens. Buttons use `aria-pressed`, stable accessible labels, and a visible active ring. The authenticated shell exposes the same three preferences as a radio group inside the account menu. The active state is deferred until hydration to keep server/client markup identical; the theme class itself is applied by `next-themes` before paint.

## 9. Additional components for future scope

| Component | Notes |
| --- | --- |
| `StepIndicator` | Only if a future multi-step flow needs explicit progress; current recovery views are linear and labelled. |
| `Toast` | Only if non-blocking confirmations are needed beyond inline status text. Inline alerts remain the default for form errors. |
| Full notification page | Not implemented; the bell panel is the current prototype surface. |
| Chat | Deliberately not implemented pending QA confirmation. |
| Backup-code or alternative 2FA method | Not implemented; requires confirmation that CBA supports it. |
| Email reset-code input | Not implemented; current recovery uses the confirmed-in-this-build link/token model. |

## 10. Adding a shadcn/ui component

`components.json` points at `src/app/globals.css` and the `@/components` aliases.

```bash
npx shadcn@latest add <component>
```

After adding:

1. Re-map any raw Tailwind palette classes to semantic tokens.
2. Verify focus, disabled, error, light, and dark states.
3. Do not let a primitive import from `features/*`.
4. Update this document if the public API or variant set changes.

## 11. Accessibility contract

Every component must preserve:

- Keyboard reachability and a visible focus ring.
- An accessible name (label, `aria-label`, or visible text).
- No colour-only state communication.
- Minimum 40px control height (except inline text links).
- Correct disabled semantics (`disabled` for controls that cannot act).
- No focus traps; focus order follows visual order.
- Announcements for asynchronous results (`role="alert"`/`role="status"`).
- OTP: group label, per-digit names, paste/multi-character insertion, backspace, arrow/Home/End navigation, auto-verification with a single guarded submission path.
- Theme: three explicit options with `aria-pressed`, not a binary toggle.
- Shell: labelled primary navigation, `aria-current` route state, `aria-expanded` groups, labelled modal drawer, labelled breadcrumbs.
- Profile: labelled progressbar, roving-tabindex tabs with Arrow/Home/End support, honest hidden panels.
- Notifications: unread count in the trigger label, labelled popover, per-item read status in text, polite count announcements, Escape/outside-click dismissal.
- Header: solid surface, sticky within the content column, aligned to page content; no content overlap at rest.
- Account menu theme: three labelled `menuitemradio` options with checked state; selecting applies immediately and persists.
- Chat: no chat control is rendered.
- Disabled primary actions are not the only validation boundary; server validation remains required.
- Development-only aids must never render in production builds.

## Motion and modal/drawer transitions

- Shared dialog primitives (`src/components/ui/dialog.tsx`) and `SideDrawer` use CSS transform/opacity motion classes defined in `src/app/globals.css`.
- Modals fade in while scaling from `0.96` and rising 12px, finishing around 220ms ease-out; exit runs around 180ms ease-in with the reverse movement.
- Right-side drawers slide in from the right over 280ms ease-out and exit over 240ms ease-in. The mobile navigation left drawer slides in/out from the left with matching timing.
- Backdrop overlays fade in over 200ms ease-out and fade out over 180ms ease-in.
- `useAnimatedDialogClose` keeps conditionally rendered dialogs/drawers mounted during the exit animation and delays parent unmount until it completes; selection/action state is not committed until the close timing resolves where needed.
- Nested dialogs layer above parent drawers (`z-[45]` modal overlay, `z-50` modal content, `z-40` drawer content/overlay), blocking background drawer interactions during open/exit states.
- Radix Dialog modal behavior provides focus management and background scroll locking while open.
- `prefers-reduced-motion: reduce` removes these dialog/drawer animations and globally shortens other animations/transitions.

