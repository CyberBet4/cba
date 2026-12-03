import Link from "next/link";
import { Construction, Info } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getRouteMeta } from "@/config/navigation";

/**
 * Structural module page. It deliberately contains no fabricated data,
 * tables, forms, or workflows.
 */
export function ModulePlaceholder({ path }: { path: string }) {
  const meta = getRouteMeta(path);

  if (!meta) return null;

  const Icon = meta.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.title}
        description={meta.description}
        actions={
          <Badge variant={meta.accessPending ? "warning" : "muted"}>
            {meta.accessPending ? "Access pending QA" : "Pending QA"}
          </Badge>
        }
      />

      <Card className="max-w-3xl">
        <CardContent className="p-6 sm:p-8">
          <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
            <Icon className="size-[18px]" aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-base font-semibold tracking-[-0.01em] text-foreground">
            Module foundation only
          </h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-muted-foreground">
            The route, workspace shell and breadcrumb are in place. Tables,
            forms and workflows have not been implemented because this module
            has not been inspected. No data has been fabricated for this
            screen.
          </p>

          {meta.accessPending ? (
            <div className="mt-5 flex items-start gap-3 rounded-lg border border-warning-border bg-warning-soft p-3.5">
              <Info
                className="mt-0.5 size-4 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div className="text-[12px] leading-5 text-warning">
                <p className="font-medium">Access is awaiting validation</p>
                <p className="mt-0.5">
                  The current staging account could not access this module.
                  Access requirements and functionality are awaiting the QA
                  walkthrough. This screen is not a real authorization
                  response.
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-5 flex items-start gap-2.5 text-[11px] leading-4 text-muted-foreground">
            <Construction
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <p>
              Detail will be added after the module is reviewed against the
              existing CBA staging environment.
            </p>
          </div>

          <Button asChild variant="secondary" className="mt-6">
            <Link href="/overview">Back to overview</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
