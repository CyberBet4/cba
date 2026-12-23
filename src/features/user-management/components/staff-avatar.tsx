import { cn } from "@/lib/utils";

const STAFF_AVATAR_TONES = [
  {
    id: "accent",
    className: "border-primary-border bg-accent text-accent-foreground",
  },
  {
    id: "secondary",
    className: "border-border bg-secondary text-secondary-foreground",
  },
  {
    id: "success",
    className: "border-success-border bg-success-soft text-success",
  },
  {
    id: "warning",
    className: "border-warning-border bg-warning-soft text-warning",
  },
] as const;

export function getStaffInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join("").toUpperCase();
  }
  return `${Array.from(parts[0])[0] ?? ""}${
    Array.from(parts[parts.length - 1])[0] ?? ""
  }`.toUpperCase();
}

function staffAvatarTone(staffId: string) {
  let hash = 2166136261;
  for (let index = 0; index < staffId.length; index += 1) {
    hash ^= staffId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return STAFF_AVATAR_TONES[(hash >>> 0) % STAFF_AVATAR_TONES.length];
}

export function StaffAvatar({
  staffId,
  fullName,
  className,
}: {
  staffId: string;
  fullName: string;
  className?: string;
}) {
  const initials = getStaffInitials(fullName);
  const tone = staffAvatarTone(staffId);
  return (
    <span
      aria-hidden="true"
      data-testid={`staff-avatar-${staffId}`}
      data-avatar-initials={initials}
      data-avatar-tone={tone.id}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold tracking-[0.02em] leading-none uppercase",
        tone.className,
        className,
      )}
    >
      {initials}
    </span>
  );
}
