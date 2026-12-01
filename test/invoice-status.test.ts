import assert from "node:assert/strict";
import { test } from "node:test";
import { invoiceStatus } from "../src/invoice-status.ts";
import type { Invoice } from "../src/invoices.ts";

const invoice: Invoice = {
  number: "INV-1001", customer: "Test Co.", amountCents: 10_000,
  issuedOn: "2026-11-01", dueOn: "2026-11-30", paidOn: null, receiptSent: false,
};
const today = new Date("2026-11-23T12:00:00Z");

test("a paid invoice is paid", () => {
  assert.equal(invoiceStatus({ ...invoice, paidOn: "2026-11-20" }, today), "paid");
});

test("an unpaid invoice before its due date is open", () => {
  assert.equal(invoiceStatus(invoice, today), "open");
});
