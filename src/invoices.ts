export type Invoice = {
  number: string;
  customer: string;
  amountCents: number;
  issuedOn: string;
  dueOn: string;
  paidOn: string | null;
  receiptSent: boolean;
  email?: string;
  memo?: string;
};

// Demo data is pinned to one day so the page always renders the same way.
export const DEMO_TODAY = new Date("2026-11-23T12:00:00Z");

export const invoices: Invoice[] = [
  { number: "INV-2048", customer: "Juniper Studio", amountCents: 124_000, issuedOn: "2026-11-09", dueOn: "2026-11-23", paidOn: "2026-11-23", receiptSent: true, email: "billing@juniperstudio.co", memo: "Brand identity refresh — phase 2" },
  { number: "INV-2047", customer: "Harbor & Pine", amountCents: 86_000, issuedOn: "2026-11-08", dueOn: "2026-11-22", paidOn: "2026-11-22", receiptSent: true, email: "accounts@harborandpine.com", memo: "Monthly retainer — November" },
  { number: "INV-2046", customer: "Kestrel Labs", amountCents: 450_000, issuedOn: "2026-11-06", dueOn: "2026-12-06", paidOn: null, receiptSent: false, email: "ap@kestrellabs.io", memo: "Q4 frontend architecture sprint" },
  { number: "INV-2045", customer: "Mendel Bakery", amountCents: 31_250, issuedOn: "2026-11-07", dueOn: "2026-11-21", paidOn: "2026-11-21", receiptSent: true, email: "hello@mendelbakery.com", memo: "Wholesale ordering portal updates" },
  { number: "INV-2044", customer: "Orbit Fitness", amountCents: 198_000, issuedOn: "2026-11-01", dueOn: "2026-11-15", paidOn: null, receiptSent: false, email: "finance@orbitfitness.co", memo: "Member scheduling integration" },
  { number: "INV-2043", customer: "Saltwater Design Co.", amountCents: 215_000, issuedOn: "2026-11-05", dueOn: "2026-11-19", paidOn: "2026-11-19", receiptSent: true, email: "studio@saltwaterdesign.co", memo: "Design system audit & tokens" },
  { number: "INV-2042", customer: "Brightline Tutoring", amountCents: 64_000, issuedOn: "2026-11-16", dueOn: "2026-11-30", paidOn: null, receiptSent: false, email: "ops@brightlinetutoring.org", memo: "Parent portal analytics setup" },
  { number: "INV-2041", customer: "Fernwood Dental", amountCents: 327_500, issuedOn: "2026-11-04", dueOn: "2026-11-18", paidOn: "2026-11-18", receiptSent: true, email: "billing@fernwooddental.com", memo: "Appointment reminder workflow" },
  { number: "INV-2040", customer: "Little Fox Books", amountCents: 42_500, issuedOn: "2026-11-03", dueOn: "2026-11-17", paidOn: "2026-11-17", receiptSent: true, email: "orders@littlefoxbooks.com", memo: "Catalog search improvements" },
];
