# Module — Authentication

Implementation reference for `src/features/auth` and the `(auth)` routes. User-facing flows and unconfirmed backend details live in [../authentication-flows.md](../authentication-flows.md).

## 1. Status

| Screen | Route | Status |
| --- | --- | --- |
| Sign in | `/sign-in` | Implemented, approved, mocked first factor |
| Password recovery request | `/forgot-password` | Implemented, mocked |
| Recovery confirmation | `/forgot-password` (view state) | Implemented, mocked |
| Reset password | `/reset-password?token=…` | Implemented, mocked token validation |
| Password updated | `/reset-password` (view state) | Implemented, mocked |
| Two-factor verification | `/two-factor` | Implemented, mocked TOTP |
| Email reset-code entry | Not routed | Not implemented; link/token flow confirmed in this build |
| Backup codes / alternate 2FA | Not routed | Not implemented; unconfirmed |
| Workspace | `/overview` | Initial application shell (separate module) |

## 2. Module map

```text
src/features/auth/
├── adapters/
│   ├── auth-adapter.ts          # Five-operation interface
│   ├── mock-auth-adapter.ts     # Prototype implementation + fixtures
│   └── index.ts                 # Active adapter binding
├── components/
│   ├── sign-in-form.tsx
│   ├── two-factor-form.tsx
│   ├── forgot-password-form.tsx
│   ├── reset-password-form.tsx
│   ├── password-requirements.tsx
│   ├── auth-alerts.tsx
│   └── demo-credentials.tsx     # Development only
├── hooks/
│   ├── use-prototype-session.ts
│   └── use-pending-two-factor.ts
├── lib/
│   ├── prototype-session.ts
│   ├── pending-two-factor.ts
│   ├── mask-email.ts
│   └── password-policy.ts
├── schemas/
│   ├── sign-in.ts
│   └── recovery.ts              # recovery, reset, 2FA schemas
├── config.ts
└── types.ts
```

Shared components used by the module:

- `components/auth/auth-layout.tsx`
- `components/auth/auth-card.tsx`
- `components/auth/auth-screen-header.tsx`
- `components/forms/form-field.tsx`
- `components/forms/password-input.tsx`
- `components/forms/otp-input.tsx`
- `components/theme/theme-select.tsx`
- `components/ui/*`

## 3. Domain types and adapter

`AuthAdapter` exposes:

```ts
signIn(credentials): Promise<SignInResult>;
verifyTwoFactor(input): Promise<VerifyTwoFactorResult>;
requestPasswordReset(input): Promise<PasswordResetRequestResult>;
validateRecoveryToken(token): Promise<RecoveryTokenValidation>;
resetPassword(input): Promise<ResetPasswordResult>;
```

`SignInResult` distinguishes:

- `authenticated` — optional direct path a real backend may return.
- `two-factor-required` — includes a challenge id, method `totp`, expiry, and masked email.
- failure — stable `AuthErrorCode` plus optional field errors.

Error codes: `invalid_credentials`, `account_locked`, `network_error`, `unexpected`, `invalid_code`, `code_expired`, `invalid_token`, `token_expired`, `weak_password`.

Sessions are only created after a successful second factor (or a direct authenticated result). Transport concerns, endpoint paths, and token formats are not part of this UI contract.

## 4. Screens and view states

### `/sign-in`

- Email/password, visibility toggle, remember-me checkbox.
- Submit stays disabled until the email format is valid and the password is at least eight characters; the button has a distinct muted idle-disabled state.
- Validation runs on blur and on change after interaction, so untouched fields do not show errors.
- On `two-factor-required`: store pending challenge, navigate to `/two-factor`.
- On direct `authenticated`: store session, show success, redirect to `/overview`.

### `/two-factor`

- Reads a pending challenge from sessionStorage after hydration.
- Missing/expired challenge → `/sign-in`.
- Compact phone/shield illustration, then heading, instruction, six-digit OTP, Verify, back — in that order.
- Completing the sixth digit (or inserting a full code) verifies automatically.
- The Verify button is disabled until the code is complete and during verification; it remains available after a failed attempt for manual retry.
- A synchronous in-flight ref is the single entry point for auto and manual submission, preventing duplicate adapter calls.
- Editing a rejected complete code does not auto-submit on every keypress; the user can correct and press Verify.
- Successful verification → session → `/overview`.
- Back to sign-in clears the challenge.
- Challenge is retained until redirect after success so the success view can render.

### `/forgot-password`

- Request form: email validation, loading, network error, focused alert.
- Success switches to an inline confirmation view: masked email, neutral copy, resend, return to sign-in, development-only simulated email links.
- Refreshing the route returns to the form; the email is not put in the URL.

### `/reset-password?token=…`

- The server page reads the token and passes it to the client view.
- Client validates the token through the adapter before showing the form.
- Invalid/expired → link-problem view with “Request a new recovery email”.
- Valid → new password + confirmation, requirements checklist, visibility toggles, loading, errors.
- Success → inline “Password updated” view with return-to-sign-in.
- No automatic sign-in.

## 5. Theme

- System is the default; Light and Dark are manual overrides.
- `ThemeSelect` is a three-button group (Sun/Moon/Monitor) with `aria-pressed` and stable labels.
- Manual choice persists under `cba-theme`; system selection follows OS changes.
- Active UI waits for hydration; `next-themes` applies the theme class before paint.
- Auth layout, cards, inputs, alerts, OTP boxes, links, and footer all use semantic tokens and were verified in both themes.

## 6. Pending challenge and session

### Pending two-factor

- Key: `cba.prototype.two-factor.v1` (sessionStorage only).
- Shape: challenge + remember preference.
- Expires with the challenge (10 minutes in the mock).
- Stable cached snapshot for `useSyncExternalStore`.
- Cleared on back, after success redirect, or when invalid/expired.

