/**
 * Hides the local part of an email while keeping it recognisable.
 * Used for recovery confirmation and two-factor context.
 */
export function maskEmail(email: string): string {
  const normalized = email.trim();
  const atIndex = normalized.lastIndexOf("@");

  if (atIndex <= 0) return normalized;

  const local = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex);

  if (local.length <= 2) {
    return `${local.slice(0, 1)}•••••${domain}`;
  }

  return `${local.slice(0, 1)}•••••${domain}`;
}
