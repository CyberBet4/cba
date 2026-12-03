/**
 * Compact authenticator illustration composed from semantic tokens.
 * Decorative: the verification heading and copy carry the meaning.
 */
export function AuthenticatorIllustration() {
  return (
    <div
      data-testid="authenticator-illustration"
      aria-hidden="true"
      className="mx-auto mb-5 flex size-16 items-center justify-center rounded-xl border border-border bg-surface-sunken"
    >
      <svg
        viewBox="0 0 48 48"
        className="h-11 w-auto text-foreground"
        fill="none"
      >
        {/* Phone body */}
        <rect
          x="8"
          y="4"
          width="26"
          height="40"
          rx="5.5"
          fill="var(--card)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <rect
          x="11.5"
          y="10"
          width="19"
          height="27"
          rx="2"
          fill="var(--muted)"
          stroke="var(--border)"
          strokeWidth="1"
        />

        {/* Six verification positions on screen */}
        <g fill="var(--primary)">
          <rect x="14.5" y="16" width="3.2" height="3.2" rx="0.8" />
          <rect x="19.7" y="16" width="3.2" height="3.2" rx="0.8" />
          <rect x="24.9" y="16" width="3.2" height="3.2" rx="0.8" />
          <rect x="14.5" y="21.5" width="3.2" height="3.2" rx="0.8" />
          <rect x="19.7" y="21.5" width="3.2" height="3.2" rx="0.8" />
          <rect x="24.9" y="21.5" width="3.2" height="3.2" rx="0.8" />
        </g>

        {/* Subtle authenticator progress line */}
        <rect
          x="14.5"
          y="28.5"
          width="13"
          height="1.6"
          rx="0.8"
          fill="var(--border-strong)"
        />

        {/* Shield with check */}
        <path
          d="M37.5 25.5l7.2 3v5.2c0 4.2-3.1 6.7-7.2 8.1-4.1-1.4-7.2-3.9-7.2-8.1v-5.2l7.2-3z"
          fill="var(--primary)"
          stroke="var(--card)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M34.4 35.2l2.1 2.1 3.9-4"
          stroke="var(--primary-foreground)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Speaker */}
        <rect
          x="17"
          y="7"
          width="8"
          height="1.4"
          rx="0.7"
          fill="var(--border-strong)"
        />
      </svg>
    </div>
  );
}
