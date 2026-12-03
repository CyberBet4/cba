/**
 * Prototype password policy.
 *
 * The CBA backend team must confirm the official policy before integration.
 * This rule set is explicit so the frontend does not silently invent strength
 * requirements at the point of submission.
 */
export const PASSWORD_MIN_LENGTH = 12;

export interface PasswordRequirement {
  id: string;
  label: string;
  test: (value: string) => boolean;
}

export const passwordRequirements: PasswordRequirement[] = [
  {
    id: "length",
    label: `At least ${PASSWORD_MIN_LENGTH} characters`,
    test: (value) => value.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: "uppercase",
    label: "One uppercase letter",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: "lowercase",
    label: "One lowercase letter",
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: "number",
    label: "One number",
    test: (value) => /\d/.test(value),
  },
  {
    id: "symbol",
    label: "One symbol",
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

export function unmetPasswordRequirements(value: string) {
  return passwordRequirements.filter((requirement) => !requirement.test(value));
}

export const PASSWORD_POLICY_SUMMARY =
  "Use 12 or more characters with uppercase, lowercase, a number, and a symbol.";
