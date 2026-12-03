import { parseDateInput } from "@/features/transaction-reports/lib/format";

export const MAX_DATE_RANGE_DAYS = 366;

export interface DateRangeInput {
  dateFrom?: string;
  dateTo?: string;
}

export function isDateInputValue(value: string | undefined): value is string {
  if (!value) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return parseDateInput(value) !== null;
}

export function validateDateRange(dateFrom: string, dateTo: string) {
  const start = dateFrom ? parseDateInput(dateFrom) : null;
  const end = dateTo ? parseDateInput(dateTo) : null;

  if (start && end && start.getTime() > end.getTime()) {
    return "The start date must be on or before the end date.";
  }

  if (
    start &&
    end &&
    (end.getTime() - start.getTime()) / 86_400_000 > MAX_DATE_RANGE_DAYS
  ) {
    return `The date range cannot exceed ${MAX_DATE_RANGE_DAYS} days.`;
  }

  return null;
}

/** Keeps only valid date strings from untrusted query parameters. */
export function sanitiseDateRange(range?: DateRangeInput) {
  const sanitised = {
    dateFrom: isDateInputValue(range?.dateFrom) ? range.dateFrom : undefined,
    dateTo: isDateInputValue(range?.dateTo) ? range.dateTo : undefined,
  };

  if (
    sanitised.dateFrom &&
    sanitised.dateTo &&
    validateDateRange(sanitised.dateFrom, sanitised.dateTo)
  ) {
    return { dateFrom: undefined, dateTo: undefined };
  }

  return sanitised;
}
