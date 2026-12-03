"use client";

import Link from "next/link";
import { Info } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { UserAvatar } from "@/components/shell/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { observedModules } from "@/config/navigation";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import { OverviewModuleCard } from "@/features/overview/components/overview-module-card";

export function OverviewView() {
  const session = usePrototypeSession();

  if (!session) return null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="The internal banking operations workspace for authorised PayRep staff."
      />

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <UserAvatar
              name={session.user.displayName}
              className="size-11 text-[13px]"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                Signed in
              </p>
              <h2 className="mt-1 truncate text-[15px] font-semibold text-foreground">
                Welcome back, {session.user.displayName}
              </h2>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                You are in the internal CBA workspace.
              </p>
            </div>
          </div>

          <Button asChild variant="secondary" className="w-full sm:w-auto">
            <Link href="/profile">Staff profile</Link>
          </Button>
        </CardContent>
      </Card>

      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="modules-heading"
              className="text-base font-semibold tracking-[-0.01em] text-foreground"
            >
              Application modules
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              Modules observed in the current CBA application. Detailed
              workflows are pending QA validation.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {observedModules.map((module) => (
            <OverviewModuleCard key={module.id} module={module} />
          ))}
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-sunken p-4">
        <Info
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-[11px] leading-4 text-muted-foreground">
          This overview intentionally contains no operational metrics, balances
          or activity charts. Module pages are structural foundations until the
          QA walkthrough confirms their data and workflows.
        </p>
      </div>
    </div>
  );
}
