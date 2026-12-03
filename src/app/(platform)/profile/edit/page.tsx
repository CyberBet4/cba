import type { Metadata } from "next";
import Link from "next/link";
import { Pencil } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/profile/edit"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function EditProfilePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.title}
        description={meta.description}
        actions={<Badge variant="muted">Pending QA</Badge>}
      />

      <Card className="max-w-3xl">
        <CardContent className="p-6 sm:p-8">
          <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
            <Pencil className="size-[18px]" aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-base font-semibold tracking-[-0.01em] text-foreground">
            Profile editing awaits validation
          </h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-muted-foreground">
            The observed staff profile includes an edit action, but the editable
            fields, validation rules and permissions have not been confirmed.
            This route is intentionally separate from the profile display and
            contains no form until those requirements are known.
          </p>

          <Button asChild variant="secondary" className="mt-6">
            <Link href="/profile">Back to staff profile</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
