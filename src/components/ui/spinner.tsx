import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

function Spinner({
  className,
  label,
}: {
  className?: string;
  /** Visually hidden label announced to assistive technology. */
  label?: string;
}) {
  return (
    <>
      <Loader2
        className={cn("size-4 animate-spin", className)}
        aria-hidden="true"
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </>
  );
}

export { Spinner };
