import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonLine({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-md bg-muted ${className ?? ""}`} />
  );
}

function SkeletonCard({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <SkeletonLine className="h-4 w-40" />
        <SkeletonLine className="h-2.5 w-56" />
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

export function TransactionReportSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" data-testid="report-loading">
      <p className="sr-only" role="status">
        Loading transaction reports.
      </p>

      <Card>
        <CardHeader>
          <SkeletonLine className="h-4 w-40" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={index}>
                <SkeletonLine className="h-2.5 w-20" />
                <SkeletonLine className="mt-2 h-6 w-24" />
                <SkeletonLine className="mt-2 h-2.5 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <SkeletonCard>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index}>
              <SkeletonLine className="h-2.5 w-20" />
              <SkeletonLine className="mt-2 h-5 w-24" />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <SkeletonCard key={index}>
            {Array.from({ length: 3 }).map((__, row) => (
              <div key={row}>
                <div className="flex justify-between gap-4">
                  <SkeletonLine className="h-2.5 w-24" />
                  <SkeletonLine className="h-2.5 w-12" />
                </div>
                <SkeletonLine className="mt-2 h-1.5 w-full" />
              </div>
            ))}
          </SkeletonCard>
        ))}
      </div>

      <SkeletonCard>
        {Array.from({ length: 3 }).map((_, index) => (
          <SkeletonLine key={index} className="h-9 w-full" />
        ))}
      </SkeletonCard>

      <SkeletonCard>
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonLine key={index} className="h-9 w-full" />
        ))}
      </SkeletonCard>

      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <SkeletonCard key={index}>
            <SkeletonLine className="h-16 w-full" />
            <SkeletonLine className="h-16 w-full" />
          </SkeletonCard>
        ))}
      </div>

      <SkeletonCard>
        {Array.from({ length: 6 }).map((_, index) => (
          <SkeletonLine key={index} className="h-9 w-full" />
        ))}
      </SkeletonCard>
    </div>
  );
}
