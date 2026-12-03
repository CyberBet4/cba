# Design — PayRep CBA

This document defines the visual language for the CBA frontend. It is the source of truth for colour, type, spacing, elevation, and interaction decisions. Implementation tokens live in [`src/app/globals.css`](../src/app/globals.css).

## 1. Direction

PayRep CBA is an internal banking operations product. It should read as **precise, quiet, and trustworthy** rather than promotional.

Visual references are Supabase and Vercel for discipline, not for copying: near-white surfaces, deep navy type, thin borders, restrained elevation, and one confident accent. The PayRep yellow provides identity and action emphasis; it is never used as a background wash or decorative block.

Principles:

1. **Clarity before decoration.** Every border, shadow, and accent earns its place.
2. **One accent.** Yellow marks the primary action and the brand, nothing else.
3. **Structure through spacing.** Grouping comes from rhythm and alignment, not extra cards or dividers.
4. **Calm density.** Information is scannable without feeling cramped or sparse.
5. **Accessible by default.** Contrast, focus, labels, and error messaging are part of the design, not a later pass.

Avoid: gradients except a single subtle brand-panel glow, oversized illustrations, large saturated yellow areas, excessive rounded corners, and animated flourishes.

## 2. Colour

All UI colour resolves through semantic tokens. Feature code must never use raw hex values or arbitrary Tailwind palette classes.

### Light (default visual reference)

The approved light palette remains the primary design reference. The product
default preference is **System**, so a first visit follows the operating
system; users can explicitly select Light at any time.

| Token | Value | Use |
| --- | --- | --- |
| `--background` | `#FBFCFD` | Page canvas |
| `--foreground` | `#0B1B2D` | Primary type |
| `--card` | `#FFFFFF` | Cards, inputs |
| `--muted-foreground` | `#5A6B7E` | Secondary type, hints |
| `--border` | `#E3E8EF` | Default borders |
| `--border-strong` | `#D2DAE4` | Input and control borders |
| `--primary` | `#FFC629` | Primary action, brand accent |
| `--primary-hover` | `#F5B800` | Primary hover |
| `--primary-foreground` | `#08182A` | Text/icons on yellow |
| `--ring` | `#173A5A` | Focus ring |
| `--destructive` | `#B42318` | Errors |
| `--success` | `#067647` | Success feedback |
| `--warning` | `#B54708` | Prototype/risk notices |
| `--navy-950` | `#061421` | Fixed brand panel |
| `--surface-sunken` | `#F6F8FA` | Inset review panels |

### Dark

| Token | Value |
| --- | --- |
| `--background` | `#0A111B` |
| `--foreground` | `#E9EEF4` |
| `--card` | `#0E1824` |
| `--muted-foreground` | `#93A3B5` |
| `--border` | `#1D2B3C` |
| `--input` | `#26364A` |
| `--ring` | `#8FB4D6` |
| `--surface-sunken` | `#0B1420` |

The navy brand panel (`#061421`) stays constant across themes, so the two-column auth layout keeps its hierarchy in dark mode.

### Contrast (measured)

| Pair | Ratio |
| --- | --- |
| Foreground on background (light) | 16.91:1 |
| Muted foreground on background (light) | 5.33:1 |
| Primary foreground on yellow | 11.38:1 |
| Muted foreground on dark canvas | 7.35:1 |
| Foreground on dark card | 15.32:1 |
| Error text on error surface | 6.05:1 |
| Success text on success surface | 5.40:1 |
| Warning text on warning surface | 5.20:1 |

All body and UI text pairs meet WCAG AA.

## 3. Typography

**Typeface:** Inter (variable, loaded with `next/font`, `display: swap`).
**Monospace:** system monospace for prototype credentials and future OTP digits.

| Role | Size / line height | Weight | Notes |
| --- | --- | --- | --- |
| Brand display | 36px / 1.15 (40px at ≥1280px) | 600 | `-0.03em` tracking; brand panel only |
| Page title | 22px / 1.25 | 600 | `-0.02em` tracking |
| Section title | 14px / 1.4 | 600 | Page/section headings |
| Body | 14px / 1.6 | 400 | General copy |
| Supporting | 13px / 1.55 | 400 | Form help, descriptions |
| Control label | 13px / 1.2 | 500 | Field labels, links |
| Meta / overline | 11–12px / 1.4 | 500–600 | Uppercase overlines at `0.1–0.18em` tracking |

Rules:

- Do not use more than three weights on one screen.
- Avoid type below 11px.
- Long-form text never exceeds ~65 characters per line.
- Numbers in operational tables should use tabular figures when that module is built.

