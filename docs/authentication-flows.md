# Authentication Flows — PayRep CBA

Status labels:

- **Implemented** — present in this build and covered by Playwright.
- **Mocked** — implemented in the UI, served by the local mock adapter.
- **Unconfirmed** — requires product/backend confirmation before production.

This document describes user flows, not API contracts. Endpoint paths, payloads, and token mechanics must come from the CBA backend team.

## 1. Sign in and two-factor (Implemented, Mocked)

```text
/sign-in
  │
  ├─ Enter work email + password
  │     ├─ Sign in stays disabled until email is valid and password has 8+ chars
  │     ├─ validation appears on blur, then revalidates on change
  │     └─ no aggressive errors while a field is untouched
  │
  ├─ Submit (enabled only when the gate passes)
  │     ├─ button disabled, spinner, "Signing in…", form aria-busy
  │     └─ authAdapter.signIn()
  │
  ├─ Failure
  │     ├─ focused role="alert" with safe copy
  │     ├─ values preserved (password never logged)
  │     └─ retry without reload
  │
  └─ Success
        ├─ authenticated (possible with a real backend) → session → /overview
        └─ two-factor-required
              ├─ pending challenge stored in sessionStorage
              ├─ no session created yet
              └─ /two-factor

/two-factor
  ├─ compact illustration, heading, instruction, code entry
  ├─ pending challenge missing/expired → /sign-in
  ├─ six-digit code entry (auto-advance, paste, corrections)
  ├─ completing the sixth digit auto-submits
  │     ├─ Verify button is disabled while incomplete and during verification
  │     ├─ auto and manual paths share one in-flight guard
  │     └─ editing a rejected complete code does not retrigger auto-submit
  ├─ authAdapter.verifyTwoFactor()
  │     ├─ invalid → focused alert + field error, user retries
  │     ├─ expired → focused alert, user retries with current code
  │     └─ ok → session stored → success → /overview
  └─ Back to sign in → clear challenge → /sign-in
```

The verification view replaces the sign-in card inside the same authentication shell. It is a route, not a modal, and it is directly protected against missing first-factor state.

### OTP interaction

- Six visually separate boxes with a group label and per-digit accessible names.
- Typing advances automatically; Backspace clears/moves backward.
- Arrow keys, Home, and End move focus.
- A complete six-digit paste or autofill fills all boxes and verifies automatically.
- Completing the final typed digit verifies automatically.
- The Verify button is disabled until all six digits are present and disabled during verification, remaining available for manual retry after a failure.
- Individual digits can be corrected after a rejected code without auto-submitting on each keystroke.
- Disabled and loading states prevent duplicate verification.
- A synchronous in-flight guard covers the auto and manual paths, including rapid paste + click.

### Mock codes

| Code | Result |
| --- | --- |
| `123456` | Verification succeeds |
| `000000` | Simulated expired code |
| Any other six digits | Simulated invalid code |

These are fixtures, not real TOTP values.

## 2. Password recovery request (Implemented, Mocked)

```text
/sign-in → "Forgot password?"
  │
  └─ /forgot-password
        ├─ enter work email
        ├─ validate required + email format
        ├─ submit → authAdapter.requestPasswordReset()
        ├─ network failure → focused alert, form remains
        └─ success → confirmation view on the same route
              ├─ masked email
              ├─ neutral "If an account matches…" copy
              ├─ resend action
              ├─ return to sign-in
              └─ development-only simulated email links
```

Behaviour:

- Empty and malformed emails are rejected inline; valid submissions show loading and cannot repeat while processing.
- The confirmation is neutral for every well-formed address. The mock does not check registration, and the copy never confirms it. This is the UI contract recommended for the backend.
- Resend uses the same adapter and reports success via a polite status message.
- No Help, Support, Language, or Terms links exist without a real destination.

**Unconfirmed:** whether recovery ultimately uses a link, a code, or both. This build implements the link/token path because the reset screen is opened from a recovery link. An email code-entry view is not implemented.

## 3. Password reset (Implemented, Mocked)

