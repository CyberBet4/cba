import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PayrepBrand } from "@/components/brand/payrep-brand";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-4 py-12">
      <PayrepBrand />
      <p className="mt-10 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        404
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-center text-sm leading-6 text-muted-foreground">
        The page you requested does not exist in this prototype build.
      </p>
      <Button asChild variant="secondary" className="mt-6">
        <Link href="/sign-in">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to sign in
        </Link>
      </Button>
    </main>
  );
}
