import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonLine({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-md bg-muted ${className ?? ""}`} />
  );
}

export function SourceDetailSkeleton() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      data-testid="source-detail-loading"
    >
      <p className="sr-only" role="status">
        Loading source report.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <SkeletonLine className="h-2.5 w-24" />
              <SkeletonLine className="mt-3 h-6 w-28" />
              <SkeletonLine className="mt-2 h-2.5 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={`comparison-${index}`}>
            <CardContent className="p-4">
              <SkeletonLine className="h-2.5 w-24" />
              <SkeletonLine className="mt-3 h-6 w-28" />
              <SkeletonLine className="mt-2 h-2.5 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <SkeletonLine className="h-4 w-36" />
            <SkeletonLine className="h-2.5 w-56" />
          </CardHeader>
          <CardContent>
            <SkeletonLine className="h-[220px] w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SkeletonLine className="h-4 w-32" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <SkeletonLine key={index} className="h-6 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <SkeletonLine className="h-4 w-40" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonLine key={index} className="h-20 w-full" />
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <SkeletonLine className="h-56 w-full lg:col-span-2" />
            <SkeletonLine className="h-56 w-full" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SkeletonLine className="h-4 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonLine key={index} className="h-9 w-full" />
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SkeletonLine className="h-4 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonLine key={index} className="h-9 w-full" />
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SkeletonLine className="h-4 w-44" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 7 }).map((_, index) => (
            <SkeletonLine key={index} className="h-9 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
