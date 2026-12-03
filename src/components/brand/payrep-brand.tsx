import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Official PayRep lockup. The supplied asset has a white wordmark, so it is
 * rendered directly on the navy brand surface and inside a compact navy
 * plaque whenever it must sit on a light or theme-dependent surface.
 */
export function PayrepLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/payrep-logo-auth.png"
      alt="PayRep"
      width={226}
      height={46}
      priority={priority}
      className={cn("w-auto", className)}
    />
  );
}

/** Official PayRep mark from the supplied favicon, for compact surfaces. */
export function PayrepMark({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/icon.png"
      alt="PayRep"
      width={46}
      height={46}
      priority={priority}
      className={cn("size-8 rounded-[9px]", className)}
    />
  );
}

interface PayrepBrandProps {
  className?: string;
  /** Use the unboxed lockup when it sits directly on the navy brand panel. */
  inverted?: boolean;
  /** Hide the "CBA" product tag in dense contexts. */
  showProduct?: boolean;
}

export function PayrepBrand({
  className,
  inverted = false,
  showProduct = true,
}: PayrepBrandProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {inverted ? (
        <PayrepLogo className="h-7" priority />
      ) : (
        <span className="inline-flex items-center rounded-md bg-navy-950 px-2 py-1.5 shadow-xs">
          <PayrepLogo className="h-[18px]" />
        </span>
      )}

      {showProduct ? (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "mx-0.5 h-4 w-px",
              inverted ? "bg-white/15" : "bg-border",
            )}
          />
          <span
            className={cn(
              "text-[11px] leading-none font-medium tracking-[0.14em] uppercase",
              inverted ? "text-white/55" : "text-muted-foreground",
            )}
          >
            CBA
          </span>
        </>
      ) : null}
    </span>
  );
}
