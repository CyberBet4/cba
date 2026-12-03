"use client";

import { Clock3, Info, Ticket } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import { ProfileHeader } from "@/features/profile/components/profile-header";
import { ProfileTabs } from "@/features/profile/components/profile-tabs";
import { PROTOTYPE_PROFILE } from "@/features/profile/mock-profile-data";

export function ProfileView() {
  const session = usePrototypeSession();

  if (!session) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Profile"
        description="Your staff account, summary information and observed profile tabs."
        actions={<Badge variant="muted">Prototype data</Badge>}
      />

      <ProfileHeader user={session.user} />

      <section aria-labelledby="profile-summary-heading" className="space-y-3">
        <h2
          id="profile-summary-heading"
          className="text-[13px] font-semibold text-foreground"
        >
          Summary
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <span className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                <Ticket className="size-[18px]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                  Total tickets
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-foreground">
                  {PROTOTYPE_PROFILE.totalTickets}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <span className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                <Clock3 className="size-[18px]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                  Today&apos;s tickets
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-foreground">
                  {PROTOTYPE_PROFILE.todayTickets}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-soft p-3.5 text-warning">
          <Info
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <p className="text-[11px] leading-4">
            Profile completion and ticket counts are placeholder values. Their
            calculations, date boundaries and data source are awaiting QA
            confirmation.
          </p>
        </div>
      </section>

      <Card>
        <ProfileTabs />
      </Card>
    </div>
  );
}
