import { Card, CardContent, CardHeader } from "@/components/ui/card";

function Line({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-muted ${className ?? ""}`} />;
}

export function ReportingDetailSkeleton() {
  return (
    <div className="space-y-6" data-testid="reporting-detail-loading" aria-busy="true">
      <p className="sr-only" role="status">
        Loading reporting detail.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <Line className="h-2.5 w-24" />
              <Line className="mt-3 h-7 w-28" />
              <Line className="mt-2 h-2.5 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={`comparison-${index}`}>
            <CardContent className="p-4">
              <Line className="h-2.5 w-20" />
              <Line className="mt-3 h-6 w-24" />
              <Line className="mt-2 h-2.5 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <Line className="h-4 w-40" />
          </CardHeader>
          <CardContent>
            <Line className="h-56 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Line className="h-4 w-32" />
          </CardHeader>
          <CardContent>
            <Line className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <Line className="h-4 w-44" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 7 }).map((_, index) => (
            <Line key={index} className="h-9 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
