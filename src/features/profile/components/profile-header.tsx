import Link from "next/link";
import { Pencil } from "lucide-react";

import { UserAvatar } from "@/components/shell/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AuthUser } from "@/features/auth/types";
import { PROTOTYPE_PROFILE } from "@/features/profile/mock-profile-data";

export function ProfileHeader({ user }: { user: AuthUser }) {
  const completion = PROTOTYPE_PROFILE.completionPercentage;

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <UserAvatar
              name={user.displayName}
              className="size-14 text-[15px]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold tracking-[-0.01em] text-foreground">
                  {user.displayName}
                </h2>
                <Badge variant="outline">Staff account</Badge>
              </div>
              <p className="mt-1 break-all text-[13px] text-muted-foreground">
                {user.email}
              </p>
              <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
                This profile belongs to the signed-in staff member. It is not a
                customer profile.
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-end xl:w-auto xl:items-center xl:gap-8">
            <div className="w-full sm:w-56">
              <div className="flex items-center justify-between gap-3 text-[11px]">
                <span className="font-medium text-foreground">
                  Profile completion
                </span>
                <span className="font-semibold text-foreground">
                  {completion}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Profile completion"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={completion}
                aria-valuetext={`${completion}% complete`}
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-200"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-muted-foreground">
                Calculation pending QA validation.
              </p>
            </div>

            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/profile/edit">
                <Pencil className="size-4" aria-hidden="true" />
                Edit profile
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
