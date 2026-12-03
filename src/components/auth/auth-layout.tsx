import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { PayrepBrand } from "@/components/brand/payrep-brand";
import { ThemeSelect } from "@/components/theme/theme-select";

function AuthBrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-navy-950 lg:flex lg:min-h-svh lg:flex-col lg:justify-between lg:border-r lg:border-white/10 lg:p-12 xl:p-14">
      <div className="auth-grid absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="absolute -top-40 -right-40 size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,198,41,0.12),transparent_65%)]"
      />

      <div className="relative">
        <PayrepBrand inverted />
      </div>

      <div className="relative max-w-[29rem] py-16">
        <div className="mb-6 flex items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-white/50 uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          Core Banking Application
        </div>
        <p className="text-[2.25rem] leading-[1.15] font-semibold tracking-[-0.03em] text-white xl:text-[2.5rem]">
          Core banking,
          <br />
          operated with <span className="text-primary">precision.</span>
        </p>
        <p className="mt-5 max-w-[24rem] text-[15px] leading-6 text-white/55">
          A focused workspace for PayRep&apos;s authorized banking operations
          teams.
        </p>
      </div>

      <div className="relative max-w-[24rem] border-t border-white/10 pt-6">
        <div className="flex gap-3">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-white/40"
            aria-hidden="true"
          />
          <p className="text-xs leading-5 text-white/45">
            Access is restricted to authorized personnel. Sign-in attempts and
            session activity are recorded.
          </p>
        </div>
      </div>
    </aside>
  );
}

/**
 * Shared shell for every authentication screen. The navy brand panel is
 * fixed; the form column is the only variable surface.
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <a
        href="#auth-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md"
      >
        Skip to content
      </a>

      <AuthBrandPanel />

      <div className="flex min-h-svh flex-col bg-background">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-8 lg:px-10">
          <Link
            href="/sign-in"
            className="rounded-sm focus-visible:outline-none lg:hidden"
            aria-label="PayRep CBA sign in"
          >
            <PayrepBrand />
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground lg:inline-flex">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary"
              />
              Prototype environment
            </span>
            <ThemeSelect />
          </div>
        </header>

        <main
          id="auth-main"
          className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:px-10 lg:py-10"
        >
          <div className="w-full max-w-[26rem]">{children}</div>
        </main>

        <footer className="shrink-0 px-4 pb-6 sm:px-8 lg:px-10">
          <div className="mx-auto flex w-full max-w-[26rem] flex-col gap-1.5 text-[11px] leading-4 text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p>© 2026 PayRep. Internal use only.</p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
              Authorized personnel only
              <span aria-hidden="true" className="text-muted-foreground/50">
                ·
              </span>
              v0.2.0
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
