export type CurrencyTotals = Record<string, number>;

export function formatCurrency(minor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

export function formatCurrencyTotals(
  totals: CurrencyTotals,
  options?: { includeZero?: boolean },
) {
  const entries = Object.entries(totals).filter(
    ([, minor]) => options?.includeZero || minor !== 0,
  );
  if (entries.length === 0) return "—";

  return entries
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, minor]) => formatCurrency(minor, currency))
    .join(" · ");
}

export function formatDateTime(timestamp: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function formatDate(timestamp: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function formatShortDate(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date(year, month - 1, day));
}

export function formatPercent(value: number, total: number) {
  if (total === 0) return "0%";
  return `${Math.round((value / total) * 100)}%`;
}

export function maskAccount(accountNumber: string) {
  if (accountNumber.length <= 6) return accountNumber;
  return `${accountNumber.slice(0, 3)}••••${accountNumber.slice(-3)}`;
}

export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return phone;
  return `+${digits.slice(0, 3)} ${digits.slice(3, 6)} ••• ${digits.slice(-4)}`;
}

export function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateInput(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function localDateKey(timestamp: string) {
  return toDateInputValue(new Date(timestamp));
}

export function getDefaultReportingRange() {
  const today = new Date();
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 29,
  );

  return {
    dateFrom: toDateInputValue(start),
    dateTo: toDateInputValue(today),
  };
}