## 4. Spacing

A 4px base scale is used, with these conventions:

| Context | Value |
| --- | --- |
| Inside a control | 12px horizontal, 8px vertical |
| Label to control | 6px |
| Control to error/hint | 6px |
| Between form fields | 20px |
| Heading block to form | 28px |
| Card padding | 24px mobile / 32px desktop |
| Section gap | 24–32px |
| Page gutter | 16px mobile / 32px tablet / 40px desktop |

Alignment is deliberate: the form card and footer share the same `416px` column on desktop.

## 5. Geometry

| Token | Value | Applied to |
| --- | --- | --- |
| `--radius-sm` | 6px | Small inline controls, close buttons |
| `--radius-md` | 8px | Inputs, buttons, selects |
| `--radius-lg` | 10px | Callouts, grouped panels |
| `--radius-xl` | 12px | Auth card, module cards |
| Pill | full | Status badges only |

Cards are **not** nested unnecessarily. A card inside a card requires a functional reason (for example the prototype access review panel is visually inset rather than elevated).

## 6. Borders and elevation

- Default border: 1px `--border`.
- Interactive control border: 1px `--border-strong` / `--input`.
- Dividers: 1px `--border`, used sparingly.
- Shadow `xs`: 1px ambient, for controls.
- Shadow `sm`: card lift, almost imperceptible.
- Shadow `md`: overlays only; not used on the auth screen.

No large glows or multi-layer shadows.

## 7. Layout

### Authentication shell

- Two columns at ≥1024px: **fixed navy brand panel** and **form column**.
- Brand panel uses a 56px engineering grid at 4.5% white opacity and one soft yellow radial glow (≤12% opacity).
- The official PayRep wordmark sits directly on the navy surface at 28px height. Because the supplied wordmark is white, light-surface contexts use a compact navy plaque rather than recolouring or recreating the asset.
- Form column: max width `416px`, vertically centered between a 64px utility bar and a footer.
- Below 1024px: brand panel is replaced by the official lockup in the header; the card keeps its border and spacing.
- The layout supports 320px width without horizontal scrolling.

### Authentication illustration

The two-factor screen opens with a compact 64px illustration above the heading: a smartphone outline containing six yellow verification positions, with a small yellow shield/check badge. It uses only semantic surface, border, foreground, and primary tokens so it works in both themes. It is decorative, has no animation, and does not replace the heading or instructions. No official Google artwork is used or implied.

### Utility bar

- Mobile: official PayRep lockup left, three-way theme control right.
- Desktop: prototype environment badge and theme control right.
- No application navigation is shown during authentication; a user must not be able to leave the flow accidentally.

### Footer

- One row on ≥640px, two compact rows below it.
- Contains only operational information: internal-use notice, authorized-personnel notice, and application version.
- No Help, Support, Language, or Terms links unless a real, approved destination exists.

### Authenticated application shell

- Desktop layout: fixed navy sidebar + flexible content column with a solid 64px header fixed to the top of the content area while the page scrolls.
- Sidebar width: `256px` expanded, `76px` collapsed, with a 200ms width transition. Collapsed labels are hidden; icons remain, and clicking a group expands the sidebar and opens the group.
- The sidebar uses the fixed `#061421` navy surface in both themes, a 1px white/10 border, the official white PayRep lockup, and a “CBA” identifier. Collapsed mode uses the official square mark.
- Section labels are 10px uppercase with wide tracking at white/50. Group labels are 13px medium; child links are 12.5px. Active items use a white/10 surface, white text, and a 3px yellow accent for direct items or a yellow dot for nested items. Hover uses white/5 and focus uses a white/40 ring.
- Header: white card surface in light mode, dark card surface in dark mode, 1px bottom border, full content-column width and a centered inner container aligned to the `1400px` page content. It adjusts with sidebar collapse/expand and never overlaps the sidebar.
- The header top-right contains only the notification bell and staff account menu. The standalone theme switcher is intentionally absent.
- The account menu includes staff avatar/name, My Profile, a compact three-option theme segmented control (Light / Dark / System) and Sign Out. The active theme segment has a distinct surface and ring.
- Top bar: sidebar controls, breadcrumbs (desktop) or current context (small screens), notification bell and account menu. No chat control is included pending QA.
- The notification bell is a 36px bordered icon button with a small PayRep-yellow unread dot. The panel is a 352px popover (max `calc(100vw - 2rem)`) with a 1px border, 12px radius, header, scrollable list and mock-data footer.
- Notification rows use a 32px category icon tile, a 12px medium title, 11px description, 10px timestamp and a small unread dot. Unread rows use a subtle sunken surface; read rows are muted. Read/unread is not communicated by colour alone.
- The notification header shows “Notifications” and the unread count, with a text “Mark all as read” action. No “View all” link exists because no full notifications page is supported.
- Breadcrumbs are 12px muted text with chevrons and a current page in the foreground colour.
- Page content: max width `1400px`, gutters 16/24/32px, vertical padding 24/32px.
- Page headers: 24px semibold title, 13–14px description, optional status badge/action, separated by a 1px border.
- Cards use the existing 12px radius, 1px border, white/card surface, and `shadow-xs`.
- The sidebar footer contains only operational information: authorised-personnel notice and “Internal workspace · Prototype”.
- Mobile (<768px): the sidebar becomes a 286px left drawer (max 85vw) with an overlay, focus management, Escape/overlay/close dismissal, and automatic close on navigation.
- Tablet: persistent collapsible sidebar; content remains single-column or two-column depending on width.
- No fabricated metrics, charts or data panels appear in the shell itself. The Transaction Reports route is the explicitly labelled illustrative analytics surface.

