import type { Invoice } from "./invoices.ts";
import { invoiceStatus, type InvoiceStatus } from "./invoice-status.ts";

export type InvoiceRow = {
  invoice: Invoice;
  status: InvoiceStatus;
};

export type StatusFilter = "all" | InvoiceStatus;

export type DateRangeFilter = "nov" | "nov-first" | "nov-second" | "all";

export type InvoiceFilter = {
  status: StatusFilter;
  query: string;
  dateRange: DateRangeFilter;
};

export type InvoiceSummary = {
  totalCents: number;
  count: number;
  byStatus: Record<InvoiceStatus, { count: number; totalCents: number }>;
  receiptsSent: number;
  collectionRate: number;
  averageCents: number;
};

export type CustomerSummary = {
  customer: string;
  email: string | null;
  invoiceCount: number;
  totalCents: number;
  paidCents: number;
  outstandingCents: number;
  overdueCount: number;
  latestActivity: string;
};

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: "Paid",
  open: "Open",
  overdue: "Overdue",
};

const DATE_RANGES: Record<Exclude<DateRangeFilter, "all">, readonly [string, string]> = {
  nov: ["2026-11-01", "2026-11-30"],
  "nov-first": ["2026-11-01", "2026-11-15"],
  "nov-second": ["2026-11-16", "2026-11-30"],
};

/** Format integer cents as a US dollar currency string. */
export function formatMoney(cents: number): string {
  return usdFormatter.format(cents / 100);
}

/** Format an ISO YYYY-MM-DD date as a short month and day in UTC. */
export function formatShortDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Format an ISO YYYY-MM-DD date with year in UTC. */
export function formatLongDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Add whole UTC days to an ISO YYYY-MM-DD date string. */
export function addDaysIso(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Pair each invoice with its status computed by invoiceStatus(). */
export function buildRows(list: readonly Invoice[], today: Date): InvoiceRow[] {
  return list.map((invoice) => ({
    invoice,
    status: invoiceStatus(invoice, today),
  }));
}

/** Check whether an invoice's issue date falls within the selected filter range. */
export function matchesDateRange(invoice: Invoice, dateRange: DateRangeFilter): boolean {
  if (dateRange === "all") return true;
  const [start, end] = DATE_RANGES[dateRange];
  return invoice.issuedOn >= start && invoice.issuedOn <= end;
}

/** Filter invoice rows by date range, status, and search query. */
export function filterRows(rows: readonly InvoiceRow[], filter: InvoiceFilter): InvoiceRow[] {
  const needle = filter.query.trim().toLowerCase();
  return rows.filter(({ invoice, status }) => {
    if (!matchesDateRange(invoice, filter.dateRange)) return false;
    if (filter.status !== "all" && status !== filter.status) return false;
    if (!needle) return true;
    const haystack = `${invoice.number}\0${invoice.customer}\0${invoice.memo ?? ""}`.toLowerCase();
    return haystack.includes(needle);
  });
}

/** Compute invoice totals, status breakdown, receipt counts, and collection KPIs. */
export function summarizeRows(rows: readonly InvoiceRow[]): InvoiceSummary {
  const byStatus: InvoiceSummary["byStatus"] = {
    paid: { count: 0, totalCents: 0 },
    open: { count: 0, totalCents: 0 },
    overdue: { count: 0, totalCents: 0 },
  };
  let totalCents = 0;
  let receiptsSent = 0;

  for (const { invoice, status } of rows) {
    totalCents += invoice.amountCents;
    byStatus[status].count += 1;
    byStatus[status].totalCents += invoice.amountCents;
    if (invoice.receiptSent) receiptsSent += 1;
  }

  const count = rows.length;
  return {
    totalCents,
    count,
    byStatus,
    receiptsSent,
    collectionRate: totalCents === 0 ? 0 : Math.round((byStatus.paid.totalCents / totalCents) * 100),
    averageCents: count === 0 ? 0 : Math.round(totalCents / count),
  };
}

/** Aggregate customer billing totals and status counts from invoice rows. */
export function summarizeCustomers(rows: readonly InvoiceRow[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();

  for (const { invoice, status } of rows) {
    const activity = invoice.paidOn ?? invoice.issuedOn;
    const existing = map.get(invoice.customer);
    if (!existing) {
      map.set(invoice.customer, {
        customer: invoice.customer,
        email: invoice.email ?? null,
        invoiceCount: 1,
        totalCents: invoice.amountCents,
        paidCents: status === "paid" ? invoice.amountCents : 0,
        outstandingCents: status === "paid" ? 0 : invoice.amountCents,
        overdueCount: status === "overdue" ? 1 : 0,
        latestActivity: activity,
      });
      continue;
    }

    if (!existing.email && invoice.email) existing.email = invoice.email;
    existing.invoiceCount += 1;
    existing.totalCents += invoice.amountCents;
    if (status === "paid") existing.paidCents += invoice.amountCents;
    else existing.outstandingCents += invoice.amountCents;
    if (status === "overdue") existing.overdueCount += 1;
    if (activity > existing.latestActivity) existing.latestActivity = activity;
  }

  return [...map.values()].sort(
    (a, b) => b.totalCents - a.totalCents || a.customer.localeCompare(b.customer),
  );
}

/** Generate the next sequential INV-XXXX number above the existing maximum. */
export function nextInvoiceNumber(list: readonly Invoice[]): string {
  let max = 2000;
  for (const invoice of list) {
    const match = /^INV-(\d+)$/.exec(invoice.number);
    if (!match) continue;
    const value = Number(match[1]);
    if (value > max) max = value;
  }
  return `INV-${max + 1}`;
}

/** Parse a user-entered USD dollar amount into positive integer cents, or null if invalid. */
export function parseAmountToCents(raw: string): number | null {
  const normalized = raw.trim().replace(/^\$\s*/, "").replaceAll(",", "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [wholeText, fracText = ""] = normalized.split(".");
  const cents = Number(wholeText) * 100 + Number(fracText.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0) return null;
  return cents;
}

function csvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replaceAll('"', '""')}"`;
}

/** Serialize invoice rows into an RFC 4180 CSV document. */
export function formatCsv(rows: readonly InvoiceRow[]): string {
  const header = ["Invoice", "Customer", "Status", "Issued", "Due", "Paid", "Receipt Sent", "Amount"];
  const lines = [header.join(",")];

  for (const { invoice, status } of rows) {
    lines.push(
      [
        invoice.number,
        invoice.customer,
        STATUS_LABELS[status],
        invoice.issuedOn,
        invoice.dueOn,
        invoice.paidOn ?? "",
        invoice.receiptSent ? "Yes" : "No",
        (invoice.amountCents / 100).toFixed(2),
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return lines.join("\r\n");
}
