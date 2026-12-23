import { cn } from "@/lib/utils";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({
  name,
  className,
  testId,
}: {
  name: string;
  className?: string;
  testId?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-testid={testId}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-semibold tracking-wide text-secondary-foreground",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