### Transaction Reports

- Page intent: consolidated transaction monitoring and financial analytics, with source identity visible everywhere. The page carries an “Illustrative data” badge and explanatory copy.
- Layout order: page header → filters → active drill-down scope → four KPI cards → four channel sections → full-width stacked volume chart → supporting analytics → period comparison → failure summary → expanded financial summary → source drill-down. The consolidated transaction table, CSV export and Pending Discovery section are not part of this overview.
- The KPI row contains Total Transactions, Successful Transactions, Total Transaction Value and Disputed Transactions. Values use larger 28px figures and generous card padding; failed/pending counts and disputed amount are not in this row.
- Four channel sections replace the compact source widgets. Each shows volume, value, successful/pending/failed counts, disputed count and disputed amount, and opens the source detail view. The layout is two columns on desktop so the sections read as distinct reporting blocks.
- The full-width transaction trend is a grouped daily bar chart by channel: four side-by-side bars per date interval. It uses PayRep yellow, foreground, warning and muted tones, a clear legend, readable axes and custom hover/focus tooltips; no line or stacked chart remains on the overview.
- Supporting analytics are restrained and dependency-free: a compact status pie chart with per-channel tooltip details. The previous source comparison bars were removed. The pie tooltip includes per-channel status counts, total count and percentage. Charts use theme tokens and expose accessible summaries plus hidden data tables where useful.
- Dispute values are labelled illustrative. A compact Dispute Resolution Analysis section follows the transaction chart: four KPI cards, an open/resolved pie, a channel reconciliation table, and a grouped open/resolved bar trend. Trend tooltips list channel counts and the bar total.
- Resolution Trend and the transaction Status Breakdown share a wide row at approximately 65/35 width with equal card heights; the row stacks on smaller screens. The status pie is sized to fit the narrower card without excess whitespace.
- The expanded financial summary shows Revenue, Commissions, Fees and Provider cost as four distinct measures with descriptions and category breakdowns. It does not include a combined gross-profit card on the overview.
- The high-level filter row is intentionally limited to From date, To date and Source, using the same 40px controls as the rest of the shell. Apply/Reset sit at the bottom right; the active drill-down scope is shown in a sunken strip with a clear action.
- Wide report tables scroll inside their card. The page itself must not overflow at 320px.
- Loading uses a muted skeleton that mirrors the real layout; the error state is a single focused alert with Retry.

### Source detail reports

- Detail routes keep the same shell, breadcrumbs and content width. A text back link with an arrow returns to the overview.
- Period comparison uses compact cards with the current value prominent, the previous value beneath it, and a pill indicator with arrow + signed percentage or percentage-point change. Positive uses success tokens, negative uses destructive tokens, zero is neutral, and missing baselines use a dashed neutral pill with “No baseline”. Colour is never the only signal.
- The overview comparison uses four source cards with one row per metric; the detail comparison uses four metric cards. Both use the same indicator language.
- Failure analysis is visually distinct through a restrained destructive icon, failure bar chart and failed-value emphasis, without turning the page into an alert surface.
- Failure summary cards mirror the standard metric-card dimensions. Failure reasons are omitted entirely when no reason data exists; no sample reasons or empty “not captured” cards are shown.
- Failure-by-type uses a compact table with red failed counts as buttons, making the drill into failed records explicit.
- The source is stated in the `h1` and description; pending sources also carry a “Pending discovery” badge beside “Illustrative data”.
- Four equal metric cards cover transaction value, volume, success rate and revenue. Revenue uses an explicit “Unavailable” treatment with a reason when no confirmed data exists.
- Trends and status share a 2:1 grid: the trend card uses a restrained Volume/Value segmented switch, vertical bars and custom tooltips; the status card is a pie chart with segment tooltips and a clickable legend that filters the table.
- Service contribution uses two quiet bar lists (volume and value) followed by the service detail table. Bars use foreground/60 for volume and the yellow primary for value.
- Pending sources replace the service section with a single “Activity breakdown” card containing the unclassified marker, observed totals and a dashed unavailable-state note.
- Financial performance is a single card with six compact measures. Gross margin is a percentage; gross profit is an amount. The two are never conflated.
- The source transaction table repeats the overview table language, with a filter row above it and source attribution in every row. Reference, date, service, customer, amount, status and source are visible; details remain read-only.
- The detail page follows the same light/dark tokens and 320px containment rules as the overview.

