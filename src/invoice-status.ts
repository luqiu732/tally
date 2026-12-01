import type { Invoice } from "./invoices.ts";

export type InvoiceStatus = "paid" | "open" | "overdue";

export function invoiceStatus(invoice: Invoice, today: Date): InvoiceStatus {
  if (invoice.paidOn) return "paid";
  return invoice.dueOn < today.toLocaleDateString("en-US") ? "overdue" : "open";
}