```text
/reset-password?token=…
  ├─ server page reads token search param
  ├─ client validates via authAdapter.validateRecoveryToken()
  │     ├─ invalid → link-problem view
  │     ├─ expired → link-problem view
  │     └─ valid → form
  │
  ├─ new password + confirmation
  │     ├─ live requirement checklist
  │     ├─ mismatch and policy errors inline
  │     └─ Update password → authAdapter.resetPassword()
  │
  ├─ backend failure → focused alert; expired/invalid token switches views
  └─ ok:true → "Password updated" view → Return to sign in
```

Prototype password policy (documented, pending backend confirmation):

- At least 12 characters.
- At least one uppercase letter.
- At least one lowercase letter.
- At least one number.
- At least one symbol.

The success view appears only after the adapter resolves successfully. The UI never claims a password changed on a failed request. Direct access with a missing, invalid, or expired token shows an explicit link-problem state and a route to request a new email.

**Unconfirmed:** the official password policy, token lifetime, one-time-use semantics, reset session behaviour, and whether reset should be followed by automatic sign-in or a forced second factor.

## 4. Theme behaviour (Implemented)

| Preference | Behaviour |
| --- | --- |
| System (default) | Follows the operating system; changes live |
| Light | Always light |
| Dark | Always dark |

Manual choices persist in local storage (`cba-theme`) across reloads and navigation. System is stored as a preference, not a frozen resolved value. `next-themes` applies the correct class before paint and `ThemeSelect` waits for hydration before showing the active option.

## 5. Edge cases

| Case | Behaviour | Status |
| --- | --- | --- |
| Session expires in the workspace | Redirect to sign-in | Shell guard only; no expiry notice |
| Direct `/overview` without session | Redirect to `/sign-in` | Implemented (client-side) |
| Direct `/two-factor` without challenge | Redirect to `/sign-in` | Implemented |
| Challenge expires | Redirect to `/sign-in` on next read | Implemented |
| Double submit | Blocked by disabled/loading state and an in-flight ref | Implemented |
| OTP completion | Sixth digit or full paste auto-submits | Implemented |
| Invalid OTP | Focused alert + field error; correction or manual retry | Implemented |
| Expired OTP | Distinct focused alert; retry in place | Implemented |
| Rejected code editing | No auto-submit per keystroke; Verify remains available | Implemented |
| Recovery request for unknown email | Neutral confirmation | Implemented (mock) |
| Recovery network failure | Alert stays on form | Implemented |
| Invalid/expired reset token | Link-problem card, request new email | Implemented |
| Password mismatch | Inline confirmation error | Implemented |
| Password manager/autofill on OTP | Multi-character insertion across boxes | Implemented |
| Reduced motion | Transitions/animations disabled | Implemented |
| Production build | Demo credentials/shortcuts absent | Implemented via env gate |

## 6. Copy guidelines

- Authentication failures: state the action, not the account state. "The email or password you entered is incorrect."
- Locked account: state the lock and next step only if product approves disclosing it.
- Network: separate connectivity from credentials.
- Recovery request: neutral confirmation regardless of account existence.
- OTP: distinguish invalid from expired without exposing secrets.
- Reset: do not say "updated" until the service confirms.
- Never mention the internal codename.
- Never claim mock behaviour is real authentication.

## 7. Backend integration questions

1. Recovery: link, code, or both? What is the sequence and token/code lifetime?
2. Official password policy and on-screen requirement copy.
3. Reset success behaviour: redirect to sign-in, auto-sign-in, or forced 2FA.
4. Is TOTP mandatory for every user? Enrollment and reset process?
5. TOTP window, retries, lockout, and replay protection.
6. Backup codes or trusted devices? (Not implemented.)
7. Session duration, remember-me semantics, and server-side revocation.
8. Exact neutral confirmation copy approved by security/compliance.
9. Rate limiting and the user-facing messages for throttled requests.
10. Whether Google Authenticator is the only supported second factor.

## 8. Integration sequence

1. Confirm the flows and copy above with product/backend.
2. Replace the mock adapter with the real adapter implementation.
3. Move session handling to server-issued httpOnly cookies and server guards.
4. Remove prototype storage, demo panels, and shortcut links.
5. Add backend-enforced rate limits, token validation, and audit events.
6. Expand Playwright coverage against the real service contract.