### Central Reporting Dashboard

- Dashboard hierarchy: page header → global period filter → four platform metric cards → transaction performance → disputes → customers → accounts → products → teller operations.
- Metric cards are consistent but not all equal-weight: platform metrics and channel widgets use compact cards; trends receive two-thirds width and supporting breakdowns one-third.
- Transaction channel widgets show channel, count, value, success rate and a comparison pill. The five cards wrap from five columns to two/mobile.
- Trend charts are dependency-free SVG with a volume/value segmented switch. Bar breakdowns use restrained foreground or primary fills; status uses success/warning/destructive.
- Disputes, customers, accounts and products use the same card/bar/table language. Inventory metrics are labelled “Current snapshot”; activity metrics say “Selected period”.
- Detail pages share back links, period filters, metric rows, comparison cards, chart grids and record tables. Products intentionally omit the date filter because the page is a current snapshot.
- Failure analysis keeps the destructive icon and red failure bar chart, but remains a reporting surface with no operational actions.
- The central dashboard is not a sidebar item; it is reached from Transaction Reports and `/reports` directly, preserving the existing navigation structure.

### Staff profile

- Staff identity is displayed with an avatar, name, email and a “Staff account” badge clarifying it is not a customer profile.
- Profile completion is a labelled progress bar; mock completion and ticket counts are explicitly marked “Prototype data” with a supporting notice.
- Summary information is limited to total tickets and today’s tickets.
- Tabs use a 2px underline for the active state, not a yellow block; inactive labels are muted.
- Empty tab states use a dashed neutral surface and a short explanation; no fabricated records.
- Editing is a separate route and is clearly marked pending QA.

## 8. Theming

- Three preferences: **System** (default), **Light**, and **Dark**.
- `next-themes` applies the theme class to `<html>` before paint, with `enableSystem` and `enableColorScheme`.
- Manual choices persist in local storage (`cba-theme`) across reloads and navigation.
- System mode listens for operating-system changes; manual choices ignore them.
- Authentication screens expose the theme as a compact three-segment icon group (Light / Dark / System). Each option has a stable accessible label (`Light theme`, etc.) and `aria-pressed`; active state appears only after hydration so server and client markup agree.
- In the authenticated shell, the same three preferences live inside the staff account menu as a compact segmented radio group. There is no standalone theme switcher in the top header. The selected segment uses a surfaced/ringed state and persists immediately through `next-themes`.
- Dark mode is a first-class surface, not an inverted filter: surfaces, borders, muted text, and focus ring all have dedicated values.
- The auth brand panel and application sidebar remain navy in both themes; the shell header uses the card surface for the active theme.
- Light remains the approved visual reference for design review.

## 9. Components and states

The inventory and APIs are documented in [design-system.md](design-system.md).

Interaction rules:

- Every interactive element has hover, focus-visible, active, and disabled treatment where applicable.
- Focus is always visible and uses the ring token; focus outlines are never removed without a replacement.
- The sign-in primary action is disabled until the email format is valid and the password is at least eight characters. The idle-disabled button uses a muted surface and text; the loading button keeps brand emphasis with a spinner and context label.
- Loading buttons keep their label context (`Signing in…`, `Verifying…`, `Updating password…`), show a spinner, become disabled, and expose `aria-busy`.
- Inline errors are tied to controls with `aria-invalid` and `aria-describedby`; the first invalid field receives focus.
- Validation is shown on blur/after interaction, not while an untouched field is empty. Button gating updates as the user types.
- Form-level failures use an alert with `role="alert"` and receive programmatic focus.
- Success is announced with `role="status"`.
- OTP entry uses six visually segmented inputs, auto-advance, backspace correction, arrow/Home/End navigation, and full-code paste/autofill handling.
- Completing the sixth OTP digit automatically submits verification. The Verify button remains as a fallback, is disabled until the code is complete, and both paths share a synchronous in-flight guard.
- Editing a digit of a rejected complete code does not retrigger automatic verification; the user can correct and choose Verify.
- Password requirements are shown as a live checklist using both icon shape and text, never colour alone.
- Motion is limited to 150ms colour/box-shadow transitions and spinners. `prefers-reduced-motion` disables transitions and animations.

