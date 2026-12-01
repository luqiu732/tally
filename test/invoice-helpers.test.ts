import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDaysIso,
  buildRows,
  filterRows,
  formatCsv,
  nextInvoiceNumber,
  parseAmountToCents,
  summarizeCustomers,
  summarizeRows,
  type InvoiceRow,
} from "../src/invoice-helpers.ts";
import type { Invoice } from "../src/invoices.ts";

const today = new Date("2026-11-23T12:00:00Z");

const sampleRows: InvoiceRow[] = [
  {
    invoice: {
      number: "INV-2048",
      customer: "Juniper Studio",
      amountCents: 124_000,
      issuedOn: "2026-11-09",
      dueOn: "2026-11-23",
      paidOn: "2026-11-23",
      receiptSent: true,
      email: "billing@juniperstudio.co",
      memo: "Brand identity refresh",
    },
    status: "paid",
  },
  {
    invoice: {
      number: "INV-2046",
      customer: "Kestrel Labs",
      amountCents: 450_000,
      issuedOn: "2026-11-16",
      dueOn: "2026-12-06",
      paidOn: null,
      receiptSent: false,
      email: "ap@kestrellabs.io",
      memo: "Q4 architecture sprint",
    },
    status: "open",
  },
  {
    invoice: {
      number: "INV-2044",
      customer: "Orbit Fitness",
      amountCents: 198_000,
      issuedOn: "2026-11-01",
      dueOn: "2026-11-15",
      paidOn: null,
      receiptSent: false,
      email: "finance@orbitfitness.co",
      memo: 'Member "scheduling", v2',
    },
    status: "overdue",
  },
  {
    invoice: {
      number: "INV-2039",
      customer: "Juniper Studio",
      amountCents: 76_000,
      issuedOn: "2026-10-20",
      dueOn: "2026-11-03",
      paidOn: "2026-11-02",
      receiptSent: false,
    },
    status: "paid",
  },
];

test("buildRows maps paid and future-due invoices through invoiceStatus", () => {
  const list: Invoice[] = [
    {
      number: "INV-1",
      customer: "Paid Co.",
      amountCents: 50_000,
      issuedOn: "2026-11-01",
      dueOn: "2026-11-15",
      paidOn: "2026-11-10",
      receiptSent: true,
    },
    {
      number: "INV-2",
      customer: "Open Co.",
      amountCents: 25_000,
      issuedOn: "2026-11-10",
      dueOn: "2026-11-30",
      paidOn: null,
      receiptSent: false,
    },
  ];
  assert.deepEqual(
    buildRows(list, today).map((row) => row.status),
    ["paid", "open"],
  );
});

test("filterRows filters by status, dateRange, and search query across number, customer, and memo", () => {
  assert.deepEqual(
    filterRows(sampleRows, { status: "all", query: "", dateRange: "nov" }).map((r) => r.invoice.number),
    ["INV-2048", "INV-2046", "INV-2044"],
  );
  assert.deepEqual(
    filterRows(sampleRows, { status: "all", query: "", dateRange: "nov-first" }).map((r) => r.invoice.number),
    ["INV-2048", "INV-2044"],
  );
  assert.deepEqual(
    filterRows(sampleRows, { status: "all", query: "", dateRange: "nov-second" }).map((r) => r.invoice.number),
    ["INV-2046"],
  );
  assert.deepEqual(
    filterRows(sampleRows, { status: "overdue", query: "", dateRange: "all" }).map((r) => r.invoice.number),
    ["INV-2044"],
  );
  assert.deepEqual(
    filterRows(sampleRows, { status: "all", query: "architecture", dateRange: "all" }).map((r) => r.invoice.number),
    ["INV-2046"],
  );
  assert.deepEqual(
    filterRows(sampleRows, { status: "all", query: "2039", dateRange: "all" }).map((r) => r.invoice.number),
    ["INV-2039"],
  );
});

test("summarizeRows aggregates status counts, totals, receipts, and KPIs", () => {
  const summary = summarizeRows(sampleRows);
  assert.equal(summary.count, 4);
  assert.equal(summary.totalCents, 848_000);
  assert.equal(summary.receiptsSent, 1);
  assert.equal(summary.collectionRate, 24);
  assert.equal(summary.averageCents, 212_000);
  assert.deepEqual(summary.byStatus, {
    paid: { count: 2, totalCents: 200_000 },
    open: { count: 1, totalCents: 450_000 },
    overdue: { count: 1, totalCents: 198_000 },
  });

  const empty = summarizeRows([]);
  assert.equal(empty.count, 0);
  assert.equal(empty.collectionRate, 0);
  assert.equal(empty.averageCents, 0);
});

test("summarizeCustomers groups and sorts customer metrics", () => {
  const customers = summarizeCustomers(sampleRows);
  assert.equal(customers.length, 3);
  assert.deepEqual(customers[0], {
    customer: "Kestrel Labs",
    email: "ap@kestrellabs.io",
    invoiceCount: 1,
    totalCents: 450_000,
    paidCents: 0,
    outstandingCents: 450_000,
    overdueCount: 0,
    latestActivity: "2026-11-16",
  });
  assert.deepEqual(customers[1], {
    customer: "Juniper Studio",
    email: "billing@juniperstudio.co",
    invoiceCount: 2,
    totalCents: 200_000,
    paidCents: 200_000,
    outstandingCents: 0,
    overdueCount: 0,
    latestActivity: "2026-11-23",
  });
  assert.equal(customers[2].overdueCount, 1);
});

test("nextInvoiceNumber increments above the highest existing INV number", () => {
  assert.equal(nextInvoiceNumber([]), "INV-2001");
  assert.equal(
    nextInvoiceNumber(sampleRows.map((row) => row.invoice)),
    "INV-2049",
  );
});

test("parseAmountToCents parses valid USD strings without floating-point drift", () => {
  assert.equal(parseAmountToCents("1250"), 125_000);
  assert.equal(parseAmountToCents("$1,234.56"), 123_456);
  assert.equal(parseAmountToCents("19.9"), 1_990);
  assert.equal(parseAmountToCents("0.01"), 1);
  assert.equal(parseAmountToCents("0"), null);
  assert.equal(parseAmountToCents("-50"), null);
  assert.equal(parseAmountToCents("12.345"), null);
  assert.equal(parseAmountToCents("abc"), null);
});

test("formatCsv escapes special characters and formats amounts", () => {
  const csvRows: InvoiceRow[] = [
    {
      invoice: {
        number: "INV-3000",
        customer: 'North, "West" Co.',
        amountCents: 123_450,
        issuedOn: "2026-11-10",
        dueOn: "2026-11-24",
        paidOn: null,
        receiptSent: false,
      },
      status: "overdue",
    },
  ];
  assert.equal(
    formatCsv(csvRows),
    'Invoice,Customer,Status,Issued,Due,Paid,Receipt Sent,Amount\r\nINV-3000,"North, ""West"" Co.",Overdue,2026-11-10,2026-11-24,,No,1234.50',
  );
});

test("addDaysIso handles UTC calendar rollover", () => {
  assert.equal(addDaysIso("2026-11-23", 14), "2026-12-07");
});