### Session

- Key: `cba.prototype.session.v1`.
- `remember=false` → sessionStorage; `remember=true` → localStorage.
- 12-hour mock expiry.
- `usePrototypeSession` uses a stable cached snapshot and synchronises across tabs.
- Sign out clears both stores and redirects.
- **Production:** replace with httpOnly cookies and server-side authorization.

## 7. Mock behaviour

| Operation | Mock behaviour |
| --- | --- |
| Sign in | `operations@payrep.ng` / `Cba-demo-2026` → 2FA required |
| Invalid credentials | Any other email/password → generic failure |
| Locked account | `locked@payrep.ng` + demo password → locked error |
| Service failure | `offline@payrep.ng` + demo password → network error |
| TOTP success | `123456` |
| TOTP expired | `000000` |
| TOTP invalid | Any other six digits |
| Recovery request | Any valid email → neutral success (masked email returned) |
| Recovery network error | `offline@payrep.ng` |
| Valid reset link | `demo-recovery-token` |
| Expired reset link | `expired-recovery-token` |
| Invalid reset token | Any other/missing value |
| Reset success | Valid token → ok after simulated latency |

Latency is deliberate (350–1050ms) so loading and disabled states are reviewable. Tokens are prefixed `mock_`; no secret material exists. The mock does not check real TOTP values, email registration, password history, or one-time token use.

The mock increments a sessionStorage counter (`cba.prototype.mock.verify-attempts`) per verification call. It is prototype test instrumentation used to prove auto/manual submission never double-fires; it has no effect on authentication behaviour.

## 8. Validation and password policy

- Sign-in email: required, trimmed, valid, ≤254 characters.
- Sign-in password: required, 8–128 characters. The submit gate mirrors this; server validation remains authoritative.
- Recovery email: required, valid, ≤254 characters.
- TOTP: exactly six digits.
- New password: 12+ characters, uppercase, lowercase, number, symbol.
- Confirmation: required and must match.

The prototype policy lives in `lib/password-policy.ts`; the checklist and Zod schema share the same rules. **The official CBA policy must be confirmed before production.**

## 9. OTP input behaviour

- Controlled six-box input; parent holds a string with positional gaps.
- Auto-advance after a digit; Backspace clears or moves backward.
- Arrow keys, Home, and End move focus.
- Full-code paste/autofill fills all boxes; multi-character input is distributed.
- Editing one digit never shifts later digits.
- Completing the code triggers `onComplete`; typing the sixth digit and pasting a full code both auto-verify.
- Editing a digit of an already-complete rejected code does not call `onComplete` again.
- Disabled and error states are visual and accessible.
- The Verify button is a fallback, disabled until complete, and shared with the auto path through an in-flight guard.

## 10. Accessibility

- Visible labels and group label for OTP; per-digit accessible names.
- `aria-invalid` + `aria-describedby` for field errors.
- Form-level alerts use `role="alert"` and receive focus.
- Success and resend confirmations use polite status regions.
- Loading buttons are disabled and expose `aria-busy` and a live status.
- Recovery and reset success headings receive focus on view change.
- Password toggles have field-specific accessible names.
- Theme options expose all three choices with `aria-pressed`.
- No colour-only state communication in ticket lists, requirements, or errors.
- Skip link, landmarks, and a single `h1` per screen.
- 320px verified for sign-in, 2FA, recovery, and reset.

## 11. Development-only UI

`showDemoCredentials` is true only when:

- `NODE_ENV !== "production"`, and
- the mock adapter is active, and
- `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS !== "false"`.

It gates:

- the demo credentials + 2FA code panel on sign-in,
- the OTP hint on `/two-factor`,
- the simulated valid/expired email links on recovery confirmation.

A production build does not render these panels. See `.env.example`.

## 12. Tests

- `e2e/auth-sign-in.spec.ts` — gated submit button, blur validation, password toggle, loading/error, locked account, full journey, remember-me, 320px.
- `e2e/auth-two-factor.spec.ts` — challenge gating, direct-access redirect, illustration, keyboard/paste/correction, automatic verification, button gating, duplicate-request guard, invalid/expired codes, back path, success, 320px.
- `e2e/auth-recovery.spec.ts` — request validation, neutral confirmation, resend, network failure, policy, mismatch, success, toggle labels, expired/invalid tokens, 320px.
- `e2e/theme.spec.ts` — system default, OS changes, manual overrides, persistence, return to System.

**36 authentication tests; 59 total project tests.** Run `npm run test:e2e`.

## 13. Integration checklist

- [ ] Confirm recovery link vs code, sequence, expiry, and resend policy.
- [ ] Confirm official password policy and copy.
- [ ] Confirm TOTP policy (mandatory? backup codes? trusted devices?).
- [ ] Implement the real adapter against the backend contract.
- [ ] Replace the binding in `adapters/index.ts`.
- [ ] Move sessions to httpOnly cookies; remove prototype storage.
- [ ] Server-side guard for `/overview` and future modules.
- [ ] Enforce rate limits, token single-use, TOTP replay protection.
- [ ] Remove `DemoCredentials` and recovery shortcuts.
- [ ] Confirm environment labels/compliance copy.
- [ ] Expand tests against the real service.

## 14. Known limitations

- No backend or real security; all five adapter operations are mocked.
- Recovery uses a link/token; email code verification is not implemented.
- Password policy is provisional.
- TOTP codes and reset tokens are fixtures.
- No backup codes, trusted devices, or alternate factors.
- The initial application shell is separate from authentication; its guard is client-side in the prototype.
- Prototype session/challenge state is client-editable.