## 10. Accessibility baseline

- Semantic landmarks: `header`, `main`, `footer`; skip link to the auth form.
- A single `h1` per screen. The brand-panel statement is decorative copy, not a heading.
- Labels are always visible; placeholders are never the only label.
- Password visibility is a real toggle button with `aria-pressed` and `aria-controls`; recovery screens use field-specific toggle labels.
- Checkbox uses a keyboard-operable Radix control with a real associated label.
- OTP inputs expose a group label and per-digit accessible names (`Digit 1 of 6`); paste, backspace, arrow keys, Home, and End are supported.
- Theme options are exposed as a three-button group with `aria-pressed` on auth screens; the authenticated shell uses a three-option radio group inside the account menu. The active state is not colour-only.
- The header is solid in both themes and remains fixed to the top of the scrolled content; content starts below it.
- Touch targets: controls 40px high; the password toggle is 40px wide; OTP boxes remain usable at 320px.
- Error and success text does not rely on colour alone; icons and text are present.
- Button disabling is not treated as a validation boundary: submitting is still validated, and the backend must enforce credentials and policy.
- Page is usable at 200% zoom and at 320px width.
- Language is set to `en`.
- Shell navigation is labelled; active items use `aria-current="page"`; group disclosures expose `aria-expanded` and `aria-controls`.
- The mobile drawer is a modal dialog with focus management and Escape/close support; focus returns to the trigger on close.
- Breadcrumbs use a labelled `nav`; profile completion uses `progressbar`; profile tabs support Arrow/Home/End keys.
- Account menu actions are keyboard accessible through Radix DropdownMenu.
- Collapsed sidebar icons retain accessible names via visually hidden text and titles.
- The notification bell includes the unread count in its accessible name and opens a labelled Radix Popover. Escape and outside click close it; each item exposes read/unread state in text; unread count updates are announced politely.
- No chat control is present.

## 11. Brand assets and iconography

- The supplied official PayRep logo (`public/payrep-logo-auth.png`, 226×46) is used unmodified. Its wordmark is white, so it is placed directly on the navy brand panel.
- On light or theme-dependent surfaces, the official logo is presented inside a compact navy plaque. Do not recolour, crop, redraw, or substitute the supplied asset.
- The supplied favicon (`src/app/icon.png`, 46×46) is configured through the Next.js app icon convention.
- Lucide only for UI icons.
- 16px icons in controls and buttons; 18–20px in empty states.
- Icons are decorative (`aria-hidden`) unless they carry meaning without text.

## 12. Content voice

- Direct, operational, and calm.
- No exclamation marks, no marketing superlatives, no emoji.
- Errors state what happened and what to do next without revealing whether an account exists.
- Recovery confirmation uses neutral phrasing (“If an account matches…”) and never confirms registration.
- OTP failures distinguish invalid and expired codes without exposing secret material.
- Prototype/mock surfaces are labelled as such; never imply mock authentication is real security.
- The internal codename is excluded from all UI copy.

## 13. Do / don't

**Do**

- Use semantic tokens and existing primitives.
- Align auth screens to the 416px auth column and shared `AuthLayout` / `AuthScreenHeader`.
- Use `PageHeader`, `Card` and the shell content container for workspace screens.
- Keep navigation hierarchy in `src/config/navigation.ts`; do not hardcode it in components.
- Keep yellow for the primary action and small brand accents.
- Use the official logo asset on the navy surface or inside the navy plaque.
- Use the shared footer with only internal, access, and version information.
- Show honest pending-QA states on uninspected modules.
- Verify light, dark, system behaviour, 320px, tablet and desktop.

**Don't**

- Introduce a second accent colour.
- Use yellow as a large background.
- Add decorative gradients, glassmorphism, or oversized corner radii.
- Style each screen independently.
- Add placeholder buttons that suggest functionality that does not exist.
- Invent module tables, workflows, metrics, balances or charts.
- Invent permissions or a fake access-denied experience.
- Invent notification delivery, preferences or a full notification page.
- Add chat or messaging functionality.
- Use raw hex values in components.
- Recolour or recreate the official logo to force it onto a light surface.
- Add Help, Support, Language, or Terms links without an approved destination.
